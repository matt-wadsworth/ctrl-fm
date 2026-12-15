//! Installing, updating and repairing. One code path serves all three: the
//! plan says which files differ, and only those are touched.

use std::fs::{self, File};
use std::io::{Read, Write};
use std::path::{Path, PathBuf};

use serde::Serialize;
use sha2::{Digest, Sha256};

use crate::discover::GameInstall;
use crate::error::{Error, IoContext, Result};
use crate::gamever::{self, Compatibility};
use crate::journal::{self, Journal, SkinJournal, NEW, OLD};
use crate::manifest::{Bundle, Manifest};
use crate::plan::{self, BundleStatus, Plan, SkinStatus};
use crate::report::{Context, Meter, Step};
use crate::state::{HashCache, Installed, PlacedBundle, PlacedFile, PlacedSkin, State};
use crate::{net, process, util, Platform, SKIN_FOLDER};

#[derive(Clone, Copy, Debug, Default)]
pub struct InstallOptions {
    /// Replace files that match no known hash. Only ever set after the user
    /// has read a clear warning.
    pub force: bool,
}

#[derive(Clone, Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct InstallReport {
    pub version: String,
    pub replaced: Vec<String>,
    pub skipped: Vec<String>,
    pub skin_replaced: bool,
    /// The skin folder is a git working copy and was left alone.
    pub skin_dev_copy: bool,
}

/// Fails when the manifest needs a newer app than the one running.
pub fn check_min_app(manifest: &Manifest, app_version: &str) -> Result<()> {
    let (Ok(required), Ok(running)) = (
        semver::Version::parse(&manifest.skin.min_app),
        semver::Version::parse(app_version),
    ) else {
        return Ok(());
    };
    if required > running {
        return Err(Error::AppTooOld {
            required: required.to_string(),
            running: running.to_string(),
        });
    }
    Ok(())
}

pub fn not_writable(path: &Path, game: Option<&GameInstall>, platform: Platform) -> Error {
    let hint = match (game, platform) {
        (Some(game), _) if game.protected => {
            "Game Pass keeps this folder locked, so CTRL Companion cannot change it. Use the manual steps in the README instead."
        }
        (Some(_), Platform::Win) => "Restart CTRL Companion as administrator and try again.",
        (Some(_), Platform::Mac) => {
            "Open System Settings > Privacy & Security > App Management, allow CTRL Companion, then try again."
        }
        (None, _) => "Check the folder exists and is not read-only, or choose another folder in Settings.",
    };
    Error::NotWritable {
        path: path.to_path_buf(),
        hint: hint.to_string(),
    }
}

struct Job<'m> {
    bundle: &'m Bundle,
    status: BundleStatus,
    on_disk: Option<String>,
    staged: PathBuf,
}

/// Refuses a game that is older than every build the release supports.
pub fn check_game_version(game: Option<&str>, supported: &[String]) -> Result<()> {
    match (game, gamever::compatibility(game, supported)) {
        (Some(game), Compatibility::Older) => Err(Error::GameTooOld {
            game: game.to_string(),
            required: supported.join(" or "),
        }),
        _ => Ok(()),
    }
}

pub fn install(
    ctx: &Context<'_>,
    manifest: &Manifest,
    game: &GameInstall,
    user_dir: &Path,
    options: InstallOptions,
) -> Result<InstallReport> {
    install_reviewed(ctx, manifest, game, user_dir, options, None)
}

/// The desktop passes the reviewed plan. The CLI has its own non-interactive flow.
pub fn install_reviewed(
    ctx: &Context<'_>,
    manifest: &Manifest,
    game: &GameInstall,
    user_dir: &Path,
    options: InstallOptions,
    review_id: Option<&str>,
) -> Result<InstallReport> {
    let dirs = &ctx.dirs;
    let _lock = dirs.lock_operation()?;
    check_min_app(manifest, &ctx.app_version)?;
    ctx.log(format!(
        "Install of CTRL 27 {} requested (app {}, {})",
        manifest.skin.version,
        ctx.app_version,
        ctx.platform.label()
    ));

    // 1. Never work under a running game.
    if process::game_running(&game.root) {
        return Err(Error::GameRunning);
    }
    journal::recover(dirs, &|line| ctx.log(line))?;

    let release = manifest
        .platform(ctx.platform)
        .ok_or_else(|| Error::PlatformNotReleased(ctx.platform.label().to_string()))?;
    // The skin does not work on a game older than the builds it was made
    // for, so this is refused outright. Install anyway does not override it.
    check_game_version(gamever::read(&game.bundle_dir).as_deref(), &release.game_builds)?;
    let mut state = State::load(dirs);
    let mut cache = HashCache::load(dirs);
    let plan: Plan = plan::build(ctx, manifest, game, user_dir, &state, &mut cache)?;
    if review_id.is_some_and(|id| id != plan.preview.review_id) {
        return Err(Error::other("The installation plan changed. Review the updated details and try again."));
    }
    for bundle in &plan.bundles {
        ctx.log(format!("  {}: {:?}", bundle.name, bundle.status));
    }
    ctx.log(format!("  skin folder: {:?}", plan.skin));

    let missing = plan.missing();
    if !missing.is_empty() {
        return Err(Error::MissingGameFiles { names: missing });
    }
    let blocked = plan.blocked();
    if !blocked.is_empty() && !options.force {
        return Err(Error::Blocked { names: blocked });
    }
    if !blocked.is_empty() {
        ctx.log(format!("Install anyway was chosen for: {}", blocked.join(", ")));
    }

    // 2. Probe both target folders before anything is downloaded.
    let skins_dir = user_dir.join("skins");
    let replace_skin = plan.skin.needs_replacing();
    if !util::probe_writable(&game.bundle_dir) {
        return Err(not_writable(&game.bundle_dir, Some(game), ctx.platform));
    }
    if replace_skin {
        fs::create_dir_all(&skins_dir).map_err(|_| not_writable(&skins_dir, None, ctx.platform))?;
        if !util::probe_writable(&skins_dir) {
            return Err(not_writable(&skins_dir, None, ctx.platform));
        }
    }

    let staging = dirs.staging();
    let mut jobs: Vec<Job<'_>> = Vec::new();
    for planned in &plan.bundles {
        if !planned.needs_replacing() {
            continue;
        }
        let bundle = release
            .bundles
            .iter()
            .find(|b| b.name == planned.name)
            .expect("plan is built from the manifest");
        jobs.push(Job {
            bundle,
            status: planned.status.clone(),
            on_disk: planned.on_disk.clone(),
            staged: staging.join(format!("{}.bundle", bundle.patched)),
        });
    }
    let skin_zip = staging.join(format!("{}.zip", manifest.skin.folder.sha256));

    // Verify leftovers before budgeting space and time. Cached files need neither a
    // second download nor a second allocation.
    let mut pending = Vec::new();
    for job in &jobs {
        let b = job.bundle;
        pending.push(Download { url: &b.url, dest: &job.staged, hash: &b.patched, size: b.size, label: &b.name });
    }
    if replace_skin {
        let folder = &manifest.skin.folder;
        pending.push(Download { url: &folder.url, dest: &skin_zip, hash: &folder.sha256, size: folder.size, label: "skin folder" });
    }
    let mut downloads = Vec::new();
    for item in pending {
        if item.dest.is_file() && util::sha256_file_cancellable(item.dest, |_| {}, || ctx.cancelled())? == item.hash {
            ctx.log(format!("Reusing downloaded {}", item.label));
        } else {
            downloads.push(item);
        }
    }
    let bytes = downloads.iter().map(|item| item.size).sum();
    let backups_dir = dirs.backups();
    let check_space = |download, unpacked| crate::space::check(&[
        (&staging, download),
        (&backups_dir, plan.preview.backup_bytes),
        (&game.bundle_dir, plan.preview.bundle_bytes),
        (&skins_dir, unpacked),
    ]);
    check_space(bytes, plan.preview.skin_estimate)?;

    // 3. Download to staging and verify every file before anything is touched.
    if !downloads.is_empty() {
        let mut meter = Meter::new(ctx, Step::Downloading, 0.0, 70.0, bytes, true);
        for item in downloads {
            if ctx.cancelled() {
                return Err(Error::Cancelled);
            }
            ctx.log(format!("Downloading {} from {}", item.label, item.url));
            net::download(item.url, item.dest, item.hash, item.size,
                |bytes| meter.add(bytes, item.label), || ctx.cancelled())?;
        }
    }

    // The signed manifest only gives the compressed size.
    if replace_skin {
        let file = File::open(&skin_zip).ctx(|| format!("Could not open {}", skin_zip.display()))?;
        let archive = zip::ZipArchive::new(file).map_err(|e| Error::Manifest(format!("skin archive: {e}")))?;
        let unpacked = archive.decompressed_size().and_then(|n| u64::try_from(n).ok())
            .ok_or_else(|| Error::Manifest("Unknown skin archive size".into()))?;
        check_space(0, unpacked)?;
    }

    // 4. Back up each original, named by its hash, unless that backup exists.
    let backup_dir = dirs.backup_dir(ctx.platform);
    fs::create_dir_all(&backup_dir).ctx(|| format!("Could not create {}", backup_dir.display()))?;
    let mut backups: Vec<(String, Option<String>)> = Vec::new();
    {
        let to_back_up: u64 = jobs
            .iter()
            .filter(|job| matches!(job.status, BundleStatus::Original | BundleStatus::Unknown))
            .filter_map(|job| fs::metadata(game.bundle_dir.join(&job.bundle.name)).ok())
            .map(|meta| meta.len())
            .sum();
        let mut meter = Meter::new(ctx, Step::BackingUp, 70.0, 80.0, to_back_up, true);
        for job in &jobs {
            let name = &job.bundle.name;
            let backup = match (&job.status, &job.on_disk) {
                (BundleStatus::Original | BundleStatus::Unknown, Some(hash)) => {
                    let target = dirs.backup_file(ctx.platform, hash);
                    if backup_is_good(&target, hash) {
                        ctx.log(format!("Backup of {name} already exists"));
                    } else {
                        let part = util::with_suffix(&target, ".part");
                        util::copy_verified(
                            &game.bundle_dir.join(name),
                            &part,
                            hash,
                            |bytes| meter.add(bytes, name),
                            || ctx.cancelled(),
                        )?;
                        util::rename_retry(&part, &target)?;
                        ctx.log(format!("Backed up {name} as {hash}"));
                    }
                    Some(hash.clone())
                }
                // An earlier CTRL file: the backup was made when it was first replaced.
                _ => known_backup(ctx, &state, job.bundle),
            };
            backups.push((name.clone(), backup));
        }
    }

    // 5. Write each new file beside its target. Still safe to cancel.
    let mut journal = Journal {
        bundle_dir: game.bundle_dir.clone(),
        bundles: jobs.iter().map(|job| job.bundle.name.clone()).collect(),
        skin: None,
        committed: false,
    };
    let skin_new = skins_dir.join(format!("{SKIN_FOLDER}{NEW}"));
    let skin_old = skins_dir.join(format!("{SKIN_FOLDER}{OLD}"));
    let skin_target = skins_dir.join(SKIN_FOLDER);
    let mut skin_files: Vec<PlacedFile> = Vec::new();

    let staged = (|| -> Result<()> {
        let total: u64 = jobs.iter().map(|job| job.bundle.size).sum();
        let mut meter = Meter::new(ctx, Step::Staging, 80.0, 92.0, total, true);
        for job in &jobs {
            let name = &job.bundle.name;
            let target = game.bundle_dir.join(name);
            let beside = util::with_suffix(&target, NEW);
            util::copy_verified(
                &job.staged,
                &beside,
                &job.bundle.patched,
                |bytes| meter.add(bytes, name),
                || ctx.cancelled(),
            )
            .map_err(|error| match error {
                Error::Io { .. } if !util::probe_writable(&game.bundle_dir) => {
                    not_writable(&game.bundle_dir, Some(game), ctx.platform)
                }
                other => other,
            })?;
            cache.stage_verified(&beside, &target, &job.bundle.patched);
        }
        if replace_skin {
            meter.note("skin folder");
            util::remove_dir_retry(&skin_new)?;
            util::remove_dir_retry(&skin_old)?;
            skin_files = extract_skin_cancellable(&skin_zip, &skin_new, || ctx.cancelled())?;
        }
        if ctx.cancelled() {
            return Err(Error::Cancelled);
        }
        Ok(())
    })();
    if let Err(error) = staged {
        journal.clean_up();
        let _ = util::remove_dir_retry(&skin_new);
        return Err(error);
    }

    // 6. Swap by rename. From here on the install runs to the end or rolls back.
    if replace_skin {
        journal.skin = Some(SkinJournal {
            skins_dir: skins_dir.clone(),
            had_previous: skin_target.exists(),
        });
    }
    journal.save(dirs)?;
    ctx.progress(Step::Swapping, "", 92.0, false);
    if process::game_running(&game.root) {
        journal.clean_up();
        Journal::clear(dirs);
        return Err(Error::GameRunning);
    }

    let swapped = (|| -> Result<()> {
        for (index, job) in jobs.iter().enumerate() {
            let target = game.bundle_dir.join(&job.bundle.name);
            util::rename_retry(&target, &util::with_suffix(&target, OLD))?;
            util::rename_retry(&util::with_suffix(&target, NEW), &target)?;
            let percent = 92.0 + 5.0 * ((index + 1) as f32 / jobs.len().max(1) as f32);
            ctx.progress(Step::Swapping, &job.bundle.name, percent, false);
        }
        if replace_skin {
            if skin_target.exists() {
                if plan::is_dev_copy(&skin_target) {
                    return Err(Error::other("The skin folder became a git working copy during the install."));
                }
                util::rename_retry(&skin_target, &skin_old)?;
            }
            util::rename_retry(&skin_new, &skin_target)?;
        }
        Ok(())
    })();
    if let Err(error) = swapped {
        ctx.log(format!("Swap failed: {error}. Rolling back."));
        let rolled_back = journal.roll_back(&|line| ctx.log(line));
        for job in &jobs {
            cache.forget(&game.bundle_dir.join(&job.bundle.name));
        }
        cache.save(dirs);
        if rolled_back.is_ok() {
            Journal::clear(dirs);
        }
        return Err(error);
    }

    // 7. Record what was placed, then commit.
    ctx.progress(Step::Finishing, "", 97.0, false);
    let previous = state.installed.take();
    let mut bundles: Vec<PlacedBundle> = Vec::new();
    for planned in &plan.bundles {
        let bundle = release.bundles.iter().find(|b| b.name == planned.name).expect("in manifest");
        let backup = match backups.iter().find(|(name, _)| name == &planned.name) {
            Some((_, backup)) => backup.clone(),
            None => previous
                .as_ref()
                .and_then(|p| p.bundles.iter().find(|b| b.name == planned.name))
                .and_then(|b| b.backup.clone())
                .or_else(|| existing_backup(ctx, bundle)),
        };
        bundles.push(PlacedBundle {
            name: planned.name.clone(),
            sha256: bundle.patched.clone(),
            backup,
        });
    }
    let skin = if replace_skin {
        Some(PlacedSkin {
            sha256: manifest.skin.folder.sha256.clone(),
            files: skin_files,
        })
    } else {
        previous.and_then(|p| p.skin).filter(|_| plan.skin == SkinStatus::Current)
    };
    state.installed = Some(Installed {
        version: manifest.skin.version.clone(),
        platform: ctx.platform,
        installed_at: util::now_unix(),
        bundles,
        skin,
    });
    state.save(dirs)?;
    journal.committed = true;
    journal.save(dirs)?;
    journal.clean_up();
    Journal::clear(dirs);
    cache.save(dirs);

    let _ = util::remove_dir_retry(&staging);
    prune_backups(ctx, manifest, &state);

    let report = InstallReport {
        version: manifest.skin.version.clone(),
        replaced: jobs.iter().map(|job| job.bundle.name.clone()).collect(),
        skipped: plan
            .bundles
            .iter()
            .filter(|b| b.status == BundleStatus::Installed)
            .map(|b| b.name.clone())
            .collect(),
        skin_replaced: replace_skin,
        skin_dev_copy: plan.skin == SkinStatus::DevCopy,
    };
    ctx.log(format!(
        "Installed CTRL 27 {}: {} bundle(s) replaced, {} already current, skin folder {}",
        report.version,
        report.replaced.len(),
        report.skipped.len(),
        if report.skin_replaced { "replaced" } else { "left as it was" }
    ));
    ctx.progress(Step::Finishing, "", 100.0, false);
    Ok(report)
}

struct Download<'a> {
    url: &'a str,
    dest: &'a Path,
    hash: &'a str,
    size: u64,
    label: &'a str,
}

fn backup_is_good(path: &Path, sha256: &str) -> bool {
    path.is_file() && util::sha256_file(path, |_| {}).is_ok_and(|actual| actual == sha256)
}

/// The backup recorded for a bundle, or one found on disk for a supported
/// original.
fn known_backup(ctx: &Context<'_>, state: &State, bundle: &Bundle) -> Option<String> {
    state
        .placed(&bundle.name)
        .and_then(|placed| placed.backup.clone())
        .filter(|hash| ctx.dirs.backup_file(ctx.platform, hash).is_file())
        .or_else(|| existing_backup(ctx, bundle))
}

pub(crate) fn existing_backup(ctx: &Context<'_>, bundle: &Bundle) -> Option<String> {
    bundle
        .original
        .iter()
        .find(|hash| ctx.dirs.backup_file(ctx.platform, hash).is_file())
        .cloned()
}

/// Deletes backups that match no supported game build and that no installed
/// bundle still depends on.
pub fn prune_backups(ctx: &Context<'_>, manifest: &Manifest, state: &State) {
    let Some(release) = manifest.platform(ctx.platform) else {
        return;
    };
    let Ok(entries) = fs::read_dir(ctx.dirs.backup_dir(ctx.platform)) else {
        return;
    };
    let needed = |hash: &str| {
        release.bundles.iter().any(|b| b.original.iter().any(|o| o == hash))
            || state
                .installed
                .as_ref()
                .is_some_and(|i| i.bundles.iter().any(|b| b.backup.as_deref() == Some(hash)))
    };
    for entry in entries.flatten() {
        let path = entry.path();
        let Some(hash) = path.file_stem().map(|s| s.to_string_lossy().into_owned()) else {
            continue;
        };
        if path.extension().is_some_and(|ext| ext == "bundle") && !needed(&hash) {
            if fs::remove_file(&path).is_ok() {
                ctx.log(format!("Removed an old backup that matches no supported game build: {hash}"));
            }
        } else if path.extension().is_some_and(|ext| ext == "part") {
            let _ = fs::remove_file(&path);
        }
    }
}

/// Unpacks the skin archive into `dest` and returns what was written. The
/// archive may hold the files at its root or inside a `ctrl-27` folder.
pub fn extract_skin(zip_path: &Path, dest: &Path) -> Result<Vec<PlacedFile>> {
    extract_skin_cancellable(zip_path, dest, || false)
}

fn extract_skin_cancellable(zip_path: &Path, dest: &Path, cancelled: impl Fn() -> bool) -> Result<Vec<PlacedFile>> {
    let bad = |message: String| Error::Manifest(format!("skin archive: {message}"));
    let file = File::open(zip_path).ctx(|| format!("Could not open {}", zip_path.display()))?;
    let mut archive = zip::ZipArchive::new(file).map_err(|e| bad(e.to_string()))?;

    let mut names: Vec<(usize, PathBuf)> = Vec::new();
    for index in 0..archive.len() {
        if cancelled() {
            return Err(Error::Cancelled);
        }
        let entry = archive.by_index(index).map_err(|e| bad(e.to_string()))?;
        if entry.is_dir() {
            continue;
        }
        // `enclosed_name` rejects absolute paths and anything that climbs out.
        let path = entry
            .enclosed_name()
            .ok_or_else(|| bad(format!("unsafe path '{}'", entry.name())))?;
        names.push((index, path));
    }
    if names.is_empty() {
        return Err(bad("it is empty".into()));
    }
    let wrapped = names.iter().all(|(_, path)| path.starts_with(SKIN_FOLDER));

    fs::create_dir_all(dest).ctx(|| format!("Could not create {}", dest.display()))?;
    let mut placed = Vec::with_capacity(names.len());
    let mut buffer = vec![0u8; 256 * 1024];
    for (index, path) in names {
        let relative = if wrapped {
            path.strip_prefix(SKIN_FOLDER).expect("checked above").to_path_buf()
        } else {
            path
        };
        let target = dest.join(&relative);
        if let Some(parent) = target.parent() {
            fs::create_dir_all(parent).ctx(|| format!("Could not create {}", parent.display()))?;
        }
        let mut entry = archive.by_index(index).map_err(|e| bad(e.to_string()))?;
        let mut out = File::create(&target).ctx(|| format!("Could not create {}", target.display()))?;
        let mut hasher = Sha256::new();
        loop {
            if cancelled() {
                return Err(Error::Cancelled);
            }
            let count = entry.read(&mut buffer).ctx(|| format!("Could not unpack {}", relative.display()))?;
            if count == 0 {
                break;
            }
            out.write_all(&buffer[..count]).ctx(|| format!("Could not write {}", target.display()))?;
            hasher.update(&buffer[..count]);
        }
        out.sync_all().ctx(|| format!("Could not finish writing {}", target.display()))?;
        placed.push(PlacedFile {
            path: relative.to_string_lossy().replace('\\', "/"),
            sha256: hex::encode(hasher.finalize()),
        });
    }
    if !dest.join("skin.json").is_file() {
        return Err(bad("skin.json is missing".into()));
    }
    placed.sort_by(|a, b| a.path.cmp(&b.path));
    Ok(placed)
}
