//! One read-only picture of the machine for the Home and Settings screens.

use std::path::{Path, PathBuf};

use serde::Serialize;

use crate::apply::check_min_app;
use crate::discover::{self, GameInstall};
use crate::gamever::{self, Compatibility};
use crate::error::Result;
use crate::journal;
use crate::manifest::{ChangelogEntry, Manifest};
use crate::plan::{self, BundlePlan, BundleStatus, SkinStatus};
use crate::report::Context;
use crate::state::{HashCache, State};
use crate::{process, util, Error};

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub enum HomeState {
    /// The game or the user folder is not known yet. Show first run.
    NeedsFolders,
    /// No manifest could be loaded, online or saved.
    NoManifest,
    /// The manifest needs a newer app.
    AppUpdateRequired,
    /// The manifest has no bundles for this platform.
    PlatformNotReleased,
    NotInstalled,
    UpToDate,
    UpdateAvailable,
    /// The installed release is current but some files differ.
    Repair,
    /// Game files match no supported build.
    GameUpdated,
    /// The game is older than every build the release supports. The skin
    /// does not work there, so installing is refused.
    GameTooOld,
}

#[derive(Clone, Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct BackupInfo {
    pub path: PathBuf,
    pub bytes: u64,
    pub files: u64,
}

#[derive(Clone, Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Snapshot {
    pub app_version: String,
    pub platform: String,
    pub home: HomeState,

    pub game: Option<GameInstall>,
    pub game_candidates: Vec<GameInstall>,
    pub user_dir: Option<PathBuf>,
    pub user_candidates: Vec<PathBuf>,
    pub game_running: bool,

    pub installed_version: Option<String>,
    pub latest_version: Option<String>,
    pub release_date: Option<String>,
    pub notes_url: Option<String>,
    /// Game builds the latest release supports on this platform.
    pub game_builds: Vec<String>,
    /// The installed game's version, when it can be read.
    pub game_version: Option<String>,
    /// How the installed game relates to `game_builds`.
    pub compatibility: Compatibility,
    pub min_app: Option<String>,
    /// Why the manifest could not be refreshed, when it could not.
    pub manifest_error: Option<String>,
    /// True when the manifest shown is a saved copy, not a fresh one.
    pub manifest_stale: bool,

    pub download_bytes: u64,
    pub preview: Option<plan::InstallPreview>,
    pub bundles: Vec<BundlePlan>,
    pub skin: Option<SkinStatus>,
    pub blocked: Vec<String>,
    pub missing: Vec<String>,
    pub changelog: Vec<ChangelogEntry>,

    pub backup: BackupInfo,
    pub log_dir: PathBuf,
    /// True when this launch rolled back an install that did not finish.
    pub recovered: bool,
}

/// Where the manifest in a snapshot came from.
pub struct ManifestSource<'m> {
    pub manifest: Option<&'m Manifest>,
    pub error: Option<String>,
    pub stale: bool,
}

/// Works out which game and user folders to use. A remembered folder is
/// checked again every time. With nothing remembered, a single detected game
/// is adopted; none or several are left for the user to choose.
pub fn resolve_folders(ctx: &Context<'_>, state: &mut State) -> (Option<GameInstall>, Vec<GameInstall>, Vec<PathBuf>) {
    let candidates = discover::find_games(ctx.platform);
    let remembered = state
        .game_dir
        .as_deref()
        .and_then(|dir| discover::validate_game_dir(dir, ctx.platform));
    let game = match remembered {
        Some(game) => Some(game),
        None if candidates.len() == 1 => Some(candidates[0].clone()),
        None => None,
    };
    let mut changed = false;
    let game_dir = game.as_ref().map(|g| g.root.clone());
    if state.game_dir != game_dir {
        state.game_dir = game_dir;
        changed = true;
    }

    let user_candidates = discover::find_user_dirs(ctx.platform, game.as_ref());
    let user_dir = state
        .user_dir
        .clone()
        .filter(|dir| dir.is_dir())
        .or_else(|| user_candidates.first().cloned());
    if state.user_dir != user_dir {
        state.user_dir = user_dir;
        changed = true;
    }
    if changed {
        let _ = state.save(&ctx.dirs);
    }
    (game, candidates, user_candidates)
}

pub fn set_game_dir(ctx: &Context<'_>, picked: &Path) -> Result<GameInstall> {
    let game = discover::validate_game_dir(picked, ctx.platform).ok_or_else(|| {
        Error::other(format!(
            "{} is not a Football Manager 27 folder. Choose the folder that holds {}.",
            picked.display(),
            if ctx.platform == crate::Platform::Mac { "the game app" } else { "fm.exe" }
        ))
    })?;
    let mut state = State::load(&ctx.dirs);
    state.game_dir = Some(game.root.clone());
    state.save(&ctx.dirs)?;
    ctx.log(format!("Game folder set to {}", game.root.display()));
    Ok(game)
}

pub fn set_user_dir(ctx: &Context<'_>, picked: &Path) -> Result<PathBuf> {
    // Picking the skins folder itself, or the ctrl-27 folder, is a common slip.
    let mut dir = picked.to_path_buf();
    for _ in 0..2 {
        let name = dir.file_name().map(|n| n.to_string_lossy().to_ascii_lowercase());
        if matches!(name.as_deref(), Some("skins") | Some(crate::SKIN_FOLDER)) {
            if let Some(parent) = dir.parent() {
                dir = parent.to_path_buf();
            }
        }
    }
    if !dir.is_dir() {
        return Err(Error::other(format!("{} does not exist. Choose another folder.", dir.display())));
    }
    let mut state = State::load(&ctx.dirs);
    state.user_dir = Some(dir.clone());
    state.save(&ctx.dirs)?;
    ctx.log(format!("User folder set to {}", dir.display()));
    Ok(dir)
}

pub fn snapshot(ctx: &Context<'_>, source: ManifestSource<'_>) -> Result<Snapshot> {
    let dirs = &ctx.dirs;
    let _lock = dirs.lock_operation()?;
    let mut state = State::load(dirs);
    let (game, game_candidates, user_candidates) = resolve_folders(ctx, &mut state);
    let user_dir = state.user_dir.clone();
    let game_running = game.as_ref().is_some_and(|g| process::game_running(&g.root));

    // Undo an interrupted install before looking at anything, unless the
    // game is running and holds the files.
    let recovered = if game_running {
        false
    } else {
        journal::recover(dirs, &|line| ctx.log(line))?
    };

    let (backup_bytes, backup_files) = util::dir_usage(&dirs.backups());
    let manifest = source.manifest;
    let game_builds: Vec<String> = manifest
        .and_then(|m| m.platform(ctx.platform))
        .map(|p| p.game_builds.clone())
        .unwrap_or_default();
    let game_version = game.as_ref().and_then(|g| g.version.clone());
    let compatibility = gamever::compatibility(game_version.as_deref(), &game_builds);
    let mut snapshot = Snapshot {
        app_version: ctx.app_version.clone(),
        platform: ctx.platform.key().to_string(),
        home: HomeState::NoManifest,
        game: game.clone(),
        game_candidates,
        user_dir: user_dir.clone(),
        user_candidates,
        game_running,
        installed_version: state.installed.as_ref().map(|i| i.version.clone()),
        latest_version: manifest.map(|m| m.skin.version.clone()),
        release_date: manifest.map(|m| m.skin.date.clone()),
        notes_url: manifest.map(|m| m.skin.notes.clone()).filter(|n| !n.is_empty()),
        game_builds,
        game_version,
        compatibility,
        min_app: manifest.map(|m| m.skin.min_app.clone()).filter(|v| !v.is_empty()),
        manifest_error: source.error,
        manifest_stale: source.stale,
        download_bytes: 0,
        preview: None,
        bundles: Vec::new(),
        skin: None,
        blocked: Vec::new(),
        missing: Vec::new(),
        changelog: manifest.map(|m| m.changelog.clone()).unwrap_or_default(),
        backup: BackupInfo {
            path: dirs.backups(),
            bytes: backup_bytes,
            files: backup_files,
        },
        log_dir: dirs.logs(),
        recovered,
    };

    let (Some(game), Some(user_dir)) = (game, user_dir) else {
        snapshot.home = HomeState::NeedsFolders;
        return Ok(snapshot);
    };
    let Some(manifest) = manifest else {
        return Ok(snapshot);
    };
    if check_min_app(manifest, &ctx.app_version).is_err() {
        snapshot.home = HomeState::AppUpdateRequired;
        return Ok(snapshot);
    }
    if manifest.platform(ctx.platform).is_none() {
        snapshot.home = HomeState::PlatformNotReleased;
        return Ok(snapshot);
    }

    let mut cache = HashCache::load(dirs);
    let plan = plan::build(ctx, manifest, &game, &user_dir, &state, &mut cache)?;
    snapshot.home = if snapshot.compatibility == Compatibility::Older {
        HomeState::GameTooOld
    } else {
        home_state(&plan.bundles, plan.skin, &state, manifest)
    };
    if snapshot.installed_version.is_none() {
        snapshot.installed_version = inferred_version(&plan.bundles, manifest);
    }
    snapshot.blocked = plan.blocked();
    snapshot.missing = plan.missing();
    snapshot.download_bytes = plan.download_bytes;
    if snapshot.missing.is_empty() && matches!(snapshot.home,
        HomeState::NotInstalled | HomeState::UpdateAvailable | HomeState::Repair | HomeState::GameUpdated
    ) {
        snapshot.preview = Some(plan.preview);
    }
    snapshot.skin = Some(plan.skin);
    snapshot.bundles = plan.bundles;
    Ok(snapshot)
}

fn home_state(bundles: &[BundlePlan], skin: SkinStatus, state: &State, manifest: &Manifest) -> HomeState {
    if bundles
        .iter()
        .any(|b| matches!(b.status, BundleStatus::Unknown | BundleStatus::Missing))
    {
        return HomeState::GameUpdated;
    }
    let all_installed = bundles.iter().all(|b| b.status == BundleStatus::Installed);
    if all_installed && !skin.needs_replacing() {
        return HomeState::UpToDate;
    }
    let any_ctrl_bundle = bundles
        .iter()
        .any(|b| matches!(b.status, BundleStatus::Installed | BundleStatus::OlderCtrl { .. }));
    let recorded = state.installed.as_ref().map(|i| i.version.as_str());
    if recorded.is_none() && !any_ctrl_bundle && skin == SkinStatus::NotInstalled {
        return HomeState::NotInstalled;
    }
    let older = bundles.iter().any(|b| matches!(b.status, BundleStatus::OlderCtrl { .. }));
    match recorded {
        Some(version) if version != manifest.skin.version => HomeState::UpdateAvailable,
        None if older => HomeState::UpdateAvailable,
        // Nothing of CTRL in the game folder, only a skin folder of unknown origin.
        None if !any_ctrl_bundle => HomeState::NotInstalled,
        _ => HomeState::Repair,
    }
}

/// With no record of an install, the files themselves say which release a
/// manual install came from.
fn inferred_version(bundles: &[BundlePlan], manifest: &Manifest) -> Option<String> {
    if bundles.is_empty() {
        return None;
    }
    if bundles.iter().all(|b| b.status == BundleStatus::Installed) {
        return Some(manifest.skin.version.clone());
    }
    bundles
        .iter()
        .filter_map(|b| match &b.status {
            BundleStatus::OlderCtrl { version } => semver::Version::parse(version).ok(),
            _ => None,
        })
        .max()
        .map(|v| v.to_string())
}
