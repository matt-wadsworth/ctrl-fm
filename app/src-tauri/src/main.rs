// No console window on Windows release builds.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

//! The desktop shell. It shows what the core reports and passes commands to
//! it. No install logic lives here.

use std::path::PathBuf;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Arc, Mutex};

use ctrl_core::apply::{self, InstallOptions, InstallReport};
use ctrl_core::manifest::{self, Manifest};
use ctrl_core::paths::AppDirs;
use ctrl_core::report::{Context, Progress, Reporter};
use ctrl_core::restore::{self, RestoreReport};
use ctrl_core::state::State;
use ctrl_core::status::{self, ManifestSource, Snapshot};
use ctrl_core::trophies::{self, TrophyFolder, TrophyReport, TrophyStatus, TrophyUndoReport};
use ctrl_core::{plan, Error, Platform};
use serde::Serialize;
use tauri::{AppHandle, Emitter, Manager};
use tauri_plugin_opener::OpenerExt;

const APP_VERSION: &str = env!("CARGO_PKG_VERSION");

#[derive(Default)]
struct Loaded {
    manifest: Option<Manifest>,
    error: Option<String>,
    stale: bool,
    tried: bool,
}

#[derive(Default)]
struct Shared {
    loaded: Mutex<Loaded>,
    snapshot_lock: Mutex<()>,
    cancel: AtomicBool,
    busy: AtomicBool,
    updating: AtomicBool,
}

/// An error in the shape the window expects.
#[derive(Debug, Serialize)]
struct UiError {
    code: String,
    message: String,
    names: Vec<String>,
    /// How to get past a folder that cannot be written to.
    fix: Option<&'static str>,
}

impl From<Error> for UiError {
    fn from(error: Error) -> Self {
        Self {
            code: error.code().to_string(),
            fix: error.fix().map(|fix| fix.code()),
            names: error.names().to_vec(),
            message: error.to_string(),
        }
    }
}

impl UiError {
    fn other(message: impl Into<String>) -> Self {
        Error::other(message).into()
    }
}

type UiResult<T> = Result<T, UiError>;

/// Forwards engine progress and log lines to the window.
struct WindowReporter {
    app: AppHandle,
    shared: Arc<Shared>,
}

impl Reporter for WindowReporter {
    fn progress(&self, progress: &Progress) {
        let _ = self.app.emit("engine://progress", progress);
    }

    fn log(&self, line: &str) {
        let _ = self.app.emit("engine://log", line);
    }

    fn cancelled(&self) -> bool {
        self.shared.cancel.load(Ordering::SeqCst)
    }
}

/// Sends nothing to the window. Used for the read-only status check behind
/// the Home screen, which has its own loading state.
struct QuietReporter;

impl Reporter for QuietReporter {}

fn platform() -> UiResult<Platform> {
    Platform::current().ok_or_else(|| UiError::other("CTRL Companion runs on Windows and macOS only."))
}

fn dirs() -> UiResult<AppDirs> {
    Ok(AppDirs::default_location()?)
}

/// Runs blocking engine work off the UI thread.
async fn blocking<T, F>(work: F) -> UiResult<T>
where
    T: Send + 'static,
    F: FnOnce() -> UiResult<T> + Send + 'static,
{
    tauri::async_runtime::spawn_blocking(work)
        .await
        .map_err(|error| UiError::other(format!("The task stopped unexpectedly: {error}")))?
}

/// Marks the engine busy for the life of the guard, so two operations never
/// run at once.
struct Busy(Arc<Shared>);

impl Busy {
    fn claim(shared: &Arc<Shared>) -> UiResult<Self> {
        if shared.busy.swap(true, Ordering::SeqCst) {
            return Err(UiError::other("Another task is still running. Wait for it to finish."));
        }
        shared.cancel.store(false, Ordering::SeqCst);
        Ok(Self(shared.clone()))
    }
}

impl Drop for Busy {
    fn drop(&mut self) {
        self.0.busy.store(false, Ordering::SeqCst);
    }
}

/// Fetches the manifest, falling back to the saved copy when offline.
fn load_manifest(shared: &Shared, dirs: &AppDirs, refresh: bool) {
    let mut loaded = shared.loaded.lock().unwrap();
    if loaded.tried && !refresh {
        return;
    }
    let keys = manifest::trusted_keys();
    loaded.tried = true;
    match manifest::fetch_and_cache(dirs, &ctrl_core::manifest_url(), &keys) {
        Ok(manifest) => {
            loaded.manifest = Some(manifest);
            loaded.error = None;
            loaded.stale = false;
        }
        Err(error) => {
            loaded.error = Some(error.to_string());
            if matches!(error, Error::Signature(_) | Error::Manifest(_)) {
                // Never fall back here: a saved copy must not hide that the
                // server is serving something this app does not trust.
                loaded.manifest = None;
                loaded.stale = false;
            } else {
                // Offline or the server is down. Use the last good copy.
                if loaded.manifest.is_none() {
                    loaded.manifest = manifest::load_cached(dirs, &keys).ok();
                }
                loaded.stale = loaded.manifest.is_some();
            }
        }
    }
}

fn current_manifest(shared: &Shared) -> Option<Manifest> {
    shared.loaded.lock().unwrap().manifest.clone()
}

fn require_manifest(shared: &Shared) -> UiResult<Manifest> {
    current_manifest(shared).ok_or_else(|| {
        let loaded = shared.loaded.lock().unwrap();
        UiError::other(
            loaded
                .error
                .clone()
                .unwrap_or_else(|| "No release information is loaded yet. Check your connection and try again.".into()),
        )
    })
}

#[tauri::command]
async fn snapshot(shared: tauri::State<'_, Arc<Shared>>, refresh: bool) -> UiResult<Snapshot> {
    let shared = shared.inner().clone();
    blocking(move || {
        let dirs = dirs()?;
        // Queue overlapping refreshes from this window so they do not contend for
        // the cross-process lock or attempt to recover the same journal.
        let _snapshot = shared.snapshot_lock.lock().unwrap();
        dirs.ensure()?;
        load_manifest(&shared, &dirs, refresh);
        let (manifest, error, stale) = {
            let loaded = shared.loaded.lock().unwrap();
            (loaded.manifest.clone(), loaded.error.clone(), loaded.stale)
        };
        let _recovery = if dirs.journal_file().exists() { Some(Busy::claim(&shared)?) } else { None };
        let ctx = Context::new(dirs, platform()?, APP_VERSION, &QuietReporter);
        Ok(status::snapshot(
            &ctx,
            ManifestSource {
                manifest: manifest.as_ref(),
                error,
                stale,
            },
        )?)
    })
    .await
}

#[tauri::command]
async fn install(app: AppHandle, shared: tauri::State<'_, Arc<Shared>>, force: bool, review_id: String) -> UiResult<InstallReport> {
    let shared = shared.inner().clone();
    blocking(move || {
        let _busy = Busy::claim(&shared)?;
        let dirs = dirs()?;
        let manifest = require_manifest(&shared)?;
        let reporter = WindowReporter {
            app,
            shared: shared.clone(),
        };
        let ctx = Context::new(dirs.clone(), platform()?, APP_VERSION, &reporter);
        let mut state = State::load(&dirs);
        let (game, _, _) = status::resolve_folders(&ctx, &mut state);
        let game = game.ok_or(Error::NoGame)?;
        let user_dir = state.user_dir.ok_or(Error::NoUserDir)?;
        let result = apply::install_reviewed(
            &ctx, &manifest, &game, &user_dir, InstallOptions { force }, Some(&review_id),
        );
        if let Err(error) = &result {
            ctx.log(format!("Install stopped: {error}"));
        }
        Ok(result?)
    })
    .await
}

#[tauri::command]
fn cancel(shared: tauri::State<'_, Arc<Shared>>) {
    shared.cancel.store(true, Ordering::SeqCst);
}

#[tauri::command]
async fn restore_bundles(app: AppHandle, shared: tauri::State<'_, Arc<Shared>>) -> UiResult<RestoreReport> {
    remove(app, shared.inner().clone(), false).await
}

#[tauri::command]
async fn uninstall(app: AppHandle, shared: tauri::State<'_, Arc<Shared>>) -> UiResult<RestoreReport> {
    remove(app, shared.inner().clone(), true).await
}

async fn remove(app: AppHandle, shared: Arc<Shared>, everything: bool) -> UiResult<RestoreReport> {
    blocking(move || {
        let _busy = Busy::claim(&shared)?;
        let dirs = dirs()?;
        let manifest = current_manifest(&shared);
        let reporter = WindowReporter {
            app,
            shared: shared.clone(),
        };
        let ctx = Context::new(dirs.clone(), platform()?, APP_VERSION, &reporter);
        let mut state = State::load(&dirs);
        let (game, _, _) = status::resolve_folders(&ctx, &mut state);
        let game = game.ok_or(Error::NoGame)?;
        let result = if everything {
            restore::uninstall(&ctx, &game, state.user_dir.as_deref(), manifest.as_ref())
        } else {
            restore::restore(&ctx, &game, manifest.as_ref())
        };
        if let Err(error) = &result {
            ctx.log(format!("Stopped: {error}"));
        }
        Ok(result?)
    })
    .await
}

#[tauri::command]
async fn set_game_dir(path: PathBuf) -> UiResult<()> {
    blocking(move || {
        let ctx = Context::new(dirs()?, platform()?, APP_VERSION, &QuietReporter);
        let _lock = ctx.dirs.lock_operation()?;
        status::set_game_dir(&ctx, &path)?;
        Ok(())
    })
    .await
}

#[tauri::command]
async fn set_user_dir(path: PathBuf) -> UiResult<()> {
    blocking(move || {
        let ctx = Context::new(dirs()?, platform()?, APP_VERSION, &QuietReporter);
        let _lock = ctx.dirs.lock_operation()?;
        status::set_user_dir(&ctx, &path)?;
        Ok(())
    })
    .await
}

/// Opens one of the app's own folders in the file manager. The window names
/// the folder; it never passes a path.
#[tauri::command]
fn open_folder(app: AppHandle, which: String) -> UiResult<()> {
    let dirs = dirs()?;
    let state = State::load(&dirs);
    let path = match which.as_str() {
        "logs" => Some(dirs.logs()),
        "backups" => Some(dirs.backups()),
        "game" => state.game_dir,
        "user" => state.user_dir,
        "skin" => state.user_dir.map(|dir| plan::skin_dir(&dir)).filter(|dir| dir.exists()),
        _ => None,
    };
    let path = path.ok_or_else(|| UiError::other("That folder does not exist yet."))?;
    let _ = std::fs::create_dir_all(&path);
    app.opener()
        .open_path(path.to_string_lossy(), None::<&str>)
        .map_err(|error| UiError::other(format!("Could not open {}: {error}", path.display())))
}

/// The trophy folders the app knows about. Reads only.
#[tauri::command]
async fn trophies() -> UiResult<TrophyStatus> {
    blocking(move || {
        let ctx = Context::new(dirs()?, platform()?, APP_VERSION, &QuietReporter);
        Ok(trophies::status(&ctx))
    })
    .await
}

/// Looks at a folder the user picked, before anything is changed in it.
#[tauri::command]
async fn inspect_trophies(path: PathBuf) -> UiResult<TrophyFolder> {
    blocking(move || {
        let ctx = Context::new(dirs()?, platform()?, APP_VERSION, &QuietReporter);
        Ok(trophies::inspect(&ctx, &path))
    })
    .await
}

/// Runs one trophy operation with progress sent to the window.
async fn trophy_task<T, F>(app: AppHandle, shared: Arc<Shared>, work: F) -> UiResult<T>
where
    T: Send + 'static,
    F: FnOnce(&Context<'_>) -> ctrl_core::Result<T> + Send + 'static,
{
    blocking(move || {
        let _busy = Busy::claim(&shared)?;
        let reporter = WindowReporter {
            app,
            shared: shared.clone(),
        };
        let ctx = Context::new(dirs()?, platform()?, APP_VERSION, &reporter);
        let _lock = ctx.dirs.lock_operation()?;
        let result = work(&ctx);
        if let Err(error) = &result {
            ctx.log(format!("Trophies: {error}"));
        }
        Ok(result?)
    })
    .await
}

/// Copies a trophy pack (a ZIP file or a folder) into `graphics/trophy` and
/// sets it up for the skin.
#[tauri::command]
async fn install_trophies(app: AppHandle, shared: tauri::State<'_, Arc<Shared>>, source: PathBuf) -> UiResult<TrophyReport> {
    trophy_task(app, shared.inner().clone(), move |ctx| trophies::install(ctx, &source)).await
}

/// Sets up a trophy folder that is already inside the `graphics` folder.
#[tauri::command]
async fn setup_trophies(app: AppHandle, shared: tauri::State<'_, Arc<Shared>>, path: PathBuf) -> UiResult<TrophyReport> {
    trophy_task(app, shared.inner().clone(), move |ctx| trophies::setup(ctx, &path)).await
}

#[tauri::command]
async fn undo_trophies(app: AppHandle, shared: tauri::State<'_, Arc<Shared>>, path: PathBuf) -> UiResult<TrophyUndoReport> {
    trophy_task(app, shared.inner().clone(), move |ctx| trophies::undo(ctx, &path)).await
}

/// Opens a trophy folder in the file manager. Only a folder the app lists
/// itself is opened, never an arbitrary path from the window.
#[tauri::command]
fn open_trophy_folder(app: AppHandle, path: PathBuf) -> UiResult<()> {
    let ctx = Context::new(dirs()?, platform()?, APP_VERSION, &QuietReporter);
    let known = trophies::status(&ctx)
        .folders
        .into_iter()
        .any(|folder| folder.path == path && folder.path.is_dir());
    if !known {
        return Err(UiError::other("That folder does not exist yet."));
    }
    app.opener()
        .open_path(path.to_string_lossy(), None::<&str>)
        .map_err(|error| UiError::other(format!("Could not open {}: {error}", path.display())))
}

/// Opens a link in the browser. Only the project's own pages and the pages
/// it recommends are allowed, plus the ransomware protection page of
/// Windows Security.
#[tauri::command]
fn open_link(app: AppHandle, url: String) -> UiResult<()> {
    const ALLOWED: &[&str] = &[
        "https://github.com/matt-wadsworth/ctrl-fm",
        "https://help.steampowered.com/",
        "https://sortitoutsi.net/",
    ];
    const WINDOWS_SECURITY: &str = "windowsdefender://ransomwareprotection";
    if url != WINDOWS_SECURITY && !ALLOWED.iter().any(|prefix| url.starts_with(prefix)) {
        return Err(UiError::other("That link is not one CTRL Companion opens."));
    }
    app.opener()
        .open_url(url, None::<&str>)
        .map_err(|error| UiError::other(format!("Could not open the link: {error}")))
}

#[tauri::command]
fn updating_app(shared: tauri::State<'_, Arc<Shared>>, active: bool) {
    shared.updating.store(active, Ordering::SeqCst);
}

#[tauri::command]
async fn game_running() -> UiResult<bool> {
    blocking(|| {
        let state = State::load(&dirs()?);
        Ok(state.game_dir.is_some_and(|root| ctrl_core::process::game_running(&root)))
    }).await
}

#[tauri::command]
fn launch_game(app: AppHandle, shared: tauri::State<'_, Arc<Shared>>) -> UiResult<()> {
    let _busy = Busy::claim(&shared)?;
    let _lock = dirs()?.lock_operation()?;
    let id = steam_game_id()?;
    app.opener().open_url(format!("steam://rungameid/{id}"), None::<&str>)
        .map_err(|_| UiError::other("Could not launch Football Manager 27. Open Steam and try again."))
}

/// Asks Steam to verify the game files. Steam does the work in its own
/// window and puts back every original file, CTRL 27 bundles included. The
/// UI confirms with the user before calling this.
#[tauri::command]
fn verify_game_files(app: AppHandle) -> UiResult<()> {
    let _lock = dirs()?.lock_operation()?;
    let id = steam_game_id()?;
    app.opener()
        .open_url(format!("steam://validate/{id}"), None::<&str>)
        .map_err(|error| UiError::other(format!("Could not reach Steam ({error}). Open Steam and verify the game files from the game's Properties.")))
}

fn steam_game_id() -> UiResult<String> {
    let dirs = dirs()?;
    let platform = platform()?;
    let game = State::load(&dirs)
        .game_dir
        .and_then(|dir| ctrl_core::discover::validate_game_dir(&dir, platform))
        .ok_or_else(|| UiError::other("Football Manager 27 was not found. Choose the game folder in Settings."))?;
    let id = game.steam_app_id.ok_or_else(|| {
        UiError::other("This copy of the game is not managed by Steam. Verify or repair it in the launcher you installed it with.")
    })?;
    if ctrl_core::process::game_running(&game.root) {
        return Err(UiError::other("Football Manager 27 is running. Close the game and try again."));
    }
    Ok(id)
}

/// Starts the app again with administrator rights. Offered only after a
/// write probe on the game folder has failed, never for the user folder.
#[tauri::command]
fn relaunch_elevated(app: AppHandle) -> UiResult<()> {
    #[cfg(windows)]
    {
        let exe = std::env::current_exe()
            .map_err(|error| UiError::other(format!("Could not find the app's own path: {error}")))?;
        let quoted = exe.to_string_lossy().replace('\'', "''");
        std::process::Command::new("powershell")
            .args([
                "-NoProfile",
                "-WindowStyle",
                "Hidden",
                "-Command",
                &format!("Start-Process -FilePath '{quoted}' -Verb RunAs"),
            ])
            .spawn()
            .map_err(|error| UiError::other(format!("Could not restart as administrator: {error}")))?;
        app.exit(0);
        Ok(())
    }
    #[cfg(not(windows))]
    {
        let _ = app;
        Err(UiError::other(
            "Open System Settings > Privacy & Security > App Management and allow CTRL Companion.",
        ))
    }
}

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_process::init())
        .plugin(tauri_plugin_updater::Builder::new().build())
        .manage(Arc::new(Shared::default()))
        .invoke_handler(tauri::generate_handler![
            snapshot,
            install,
            cancel,
            restore_bundles,
            uninstall,
            set_game_dir,
            set_user_dir,
            open_folder,
            open_link,
            relaunch_elevated,
            game_running,
            launch_game,
            updating_app,
            verify_game_files,
            trophies,
            inspect_trophies,
            install_trophies,
            setup_trophies,
            undo_trophies,
            open_trophy_folder,
        ])
        .build(tauri::generate_context!())
        .expect("CTRL Companion could not start")
        .run(|app, event| {
            let shared = app.state::<Arc<Shared>>();
            if shared.busy.load(Ordering::SeqCst) || shared.updating.load(Ordering::SeqCst) {
                match event {
                    tauri::RunEvent::WindowEvent { event: tauri::WindowEvent::CloseRequested { api, .. }, .. } => api.prevent_close(),
                    // Let the updater's explicit restart through.
                    tauri::RunEvent::ExitRequested { api, code: None, .. } => api.prevent_exit(),
                    _ => {}
                }
            }
        });
}
