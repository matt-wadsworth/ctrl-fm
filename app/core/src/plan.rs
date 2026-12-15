//! Deciding what to do with each file by comparing hashes on disk with the
//! manifest. This one check gives game update detection, repair, and
//! protection against patching the wrong game build.

use std::fs;
use std::path::{Path, PathBuf};
use std::sync::Mutex;
use std::thread;

use serde::Serialize;

use crate::discover::GameInstall;
use crate::error::{IoContext, Result};
use crate::manifest::{Bundle, Manifest};
use crate::report::{Context, Meter, Step};
use crate::state::{HashCache, State};
use crate::{util, Error, SKIN_FOLDER};

#[derive(Clone, Debug, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase", tag = "kind")]
pub enum BundleStatus {
    /// A clean game file for a supported build. Back up, then replace.
    Original,
    /// Already the patched file of the target release. Skip.
    Installed,
    /// The patched file of an older CTRL release. Replace.
    OlderCtrl { version: String },
    /// Anything else: the game updated, or another mod changed it.
    Unknown,
    /// The game folder does not have this file at all.
    Missing,
}

#[derive(Clone, Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct BundlePlan {
    pub name: String,
    pub status: BundleStatus,
    pub size: u64,
    /// SHA-256 of the file on disk, when it exists.
    pub on_disk: Option<String>,
}

impl BundlePlan {
    pub fn needs_replacing(&self) -> bool {
        !matches!(self.status, BundleStatus::Installed | BundleStatus::Missing)
    }

    pub fn is_blocked(&self) -> bool {
        matches!(self.status, BundleStatus::Unknown)
    }
}

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub enum SkinStatus {
    NotInstalled,
    /// Matches the target release, file for file.
    Current,
    /// From another release, or a manual copy the app cannot vouch for.
    Outdated,
    /// Installed by the app, then changed or partly removed.
    Modified,
    /// A git working copy of the skin source. The app never touches it.
    DevCopy,
}

impl SkinStatus {
    pub fn needs_replacing(self) -> bool {
        matches!(self, SkinStatus::NotInstalled | SkinStatus::Outdated | SkinStatus::Modified)
    }
}

#[derive(Clone, Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Plan {
    pub version: String,
    pub bundles: Vec<BundlePlan>,
    pub skin: SkinStatus,
    /// Expected network transfer, excluding apparently complete staged files.
    pub download_bytes: u64,
    pub preview: InstallPreview,
}

#[derive(Clone, Debug, Default, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct InstallPreview {
    /// Ties the desktop confirmation to the folders, release and file states shown.
    pub review_id: String,
    pub new_backups: Vec<String>,
    pub backup_bytes: u64,
    pub bundle_bytes: u64,
    /// The exact expanded size is known only after verifying the ZIP.
    pub skin_estimate: u64,
}

impl Plan {
    pub fn blocked(&self) -> Vec<String> {
        self.names(|b| b.is_blocked())
    }

    pub fn missing(&self) -> Vec<String> {
        self.names(|b| b.status == BundleStatus::Missing)
    }

    pub fn nothing_to_do(&self) -> bool {
        !self.skin.needs_replacing() && self.bundles.iter().all(|b| b.status == BundleStatus::Installed)
    }

    fn names(&self, filter: impl Fn(&BundlePlan) -> bool) -> Vec<String> {
        self.bundles.iter().filter(|b| filter(b)).map(|b| b.name.clone()).collect()
    }
}

pub fn skin_dir(user_dir: &Path) -> PathBuf {
    user_dir.join("skins").join(SKIN_FOLDER)
}

/// Keep the output in manifest order, but start the largest uncached files
/// first so they can overlap with the rest of the scan.
fn scan_bundles(
    ctx: &Context<'_>,
    dir: &Path,
    bundles: &[Bundle],
    cache: &mut HashCache,
) -> Result<Vec<Option<String>>> {
    let mut hashes = vec![None; bundles.len()];
    let mut pending = Vec::new();
    for (bundle, slot) in bundles.iter().zip(&mut hashes) {
        if ctx.cancelled() {
            return Err(Error::Cancelled);
        }
        let path = dir.join(&bundle.name);
        let Ok(meta) = fs::metadata(&path) else {
            continue;
        };
        if !meta.is_file() {
            continue;
        }
        *slot = cache.cached(&path, &meta);
        if slot.is_none() {
            pending.push((path, meta, &bundle.name, slot));
        }
    }
    if pending.is_empty() {
        return Ok(hashes);
    }

    pending.sort_unstable_by_key(|(_, meta, ..)| std::cmp::Reverse(meta.len()));
    let total = pending.iter().map(|(_, meta, ..)| meta.len()).sum();
    let meter = Mutex::new(Meter::new(ctx, Step::Checking, 0.0, 100.0, total, true));
    // Bound simultaneous disk reads and 1 MiB hash buffers, even on many-core CPUs.
    let workers = thread::available_parallelism()
        .map_or(1, |n| n.get())
        .min(3)
        .min(pending.len());
    let queue = Mutex::new(pending.iter_mut());
    let scan = || -> Result<()> {
        loop {
            let next = queue.lock().unwrap().next();
            let Some((path, _, name, slot)) = next else {
                return Ok(());
            };
            **slot = Some(util::sha256_file_cancellable(
                path,
                |bytes| meter.lock().unwrap().add(bytes, name),
                || ctx.cancelled(),
            )?);
        }
    };
    thread::scope(|scope| -> Result<()> {
        // The caller also drains the queue if a helper cannot be started.
        let helpers: Vec<_> = (1..workers)
            .filter_map(|_| thread::Builder::new().spawn_scoped(scope, scan).ok())
            .collect();
        scan()?;
        for helper in helpers {
            helper.join().unwrap()?;
        }
        Ok(())
    })?;
    for (path, meta, _, slot) in pending {
        if let Some(hash) = slot {
            cache.record(&path, &meta, hash);
        }
    }
    Ok(hashes)
}

/// Hashes the files on disk and works out what an install would do.
pub fn build(
    ctx: &Context<'_>,
    manifest: &Manifest,
    game: &GameInstall,
    user_dir: &Path,
    state: &State,
    cache: &mut HashCache,
) -> Result<Plan> {
    let release = manifest
        .platform(ctx.platform)
        .ok_or_else(|| Error::PlatformNotReleased(ctx.platform.label().to_string()))?;

    let hashes = scan_bundles(ctx, &game.bundle_dir, &release.bundles, cache)?;
    let mut bundles = Vec::with_capacity(release.bundles.len());
    for (bundle, on_disk) in release.bundles.iter().zip(hashes) {
        if ctx.cancelled() {
            return Err(Error::Cancelled);
        }
        let status = match on_disk.as_deref() {
            None => BundleStatus::Missing,
            Some(hash) if hash == bundle.patched => BundleStatus::Installed,
            Some(hash) if bundle.original.iter().any(|original| original == hash) => BundleStatus::Original,
            Some(hash) => match manifest.history_version(ctx.platform, &bundle.name, hash) {
                Some(version) => BundleStatus::OlderCtrl {
                    version: version.to_string(),
                },
                None => BundleStatus::Unknown,
            },
        };
        bundles.push(BundlePlan {
            name: bundle.name.clone(),
            status,
            size: bundle.size,
            on_disk,
        });
    }
    cache.save(&ctx.dirs);

    let skin = skin_status(manifest, user_dir, state)?;
    let mut preview = InstallPreview::default();
    let mut download_bytes = 0;
    // Keep Home cheap on a retry. Installation still verifies every staged hash
    // and recomputes free space before writing any replacement files.
    let staged = |name: String, size| {
        fs::metadata(ctx.dirs.staging().join(name)).is_ok_and(|m| m.is_file() && m.len() == size)
    };
    let mut backups = std::collections::HashSet::new();
    for (planned, asset) in bundles.iter().zip(&release.bundles) {
        if !planned.needs_replacing() {
            continue;
        }
        preview.bundle_bytes += asset.size;
        if !staged(format!("{}.bundle", asset.patched), asset.size) {
            download_bytes += asset.size;
        }
        if matches!(planned.status, BundleStatus::Original | BundleStatus::Unknown) {
            if let Some(hash) = &planned.on_disk {
                let size = fs::metadata(game.bundle_dir.join(&planned.name))
                    .ctx(|| format!("Could not inspect {}", planned.name))?.len();
                let backup = ctx.dirs.backup_file(ctx.platform, hash);
                if backups.insert(hash) && !fs::metadata(backup).is_ok_and(|m| m.is_file() && m.len() == size) {
                    preview.new_backups.push(planned.name.clone());
                    preview.backup_bytes += size;
                }
            }
        }
    }
    if skin.needs_replacing() {
        let folder = &manifest.skin.folder;
        preview.skin_estimate = folder.size;
        if !staged(format!("{}.zip", folder.sha256), folder.size) {
            download_bytes += folder.size;
        }
    }

    let review = serde_json::to_vec(&(
        &game.root, user_dir, &manifest.skin, release, &bundles, skin, download_bytes, &preview,
    )).map_err(|e| Error::other(format!("Could not prepare the installation preview ({e}).")))?;
    preview.review_id = util::sha256_bytes(&review);

    Ok(Plan {
        version: manifest.skin.version.clone(),
        bundles,
        skin,
        download_bytes,
        preview,
    })
}

/// True when the folder is a git working copy, which is how the skin's own
/// source is checked out. Replacing it would destroy work in progress.
pub fn is_dev_copy(skin_dir: &Path) -> bool {
    skin_dir.join(".git").exists()
}

pub fn skin_status(manifest: &Manifest, user_dir: &Path, state: &State) -> Result<SkinStatus> {
    let dir = skin_dir(user_dir);
    if !dir.exists() {
        return Ok(SkinStatus::NotInstalled);
    }
    if is_dev_copy(&dir) {
        return Ok(SkinStatus::DevCopy);
    }
    let Some(placed) = state.installed.as_ref().and_then(|i| i.skin.as_ref()) else {
        return Ok(SkinStatus::Outdated);
    };
    if placed.sha256 != manifest.skin.folder.sha256 {
        return Ok(SkinStatus::Outdated);
    }
    for file in &placed.files {
        let path = dir.join(file.path.replace('/', std::path::MAIN_SEPARATOR_STR));
        if !path.is_file() || util::sha256_file(&path, |_| {})? != file.sha256 {
            return Ok(SkinStatus::Modified);
        }
    }
    Ok(SkinStatus::Current)
}
