use std::fs::{self, OpenOptions};
use std::io::Write;

use serde::Serialize;

use crate::paths::AppDirs;
use crate::util;
use crate::Platform;

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub enum Step {
    Checking,
    Downloading,
    BackingUp,
    Staging,
    Swapping,
    Finishing,
    Restoring,
    Copying,
    Configuring,
}

impl Step {
    pub fn label(self) -> &'static str {
        match self {
            Step::Checking => "Checking game files",
            Step::Downloading => "Downloading",
            Step::BackingUp => "Backing up original bundles",
            Step::Staging => "Preparing files",
            Step::Swapping => "Installing",
            Step::Finishing => "Finishing",
            Step::Restoring => "Restoring original bundles",
            Step::Copying => "Copying trophy images",
            Step::Configuring => "Setting up trophies",
        }
    }
}

#[derive(Clone, Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Progress {
    pub step: Step,
    pub label: String,
    /// File or item being worked on, when there is one.
    pub detail: String,
    /// Overall progress from 0 to 100.
    pub percent: f32,
    /// False from the swap step onwards. Cancelling before that changes nothing.
    pub cancellable: bool,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub transfer: Option<Transfer>,
}

#[derive(Clone, Debug, Serialize)]
pub struct Transfer {
    pub received: u64,
    pub total: u64,
}

/// Receives progress and log lines from the engine, and tells it when the
/// user has asked to cancel.
pub trait Reporter: Send + Sync {
    fn progress(&self, _progress: &Progress) {}
    fn log(&self, _line: &str) {}
    fn cancelled(&self) -> bool {
        false
    }
}

pub struct Silent;

impl Reporter for Silent {}

/// What the engine needs to know about where it is running.
pub struct Context<'a> {
    pub dirs: AppDirs,
    pub platform: Platform,
    pub app_version: String,
    pub reporter: &'a dyn Reporter,
}

impl<'a> Context<'a> {
    pub fn new(dirs: AppDirs, platform: Platform, app_version: &str, reporter: &'a dyn Reporter) -> Self {
        Self {
            dirs,
            platform,
            app_version: app_version.to_string(),
            reporter,
        }
    }

    /// Writes a line to the log file and passes it to the reporter.
    pub fn log(&self, message: impl AsRef<str>) {
        let message = message.as_ref();
        append_log(&self.dirs, message);
        self.reporter.log(message);
    }

    pub fn progress(&self, step: Step, detail: &str, percent: f32, cancellable: bool) {
        self.reporter.progress(&Progress {
            step,
            label: step.label().to_string(),
            detail: detail.to_string(),
            percent: percent.clamp(0.0, 100.0),
            cancellable,
            transfer: None,
        });
    }

    pub fn cancelled(&self) -> bool {
        self.reporter.cancelled()
    }
}

const MAX_LOG_BYTES: u64 = 1024 * 1024;

fn append_log(dirs: &AppDirs, message: &str) {
    let path = dirs.log_file();
    if fs::create_dir_all(dirs.logs()).is_err() {
        return;
    }
    if fs::metadata(&path).map(|m| m.len() > MAX_LOG_BYTES).unwrap_or(false) {
        let _ = fs::rename(&path, dirs.logs().join("companion.previous.log"));
    }
    if let Ok(mut file) = OpenOptions::new().create(true).append(true).open(&path) {
        let _ = writeln!(file, "{} {}", util::format_utc(util::now_unix()), message);
    }
}

/// Tracks overall progress across steps. Each step owns a slice of the bar
/// and fills it by bytes handled.
pub struct Meter<'a, 'b> {
    ctx: &'a Context<'b>,
    step: Step,
    start: f32,
    span: f32,
    total: u64,
    done: u64,
    cancellable: bool,
    last_sent: f32,
}

impl<'a, 'b> Meter<'a, 'b> {
    pub fn new(ctx: &'a Context<'b>, step: Step, start: f32, end: f32, total: u64, cancellable: bool) -> Self {
        let meter = Self {
            ctx,
            step,
            start,
            span: end - start,
            total: total.max(1),
            done: 0,
            cancellable,
            last_sent: -1.0,
        };
        ctx.progress(step, "", start, cancellable);
        meter
    }

    pub fn add(&mut self, bytes: u64, detail: &str) {
        self.done = (self.done + bytes).min(self.total);
        let percent = self.start + self.span * (self.done as f32 / self.total as f32);
        // Avoid flooding the UI: send only when the bar would visibly move.
        if percent - self.last_sent >= 0.2 || self.done == self.total {
            self.last_sent = percent;
            self.ctx.reporter.progress(&Progress {
                step: self.step,
                label: self.step.label().into(),
                detail: detail.into(),
                percent,
                cancellable: self.cancellable,
                transfer: (self.step == Step::Downloading).then_some(Transfer {
                    received: self.done,
                    total: self.total,
                }),
            });
        }
    }

    pub fn note(&self, detail: &str) {
        let percent = self.start + self.span * (self.done as f32 / self.total as f32);
        self.ctx.progress(self.step, detail, percent, self.cancellable);
    }
}
