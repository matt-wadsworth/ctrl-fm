//! Putting the original bundles back, and removing CTRL 27 altogether.

use std::collections::BTreeSet;
use std::fs;
use std::path::Path;

use serde::Serialize;

use crate::apply::{existing_backup, not_writable};
use crate::discover::GameInstall;
use crate::error::{Error, Result};
use crate::journal::{self, NEW};
use crate::manifest::Manifest;
use crate::plan;
use crate::report::{Context, Meter, Step};
use crate::state::{HashCache, State};
use crate::{process, util};

#[derive(Clone, Debug, Default, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct RestoreReport {
    /// Bundles put back from backup.
    pub restored: Vec<String>,
    /// Bundles that are no longer CTRL's patched files, so were not touched.
    pub left_alone: Vec<String>,
    /// CTRL bundles with no backup. Steam's Verify integrity of game files
    /// restores these.
    pub missing_backup: Vec<String>,
    /// Skin files removed (uninstall only).
    pub skin_files_removed: usize,
    /// The skin folder was not installed by this app, so it was left alone.
    pub skin_left_alone: bool,
}

struct Target {
    name: String,
    backup: Option<String>,
}

/// Copies each backup back, but only over a file that is still CTRL's
/// patched version. A file the game has already replaced is left alone.
pub fn restore(ctx: &Context<'_>, game: &GameInstall, manifest: Option<&Manifest>) -> Result<RestoreReport> {
    let _lock = ctx.dirs.lock_operation()?;
    restore_locked(ctx, game, manifest)
}

fn restore_locked(ctx: &Context<'_>, game: &GameInstall, manifest: Option<&Manifest>) -> Result<RestoreReport> {
    let dirs = &ctx.dirs;
    ctx.log("Restore of original bundles requested");
    if process::game_running(&game.root) {
        return Err(Error::GameRunning);
    }
    journal::recover(dirs, &|line| ctx.log(line))?;

    let mut state = State::load(dirs);
    let mut cache = HashCache::load(dirs);
    let release = manifest.and_then(|m| m.platform(ctx.platform));

    let mut names: BTreeSet<String> = BTreeSet::new();
    if let Some(installed) = &state.installed {
        names.extend(installed.bundles.iter().map(|b| b.name.clone()));
    }
    if let Some(release) = release {
        names.extend(release.bundles.iter().map(|b| b.name.clone()));
    }

    let mut report = RestoreReport::default();
    let mut targets: Vec<Target> = Vec::new();
    for name in names {
        let path = game.bundle_dir.join(&name);
        let Some(on_disk) = cache.sha256(&path, |_| {})? else {
            report.left_alone.push(name);
            continue;
        };
        let placed = state.placed(&name);
        let listed = release.and_then(|r| r.bundles.iter().find(|b| b.name == name));
        let is_ctrl = placed.is_some_and(|p| p.sha256 == on_disk)
            || listed.is_some_and(|b| b.patched == on_disk)
            || manifest.is_some_and(|m| m.history_version(ctx.platform, &name, &on_disk).is_some());
        if !is_ctrl {
            report.left_alone.push(name);
            continue;
        }
        let backup = placed
            .and_then(|p| p.backup.clone())
            .filter(|hash| dirs.backup_file(ctx.platform, hash).is_file())
            .or_else(|| listed.and_then(|b| existing_backup(ctx, b)));
        match backup {
            Some(hash) => targets.push(Target {
                name,
                backup: Some(hash),
            }),
            None => report.missing_backup.push(name),
        }
    }

    if !targets.is_empty() && !util::probe_writable(&game.bundle_dir) {
        return Err(not_writable(&game.bundle_dir, Some(game), ctx.platform));
    }

    let total: u64 = targets
        .iter()
        .filter_map(|t| t.backup.as_ref())
        .filter_map(|hash| fs::metadata(dirs.backup_file(ctx.platform, hash)).ok())
        .map(|meta| meta.len())
        .sum();
    let mut meter = Meter::new(ctx, Step::Restoring, 0.0, 100.0, total, false);
    for target in targets {
        let hash = target.backup.expect("only targets with a backup are queued");
        let path = game.bundle_dir.join(&target.name);
        let beside = util::with_suffix(&path, NEW);
        // Verified copy beside the target, then one rename over it.
        util::copy_verified(
            &dirs.backup_file(ctx.platform, &hash),
            &beside,
            &hash,
            |bytes| meter.add(bytes, &target.name),
            || false,
        )?;
        cache.stage_verified(&beside, &path, &hash);
        util::rename_retry(&beside, &path)?;
        ctx.log(format!("Restored {}", target.name));
        report.restored.push(target.name);
    }
    cache.save(dirs);

    if let Some(installed) = &mut state.installed {
        installed.bundles.retain(|b| !report.restored.contains(&b.name) && !report.left_alone.contains(&b.name));
    }
    state.save(dirs)?;

    for name in &report.left_alone {
        ctx.log(format!("Left {name} alone: it is not a CTRL 27 file"));
    }
    for name in &report.missing_backup {
        ctx.log(format!("No backup for {name}"));
    }
    ctx.progress(Step::Restoring, "", 100.0, false);
    Ok(report)
}

/// Restores bundles, removes the skin files the app installed, and forgets
/// the install. Files the app did not place are never removed.
pub fn uninstall(
    ctx: &Context<'_>,
    game: &GameInstall,
    user_dir: Option<&Path>,
    manifest: Option<&Manifest>,
) -> Result<RestoreReport> {
    let _lock = ctx.dirs.lock_operation()?;
    let mut report = restore_locked(ctx, game, manifest)?;
    let dirs = &ctx.dirs;
    let mut state = State::load(dirs);

    if let Some(user_dir) = user_dir {
        let skin_dir = plan::skin_dir(user_dir);
        let placed = state.installed.as_ref().and_then(|i| i.skin.as_ref());
        match placed {
            Some(_) if plan::is_dev_copy(&skin_dir) => report.skin_left_alone = true,
            Some(skin) => {
                for file in &skin.files {
                    let path = skin_dir.join(file.path.replace('/', std::path::MAIN_SEPARATOR_STR));
                    if path.is_file() && util::remove_file_retry(&path).is_ok() {
                        report.skin_files_removed += 1;
                    }
                }
                remove_empty_dirs(&skin_dir);
                ctx.log(format!("Removed {} skin file(s)", report.skin_files_removed));
            }
            None => report.skin_left_alone = skin_dir.exists(),
        }
    }

    // Backups of restored files are no longer needed: the game has them.
    if report.missing_backup.is_empty() {
        let _ = util::remove_dir_retry(&dirs.backup_dir(ctx.platform));
        state.installed = None;
    } else if let Some(installed) = &mut state.installed {
        installed.skin = None;
    }
    let _ = util::remove_dir_retry(&dirs.staging());
    state.save(dirs)?;
    ctx.log("Uninstall finished");
    Ok(report)
}

/// Removes a folder tree bottom-up, keeping any folder that still has files.
fn remove_empty_dirs(dir: &Path) {
    let Ok(entries) = fs::read_dir(dir) else {
        return;
    };
    for entry in entries.flatten() {
        if entry.file_type().is_ok_and(|t| t.is_dir()) {
            remove_empty_dirs(&entry.path());
        }
    }
    let _ = fs::remove_dir(dir);
}
