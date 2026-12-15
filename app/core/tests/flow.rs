//! End-to-end tests of the engine against temporary folders. Nothing here
//! touches a real game install or the network: release assets are local
//! files, which the downloader reads the same way it reads a URL.

use std::fs;
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicBool, Ordering};

use ctrl_core::apply::{self, InstallOptions};
use ctrl_core::discover::{self, GameInstall};
use ctrl_core::journal::{self, Journal, NEW, OLD};
use ctrl_core::manifest::{self, Manifest};
use ctrl_core::paths::AppDirs;
use ctrl_core::plan::{BundleStatus, SkinStatus};
use ctrl_core::publish::{self, BuildInput};
use ctrl_core::report::{Context, Reporter, Silent};
use ctrl_core::state::State;
use ctrl_core::status::{self, HomeState, ManifestSource, Snapshot};
use ctrl_core::gamever::{self, Compatibility};
use ctrl_core::{restore, util, Error, Platform};
use tempfile::TempDir;

const BUNDLES: [&str; 3] = [
    "ui-backgrounds_assets_common.bundle",
    "ui-icons_assets_common.bundle",
    "ui-tileslayouts_assets_all.bundle",
];
const PLATFORM: Platform = Platform::Win;
const APP_VERSION: &str = "0.1.0";

struct Fixture {
    _temp: TempDir,
    root: PathBuf,
    game: GameInstall,
    user_dir: PathBuf,
    dirs: AppDirs,
}

fn original(name: &str) -> Vec<u8> {
    format!("clean game file {name} ").repeat(4000).into_bytes()
}

fn patched(name: &str, version: &str) -> Vec<u8> {
    format!("CTRL 27 {version} build of {name} ").repeat(4100).into_bytes()
}

impl Fixture {
    fn new() -> Self {
        let temp = tempfile::tempdir().unwrap();
        let root = temp.path().to_path_buf();
        let game_root = root.join("Football Manager 27");
        let bundle_dir = PLATFORM.bundle_dir(&game_root);
        fs::create_dir_all(&bundle_dir).unwrap();
        for name in BUNDLES {
            fs::write(bundle_dir.join(name), original(name)).unwrap();
        }
        fs::write(game_root.join("fm_Data/globalgamemanagers"), gamever::fixture::managers("27.0.0.2500001")).unwrap();
        // A bundle the skin never patches. It must never change.
        fs::write(bundle_dir.join("ui-untouched_assets_all.bundle"), b"left alone").unwrap();

        let user_dir = root.join("user");
        fs::create_dir_all(user_dir.join("skins").join("another-skin")).unwrap();
        fs::write(user_dir.join("skins/another-skin/skin.json"), b"{}").unwrap();

        let dirs = AppDirs::at(root.join("home"));
        let game = discover::validate_game_dir(&game_root, PLATFORM).unwrap();
        let fixture = Self {
            _temp: temp,
            root,
            game,
            user_dir,
            dirs,
        };
        fixture.record_baseline("27.0.0");
        let ctx = fixture.ctx(&Silent);
        status::set_game_dir(&ctx, &fixture.game.root).unwrap();
        status::set_user_dir(&ctx, &fixture.user_dir).unwrap();
        fixture
    }

    fn ctx<'a>(&self, reporter: &'a dyn Reporter) -> Context<'a> {
        Context::new(self.dirs.clone(), PLATFORM, APP_VERSION, reporter)
    }

    /// Stands in for a game update that changes the version the game reports.
    fn set_game_version(&self, version: &str) {
        fs::write(self.game.root.join("fm_Data/globalgamemanagers"), gamever::fixture::managers(version)).unwrap();
    }

    fn bundle(&self, name: &str) -> PathBuf {
        self.game.bundle_dir.join(name)
    }

    fn read_bundle(&self, name: &str) -> Vec<u8> {
        fs::read(self.bundle(name)).unwrap()
    }

    fn skin_dir(&self) -> PathBuf {
        self.user_dir.join("skins").join("ctrl-27")
    }

    fn dist(&self, version: &str) -> PathBuf {
        self.root.join("dist").join(version)
    }

    fn record_baseline(&self, game_build: &str) {
        let baseline =
            publish::record_baseline(&self.game.bundle_dir, PLATFORM, game_build, &["ui-"], &Default::default(), |_| {})
                .unwrap();
        let path = self.root.join("baselines").join(game_build).join("win.json");
        util::write_atomic(&path, &serde_json::to_vec(&baseline).unwrap()).unwrap();
    }

    /// Stages a release the way Prepare-Release.ps1 does. `changed` lists the
    /// bundles whose contents are new in this version; the rest keep the
    /// contents of `base_version`.
    fn stage(&self, version: &str, base_version: &str, changed: &[&str]) {
        let dist = self.dist(version);
        let bundles = dist.join("win").join("bundles");
        fs::create_dir_all(&bundles).unwrap();
        for name in BUNDLES {
            let from = if changed.contains(&name) { version } else { base_version };
            fs::write(bundles.join(name), patched(name, from)).unwrap();
        }
        let skin = dist.join("win").join("skin").join("ctrl-27");
        fs::create_dir_all(skin.join("styles").join("screens")).unwrap();
        fs::write(skin.join("skin.json"), br#"{"Name":"CTRL 27","Sheets":["main.uss"]}"#).unwrap();
        fs::write(skin.join("main.uss"), format!("/* CTRL 27 {version} */")).unwrap();
        fs::write(skin.join("styles/theme.uss"), b":root { --ctrl-primary: #fbc500; }").unwrap();
        fs::write(skin.join("styles/screens/club.uss"), b".club { }").unwrap();
        fs::write(skin.join("styles/TESTING.uss"), b"/* nothing active */").unwrap();
    }

    /// Builds the manifest for a staged release, then points every asset at
    /// its local file in place of a GitHub URL.
    fn manifest(&self, version: &str, previous: Option<&Manifest>) -> (Manifest, Vec<String>) {
        let game_builds = vec!["27.0.0".to_string()];
        let dist = self.dist(version);
        let output = publish::build_manifest(&BuildInput {
            version,
            date: "2026-12-05",
            repo: "matt-wadsworth/ctrl-fm",
            min_app: "0.1.0",
            dist: &dist,
            work_dir: None,
            baselines: &self.root.join("baselines"),
            game_builds: &game_builds,
            platforms: &[Platform::Win, Platform::Mac],
            previous,
            changelog: None,
            history_dists: &[],
        })
        .unwrap();
        let uploaded: Vec<String> = output.uploads.iter().map(|u| u.name.clone()).collect();
        let mut manifest = output.manifest;
        let local = |url: &str| -> String {
            // An unchanged asset keeps the previous manifest's (already local) URL.
            if !url.starts_with("https://") {
                return url.to_string();
            }
            // .../releases/download/files-<version>/<asset>
            let mut parts = url.rsplit('/');
            let asset = parts.next().unwrap();
            let tag = parts.next().unwrap().trim_start_matches("files-");
            let dist = self.dist(tag);
            match asset.strip_prefix("win-") {
                Some(name) => dist.join("win").join("bundles").join(name),
                None => dist.join(asset),
            }
            .to_string_lossy()
            .into_owned()
        };
        manifest.skin.folder.url = local(&manifest.skin.folder.url);
        for bundle in &mut manifest.platforms.get_mut("win").unwrap().bundles {
            bundle.url = local(&bundle.url);
        }
        manifest.validate().unwrap();
        (manifest, uploaded)
    }

    fn release(&self, version: &str) -> Manifest {
        self.stage(version, version, &BUNDLES);
        self.manifest(version, None).0
    }

    fn install(&self, manifest: &Manifest) -> ctrl_core::Result<apply::InstallReport> {
        apply::install(&self.ctx(&Silent), manifest, &self.game, &self.user_dir, InstallOptions::default())
    }

    fn snapshot(&self, manifest: &Manifest) -> Snapshot {
        status::snapshot(
            &self.ctx(&Silent),
            ManifestSource {
                manifest: Some(manifest),
                error: None,
                stale: false,
            },
        )
        .unwrap()
    }

    fn leftovers(&self) -> Vec<String> {
        let mut found = Vec::new();
        for dir in [self.game.bundle_dir.clone(), self.user_dir.join("skins")] {
            for entry in fs::read_dir(dir).unwrap().flatten() {
                let name = entry.file_name().to_string_lossy().into_owned();
                if name.ends_with(NEW) || name.ends_with(OLD) || name.contains(".ctrl-write-test") {
                    found.push(name);
                }
            }
        }
        found
    }
}

#[test]
fn partial_scan_counts_only_uncached_bytes_and_preserves_order() {
    use ctrl_core::report::{Progress, Step};
    use std::sync::Mutex;

    #[derive(Default)]
    struct Scan(Mutex<Vec<Progress>>);
    impl Reporter for Scan {
        fn progress(&self, progress: &Progress) {
            if progress.step == Step::Checking {
                self.0.lock().unwrap().push(progress.clone());
            }
        }
    }

    let fx = Fixture::new();
    let manifest = fx.release("1.1.0");
    let before = fx.snapshot(&manifest);
    let changed = &before.bundles[1].name;
    fs::write(fx.bundle(changed), b"edited").unwrap();
    fs::remove_file(fx.bundle(&before.bundles[2].name)).unwrap();
    let reporter = Scan::default();
    let after = status::snapshot(
        &fx.ctx(&reporter),
        ManifestSource { manifest: Some(&manifest), error: None, stale: false },
    ).unwrap();
    for (old, new) in before.bundles.iter().zip(&after.bundles) {
        assert_eq!(old.name, new.name);
    }
    assert_eq!(after.bundles[0].status, BundleStatus::Original);
    assert_eq!(after.bundles[1].status, BundleStatus::Unknown);
    assert_eq!(after.bundles[2].status, BundleStatus::Missing);
    let events = reporter.0.lock().unwrap();
    assert_eq!(events.last().unwrap().percent, 100.0);
    assert_eq!(&events.last().unwrap().detail, changed);
}

#[test]
fn refresh_reuses_verified_bundles_but_rechecks_edits() {
    let fx = Fixture::new();
    let manifest = fx.release("1.1.0");
    fx.install(&manifest).unwrap();
    let check_cached = || {
        let mut cache = ctrl_core::state::HashCache::load(&fx.dirs);
        for name in BUNDLES {
            let hash = cache.sha256(&fx.bundle(name), |_| panic!("reread {name}")).unwrap();
            assert_eq!(hash, Some(util::sha256_bytes(&fx.read_bundle(name))));
        }
    };
    check_cached();
    restore::restore(&fx.ctx(&Silent), &fx.game, Some(&manifest)).unwrap();
    check_cached();

    let path = fx.bundle(BUNDLES[0]);
    let edited = vec![42; fx.read_bundle(BUNDLES[0]).len()];
    fs::write(&path, &edited).unwrap();
    fs::File::options().write(true).open(&path).unwrap()
        .set_modified(std::time::UNIX_EPOCH + std::time::Duration::from_secs(1234)).unwrap();
    let mut cache = ctrl_core::state::HashCache::load(&fx.dirs);
    let mut read = 0;
    let hash = cache.sha256(&path, |bytes| read += bytes).unwrap();
    assert_eq!(read, edited.len() as u64);
    assert_eq!(hash, Some(util::sha256_bytes(&edited)));
}

#[test]
fn fresh_install_then_second_run_is_a_no_op() {
    let fx = Fixture::new();
    let manifest = fx.release("1.1.0");

    let before = fx.snapshot(&manifest);
    assert_eq!(before.home, HomeState::NotInstalled);
    assert_eq!(before.installed_version, None);
    assert!(before.bundles.iter().all(|b| b.status == BundleStatus::Original));
    assert!(before.download_bytes > 0);
    let preview = before.preview.as_ref().unwrap();
    assert_eq!(preview.new_backups, BUNDLES);
    assert_eq!(preview.backup_bytes, BUNDLES.iter().map(|name| original(name).len() as u64).sum::<u64>());
    assert_eq!(preview.bundle_bytes + preview.skin_estimate, before.download_bytes);

    let report = fx.install(&manifest).unwrap();
    assert_eq!(report.replaced.len(), 3);
    assert!(report.skin_replaced);
    for name in BUNDLES {
        assert_eq!(fx.read_bundle(name), patched(name, "1.1.0"));
        let backup = fx.dirs.backup_file(PLATFORM, &util::sha256_bytes(&original(name)));
        assert_eq!(fs::read(backup).unwrap(), original(name), "backup holds the original");
    }
    assert_eq!(fx.read_bundle("ui-untouched_assets_all.bundle"), b"left alone");
    assert!(fx.skin_dir().join("skin.json").is_file());
    assert!(fx.skin_dir().join("styles/screens/club.uss").is_file());
    assert!(fx.user_dir.join("skins/another-skin/skin.json").is_file());
    assert!(fx.leftovers().is_empty(), "no staging files are left: {:?}", fx.leftovers());
    assert!(Journal::load(&fx.dirs).is_none());
    assert!(!fx.dirs.staging().exists());

    let after = fx.snapshot(&manifest);
    assert_eq!(after.home, HomeState::UpToDate);
    assert_eq!(after.installed_version.as_deref(), Some("1.1.0"));
    assert_eq!(after.skin, Some(SkinStatus::Current));
    assert_eq!(after.download_bytes, 0);
    assert!(after.preview.is_none());
    assert_eq!(after.backup.files, 3);

    let again = fx.install(&manifest).unwrap();
    assert!(again.replaced.is_empty());
    assert!(!again.skin_replaced);
    assert_eq!(again.skipped.len(), 3);
}

#[test]
fn update_downloads_only_what_changed() {
    let fx = Fixture::new();
    let v1 = fx.release("1.1.0");
    fx.install(&v1).unwrap();

    // 1.2.0 changes one bundle and the skin folder.
    fx.stage("1.2.0", "1.1.0", &[BUNDLES[1]]);
    let (v2, uploaded) = fx.manifest("1.2.0", Some(&v1));
    assert_eq!(
        uploaded,
        [format!("win-{}", BUNDLES[1]), "ctrl-27-skin-1.2.0.zip".to_string()],
        "unchanged bundles are not uploaded again"
    );
    assert_eq!(v2.history.len(), 1);
    assert_eq!(v2.history[0].version, "1.1.0");
    // Only the bundle that changed is history. The other two are still current.
    assert_eq!(v2.history[0].patched["win"].len(), 1);

    let snapshot = fx.snapshot(&v2);
    assert_eq!(snapshot.home, HomeState::UpdateAvailable);
    let changed = v2.platform(PLATFORM).unwrap().bundles.iter().find(|b| b.name == BUNDLES[1]).unwrap();
    assert_eq!(snapshot.download_bytes, changed.size + v2.skin.folder.size);
    let preview = snapshot.preview.unwrap();
    assert_eq!(preview.bundle_bytes, changed.size);
    assert!(preview.new_backups.is_empty());

    let report = fx.install(&v2).unwrap();
    assert_eq!(report.replaced, [BUNDLES[1]]);
    assert_eq!(report.skipped.len(), 2);
    assert_eq!(fx.read_bundle(BUNDLES[1]), patched(BUNDLES[1], "1.2.0"));
    assert_eq!(fs::read_to_string(fx.skin_dir().join("main.uss")).unwrap(), "/* CTRL 27 1.2.0 */");
    assert_eq!(fx.snapshot(&v2).home, HomeState::UpToDate);

    // The backup is still the clean original, not the 1.1.0 file.
    let state = State::load(&fx.dirs);
    let placed = state.placed(BUNDLES[1]).unwrap();
    assert_eq!(placed.backup.as_deref(), Some(util::sha256_bytes(&original(BUNDLES[1])).as_str()));

    let restored = restore::restore(&fx.ctx(&Silent), &fx.game, Some(&v2)).unwrap();
    assert_eq!(restored.restored.len(), 3);
    for name in BUNDLES {
        assert_eq!(fx.read_bundle(name), original(name));
    }
}

#[test]
fn manual_install_of_an_older_release_is_recognised() {
    let fx = Fixture::new();
    let v1 = fx.release("1.1.0");
    fx.stage("1.2.0", "1.1.0", &[BUNDLES[0], BUNDLES[2]]);
    let (v2, _) = fx.manifest("1.2.0", Some(&v1));

    // The user copied the 1.1.0 files in by hand. The app has no record.
    for name in BUNDLES {
        fs::write(fx.bundle(name), patched(name, "1.1.0")).unwrap();
    }
    fs::create_dir_all(fx.skin_dir()).unwrap();
    fs::write(fx.skin_dir().join("skin.json"), b"{}").unwrap();
    fs::write(fx.skin_dir().join("stale.uss"), b"old").unwrap();

    let snapshot = fx.snapshot(&v2);
    assert_eq!(snapshot.home, HomeState::UpdateAvailable);
    assert_eq!(snapshot.installed_version.as_deref(), Some("1.1.0"));
    assert_eq!(snapshot.skin, Some(SkinStatus::Outdated));
    assert!(snapshot.blocked.is_empty());

    let report = fx.install(&v2).unwrap();
    assert_eq!(report.replaced.len(), 2);
    assert!(!fx.skin_dir().join("stale.uss").exists(), "the skin folder is replaced whole");
    assert_eq!(fx.snapshot(&v2).home, HomeState::UpToDate);

    // No original was ever seen, so there is nothing to restore from.
    let restored = restore::restore(&fx.ctx(&Silent), &fx.game, Some(&v2)).unwrap();
    assert!(restored.restored.is_empty());
    assert_eq!(restored.missing_backup.len(), 3);
    assert_eq!(fx.read_bundle(BUNDLES[0]), patched(BUNDLES[0], "1.2.0"), "nothing was changed");
}

#[test]
fn game_update_blocks_install_until_forced() {
    let fx = Fixture::new();
    let manifest = fx.release("1.1.0");
    fx.install(&manifest).unwrap();

    // Steam updates the game: one patched bundle becomes a new original.
    let new_build = b"a clean file from a newer game build".repeat(500);
    fs::write(fx.bundle(BUNDLES[0]), &new_build).unwrap();

    let snapshot = fx.snapshot(&manifest);
    assert_eq!(snapshot.home, HomeState::GameUpdated);
    assert_eq!(snapshot.blocked, [BUNDLES[0]]);
    let preview = snapshot.preview.unwrap();
    assert_eq!(preview.new_backups, [BUNDLES[0]]);
    assert_eq!(preview.backup_bytes, new_build.len() as u64);
    assert_eq!(preview.skin_estimate, 0);
    assert!(fx.skin_dir().join("skin.json").is_file(), "the skin folder keeps working");

    match fx.install(&manifest) {
        Err(Error::Blocked { names }) => assert_eq!(names, [BUNDLES[0]]),
        other => panic!("expected a blocked install, got {other:?}"),
    }
    assert_eq!(fx.read_bundle(BUNDLES[0]), new_build, "nothing was changed");
    assert!(fx.leftovers().is_empty());

    // Restore leaves the file the game replaced alone.
    let restored = restore::restore(&fx.ctx(&Silent), &fx.game, Some(&manifest)).unwrap();
    assert_eq!(restored.left_alone, [BUNDLES[0]]);
    assert_eq!(restored.restored.len(), 2);
    assert_eq!(fx.read_bundle(BUNDLES[0]), new_build);

    // "Install anyway" backs the unknown file up first, so it can come back.
    let forced = apply::install(
        &fx.ctx(&Silent),
        &manifest,
        &fx.game,
        &fx.user_dir,
        InstallOptions { force: true },
    )
    .unwrap();
    assert_eq!(forced.replaced.len(), 3);
    assert_eq!(fx.read_bundle(BUNDLES[0]), patched(BUNDLES[0], "1.1.0"));
    let restored = restore::restore(&fx.ctx(&Silent), &fx.game, Some(&manifest)).unwrap();
    assert_eq!(restored.restored.len(), 3);
    assert_eq!(fx.read_bundle(BUNDLES[0]), new_build);
}

#[test]
fn old_backups_are_pruned_once_no_build_needs_them() {
    let fx = Fixture::new();
    let v1 = fx.release("1.1.0");
    fx.install(&v1).unwrap();
    let old_backup = fx.dirs.backup_file(PLATFORM, &util::sha256_bytes(&original(BUNDLES[0])));
    assert!(old_backup.is_file());

    // The game updates every patched bundle. A new baseline and release follow.
    for name in BUNDLES {
        fs::write(fx.bundle(name), format!("game build 27.1.0 {name}").repeat(900)).unwrap();
    }
    fs::remove_dir_all(fx.root.join("baselines")).unwrap();
    fx.record_baseline("27.0.0");
    let v2 = fx.release("1.2.0");
    assert_eq!(fx.snapshot(&v2).home, HomeState::UpdateAvailable);

    fx.install(&v2).unwrap();
    assert!(!old_backup.exists(), "the backup for the previous game build is gone");
    assert_eq!(fx.snapshot(&v2).backup.files, 3);
}

#[test]
fn repair_replaces_only_the_file_that_differs() {
    let fx = Fixture::new();
    let manifest = fx.release("1.1.0");
    fx.install(&manifest).unwrap();

    // Steam's verify puts one original back, and a skin file goes missing.
    fs::write(fx.bundle(BUNDLES[2]), original(BUNDLES[2])).unwrap();
    fs::remove_file(fx.skin_dir().join("styles/theme.uss")).unwrap();

    let snapshot = fx.snapshot(&manifest);
    assert_eq!(snapshot.home, HomeState::Repair);
    assert_eq!(snapshot.skin, Some(SkinStatus::Modified));
    assert!(snapshot.preview.unwrap().new_backups.is_empty());

    let report = fx.install(&manifest).unwrap();
    assert_eq!(report.replaced, [BUNDLES[2]]);
    assert!(report.skin_replaced);
    assert!(fx.skin_dir().join("styles/theme.uss").is_file());
    assert_eq!(fx.snapshot(&manifest).home, HomeState::UpToDate);
}

#[test]
fn uninstall_removes_only_what_the_app_placed() {
    let fx = Fixture::new();
    let manifest = fx.release("1.1.0");
    fx.install(&manifest).unwrap();
    // A file the user added to the skin folder afterwards.
    fs::write(fx.skin_dir().join("my-notes.txt"), b"mine").unwrap();

    let report = restore::uninstall(&fx.ctx(&Silent), &fx.game, Some(&fx.user_dir), Some(&manifest)).unwrap();
    assert_eq!(report.restored.len(), 3);
    assert!(report.missing_backup.is_empty());
    assert_eq!(report.skin_files_removed, 5);
    for name in BUNDLES {
        assert_eq!(fx.read_bundle(name), original(name));
    }
    assert!(!fx.skin_dir().join("skin.json").exists());
    assert!(!fx.skin_dir().join("styles").exists(), "empty folders are removed");
    assert_eq!(fs::read(fx.skin_dir().join("my-notes.txt")).unwrap(), b"mine");
    assert!(fx.user_dir.join("skins/another-skin/skin.json").is_file());
    assert!(State::load(&fx.dirs).installed.is_none());
    assert!(!fx.dirs.backup_dir(PLATFORM).exists());
    assert!(fx.leftovers().is_empty());
}

#[test]
fn a_git_working_copy_of_the_skin_is_never_touched() {
    let fx = Fixture::new();
    let manifest = fx.release("1.1.0");
    fs::create_dir_all(fx.skin_dir().join(".git")).unwrap();
    fs::write(fx.skin_dir().join("main.uss"), b"work in progress").unwrap();

    assert_eq!(fx.snapshot(&manifest).skin, Some(SkinStatus::DevCopy));
    let report = fx.install(&manifest).unwrap();
    assert!(report.skin_dev_copy);
    assert!(!report.skin_replaced);
    assert_eq!(report.replaced.len(), 3);
    assert_eq!(fs::read(fx.skin_dir().join("main.uss")).unwrap(), b"work in progress");
    assert_eq!(fx.snapshot(&manifest).home, HomeState::UpToDate);

    let report = restore::uninstall(&fx.ctx(&Silent), &fx.game, Some(&fx.user_dir), Some(&manifest)).unwrap();
    assert_eq!(report.skin_files_removed, 0);
    assert_eq!(fs::read(fx.skin_dir().join("main.uss")).unwrap(), b"work in progress");
    assert!(fx.skin_dir().join(".git").is_dir());
}

#[test]
fn a_corrupted_download_changes_nothing() {
    let fx = Fixture::new();
    let manifest = fx.release("1.1.0");
    // The asset on the server no longer matches the manifest.
    let asset = fx.dist("1.1.0").join("win/bundles").join(BUNDLES[1]);
    let mut bytes = fs::read(&asset).unwrap();
    bytes[10] ^= 0xff;
    fs::write(&asset, bytes).unwrap();

    match fx.install(&manifest) {
        Err(Error::HashMismatch { name, .. }) => assert!(name.contains(".bundle")),
        other => panic!("expected a checksum failure, got {other:?}"),
    }
    for name in BUNDLES {
        assert_eq!(fx.read_bundle(name), original(name));
    }
    assert!(!fx.skin_dir().exists());
    assert!(fx.leftovers().is_empty());
    assert!(State::load(&fx.dirs).installed.is_none());
}

/// Asks to cancel once the engine reports a given step.
struct CancelAt {
    step: ctrl_core::report::Step,
    hit: AtomicBool,
}

impl Reporter for CancelAt {
    fn progress(&self, progress: &ctrl_core::report::Progress) {
        if progress.step == self.step {
            self.hit.store(true, Ordering::SeqCst);
        }
    }
    fn cancelled(&self) -> bool {
        self.hit.load(Ordering::SeqCst)
    }
}

#[test]
fn cancelling_mid_bundle_does_not_cache_a_partial_hash() {
    use ctrl_core::report::{Progress, Step};

    struct StopAfterChunk(AtomicBool);
    impl Reporter for StopAfterChunk {
        fn progress(&self, progress: &Progress) {
            if progress.step == Step::Checking && progress.percent > 0.0 {
                assert!(progress.percent < 100.0);
                self.0.store(true, Ordering::SeqCst);
            }
        }
        fn cancelled(&self) -> bool {
            self.0.load(Ordering::SeqCst)
        }
    }

    let fx = Fixture::new();
    let manifest = fx.release("1.1.0");
    fx.snapshot(&manifest);
    let bytes = vec![9; 4 * 1024 * 1024];
    fs::write(fx.bundle(BUNDLES[0]), &bytes).unwrap();
    let reporter = StopAfterChunk(AtomicBool::new(false));
    let result = apply::install(&fx.ctx(&reporter), &manifest, &fx.game, &fx.user_dir, InstallOptions::default());
    assert!(matches!(result, Err(Error::Cancelled)));
    let snapshot = fx.snapshot(&manifest);
    let bundle = snapshot.bundles.iter().find(|b| b.name == BUNDLES[0]).unwrap();
    assert_eq!(bundle.on_disk, Some(util::sha256_bytes(&bytes)));
}

#[test]
fn cancelling_during_extraction_cleans_up_and_allows_retry() {
    struct CancelDuringExtraction(PathBuf, u64);
    impl Reporter for CancelDuringExtraction {
        fn cancelled(&self) -> bool {
            self.0.metadata().is_ok_and(|meta| meta.len() > 0 && meta.len() < self.1)
        }
    }

    let fx = Fixture::new();
    fx.stage("1.1.0", "1.1.0", &BUNDLES);
    let content = vec![37; 800_000];
    fs::write(fx.dist("1.1.0").join("win/skin/ctrl-27/large.bin"), &content).unwrap();
    let manifest = fx.manifest("1.1.0", None).0;
    let staged = util::with_suffix(&fx.skin_dir(), NEW).join("large.bin");
    let reporter = CancelDuringExtraction(staged, content.len() as u64);
    let result = apply::install(
        &fx.ctx(&reporter),
        &manifest,
        &fx.game,
        &fx.user_dir,
        InstallOptions::default(),
    );
    assert!(matches!(result, Err(Error::Cancelled)));
    assert!(fx.leftovers().is_empty());
    assert!(!fx.skin_dir().exists());
    for name in BUNDLES {
        assert_eq!(fx.read_bundle(name), original(name));
    }
    fx.install(&manifest).unwrap();
    assert_eq!(fs::read(fx.skin_dir().join("large.bin")).unwrap(), content);
    assert_eq!(fx.snapshot(&manifest).home, HomeState::UpToDate);
}

#[test]
fn retry_only_counts_bytes_that_still_need_downloading() {
    use std::sync::Mutex;
    #[derive(Default)]
    struct Transfers(Mutex<Vec<(u64, u64)>>);
    impl Reporter for Transfers {
        fn progress(&self, p: &ctrl_core::report::Progress) {
            if let Some(t) = &p.transfer {
                self.0.lock().unwrap().push((t.received, t.total));
            }
        }
    }
    let fx = Fixture::new();
    let manifest = fx.release("1.1.0");
    let stop = CancelAt { step: ctrl_core::report::Step::BackingUp, hit: AtomicBool::new(false) };
    let run = |r: &dyn Reporter| apply::install(&fx.ctx(r), &manifest, &fx.game, &fx.user_dir, InstallOptions::default());
    assert!(matches!(run(&stop), Err(Error::Cancelled)));
    let folder = &manifest.skin.folder;
    fs::write(fx.dirs.staging().join(format!("{}.zip", folder.sha256)), b"corrupt").unwrap();
    let reporter = Transfers::default();
    run(&reporter).unwrap();
    let transfers = reporter.0.lock().unwrap();
    assert_eq!(transfers.last(), Some(&(folder.size, folder.size)));
    assert!(transfers.iter().all(|&(received, total)| received <= total && total == folder.size));
}

#[test]
fn confirmation_only_applies_to_the_reviewed_files() {
    let fx = Fixture::new();
    let manifest = fx.release("1.1.0");
    fs::write(fx.bundle(BUNDLES[0]), b"another mod").unwrap();
    let first = fx.snapshot(&manifest).preview.unwrap();
    fs::write(fx.bundle(BUNDLES[1]), b"changed after review").unwrap();
    let confirm = |id: &str| apply::install_reviewed(
        &fx.ctx(&Silent), &manifest, &fx.game, &fx.user_dir, InstallOptions { force: true }, Some(id),
    );
    let error = confirm(&first.review_id).unwrap_err();
    assert!(error.to_string().contains("plan changed"));
    assert_eq!(fx.read_bundle(BUNDLES[1]), b"changed after review");
    assert!(!fx.skin_dir().exists());
    assert!(fs::read_dir(fx.dirs.staging()).unwrap().next().is_none());
    let updated = fx.snapshot(&manifest).preview.unwrap();
    assert_ne!(updated.review_id, first.review_id);
    assert_eq!(confirm(&updated.review_id).unwrap().replaced, BUNDLES);
}

#[test]
fn insufficient_space_stops_before_fetching_or_replacing() {
    let fx = Fixture::new();
    let mut manifest = fx.release("1.1.0");
    manifest.skin.folder.size = 1 << 60;
    manifest.skin.folder.url = "missing.zip".into();
    assert!(matches!(fx.install(&manifest), Err(Error::InsufficientSpace { .. })));
    assert!(fs::read_dir(fx.dirs.staging()).unwrap().next().is_none());
    for name in BUNDLES {
        assert_eq!(fx.read_bundle(name), original(name));
    }
}

#[test]
fn active_install_excludes_recovery_and_restore() {
    let fx = Fixture::new();
    let manifest = fx.release("1.1.0");
    let _guard = fx.dirs.lock_operation().unwrap();
    let ctx = fx.ctx(&Silent);
    let source = ManifestSource { manifest: Some(&manifest), error: None, stale: false };
    assert!(status::snapshot(&ctx, source).is_err());
    assert!(fx.install(&manifest).is_err());
    assert!(restore::restore(&ctx, &fx.game, Some(&manifest)).is_err());
    for name in BUNDLES {
        assert_eq!(fx.read_bundle(name), original(name));
    }
}

#[test]
fn cancelling_before_the_swap_changes_nothing() {
    use ctrl_core::report::Step;
    for step in [Step::Downloading, Step::BackingUp, Step::Staging] {
        let fx = Fixture::new();
        let manifest = fx.release("1.1.0");
        let reporter = CancelAt {
            step,
            hit: AtomicBool::new(false),
        };
        let result = apply::install(
            &fx.ctx(&reporter),
            &manifest,
            &fx.game,
            &fx.user_dir,
            InstallOptions::default(),
        );
        assert!(matches!(result, Err(Error::Cancelled)), "cancel at {step:?} gave {result:?}");
        for name in BUNDLES {
            assert_eq!(fx.read_bundle(name), original(name), "cancel at {step:?}");
        }
        assert!(!fx.skin_dir().exists());
        assert!(fx.leftovers().is_empty(), "cancel at {step:?} left {:?}", fx.leftovers());
        assert!(State::load(&fx.dirs).installed.is_none());

        // A later run completes normally and reuses what was downloaded.
        fx.install(&manifest).unwrap();
        assert_eq!(fx.snapshot(&manifest).home, HomeState::UpToDate);
    }
}

#[test]
fn an_interrupted_swap_is_rolled_back_on_next_launch() {
    let fx = Fixture::new();
    let manifest = fx.release("1.1.0");

    // Recreate the state a power cut would leave mid-swap: the first bundle
    // swapped, the second halfway, the third not started, the skin moved in.
    let swap = |name: &str, finish: bool| {
        let target = fx.bundle(name);
        fs::write(util::with_suffix(&target, NEW), patched(name, "1.1.0")).unwrap();
        fs::rename(&target, util::with_suffix(&target, OLD)).unwrap();
        if finish {
            fs::rename(util::with_suffix(&target, NEW), &target).unwrap();
        }
    };
    swap(BUNDLES[0], true);
    swap(BUNDLES[1], false);
    fs::write(util::with_suffix(&fx.bundle(BUNDLES[2]), NEW), patched(BUNDLES[2], "1.1.0")).unwrap();
    fs::create_dir_all(fx.skin_dir()).unwrap();
    fs::write(fx.skin_dir().join("skin.json"), b"{}").unwrap();
    Journal {
        bundle_dir: fx.game.bundle_dir.clone(),
        bundles: BUNDLES.iter().map(|n| n.to_string()).collect(),
        skin: Some(journal::SkinJournal {
            skins_dir: fx.user_dir.join("skins"),
            had_previous: false,
        }),
        committed: false,
    }
    .save(&fx.dirs)
    .unwrap();

    let snapshot = fx.snapshot(&manifest);
    assert!(snapshot.recovered);
    assert_eq!(snapshot.home, HomeState::NotInstalled);
    for name in BUNDLES {
        assert_eq!(fx.read_bundle(name), original(name));
    }
    assert!(!fx.skin_dir().exists());
    assert!(fx.leftovers().is_empty());
    assert!(Journal::load(&fx.dirs).is_none());
    assert!(!fx.snapshot(&manifest).recovered);
}

#[test]
fn a_release_that_needs_a_newer_app_is_refused() {
    let fx = Fixture::new();
    let mut manifest = fx.release("1.1.0");
    manifest.skin.min_app = "9.0.0".into();
    assert_eq!(fx.snapshot(&manifest).home, HomeState::AppUpdateRequired);
    assert!(matches!(fx.install(&manifest), Err(Error::AppTooOld { .. })));
    assert_eq!(fx.read_bundle(BUNDLES[0]), original(BUNDLES[0]));
}

#[test]
fn a_missing_game_file_stops_the_install() {
    let fx = Fixture::new();
    let manifest = fx.release("1.1.0");
    fs::remove_file(fx.bundle(BUNDLES[1])).unwrap();
    let snapshot = fx.snapshot(&manifest);
    assert_eq!(snapshot.home, HomeState::GameUpdated);
    assert!(snapshot.preview.is_none());
    let forced = apply::install(
        &fx.ctx(&Silent),
        &manifest,
        &fx.game,
        &fx.user_dir,
        InstallOptions { force: true },
    );
    assert!(matches!(forced, Err(Error::MissingGameFiles { .. })));
    assert_eq!(fx.read_bundle(BUNDLES[0]), original(BUNDLES[0]));
}

#[test]
fn a_platform_without_bundles_is_reported() {
    let fx = Fixture::new();
    let manifest = fx.release("1.1.0");
    let ctx = Context::new(fx.dirs.clone(), Platform::Mac, APP_VERSION, &Silent);
    // The mac section is absent, so a Mac has nothing to install yet.
    assert!(manifest.platform(Platform::Mac).is_none());
    let result = apply::install(&ctx, &manifest, &fx.game, &fx.user_dir, InstallOptions::default());
    assert!(matches!(result, Err(Error::PlatformNotReleased(_))));
}

#[test]
fn baseline_refuses_an_install_that_is_not_clean() {
    let fx = Fixture::new();
    let manifest = fx.release("1.1.0");
    fx.install(&manifest).unwrap();
    let known = publish::known_patched(&manifest, PLATFORM);
    let result = publish::record_baseline(&fx.game.bundle_dir, PLATFORM, "27.0.1", &["ui-"], &known, |_| {});
    let message = result.unwrap_err().to_string();
    assert!(message.contains("not a clean game file"), "{message}");
}

#[test]
fn publish_refuses_active_testing_rules_and_missing_baselines() {
    let fx = Fixture::new();
    fx.stage("1.1.0", "1.1.0", &BUNDLES);
    let dist = fx.dist("1.1.0");
    let build = |game_build: &str| {
        let builds = vec![game_build.to_string()];
        publish::build_manifest(&BuildInput {
            version: "1.1.0",
            date: "2026-12-05",
            repo: "matt-wadsworth/ctrl-fm",
            min_app: "0.1.0",
            dist: &dist,
            work_dir: None,
            baselines: &fx.root.join("baselines"),
            game_builds: &builds,
            platforms: &[Platform::Win, Platform::Mac],
            previous: None,
            changelog: None,
            history_dists: &[],
        })
        .map(|output| output.manifest)
    };

    let message = build("27.9.9").unwrap_err().to_string();
    assert!(message.contains("No baseline for game build 27.9.9"), "{message}");

    fs::write(dist.join("win/skin/ctrl-27/styles/TESTING.uss"), b".experiment { color: red; }").unwrap();
    let message = build("27.0.0").unwrap_err().to_string();
    assert!(message.contains("TESTING.uss has active rules"), "{message}");

    fs::write(dist.join("win/skin/ctrl-27/styles/TESTING.uss"), b"/* clear */").unwrap();
    let first = build("27.0.0").unwrap();
    let second = build("27.0.0").unwrap();
    assert_eq!(first.skin.folder.sha256, second.skin.folder.sha256, "the skin archive is reproducible");
    assert!(first.skin.folder.url.ends_with("/releases/download/files-1.1.0/ctrl-27-skin-1.1.0.zip"));
}

#[test]
fn signed_manifest_round_trips_through_files() {
    let fx = Fixture::new();
    let manifest = fx.release("1.1.0");
    let (private, public) = manifest::generate_keypair();
    let key = manifest::parse_private_key(&private).unwrap();
    let keys = [manifest::parse_public_key(&public).unwrap()];

    let path = fx.root.join("channels").join("stable.json");
    let bytes = manifest.to_json();
    util::write_atomic(&path, &bytes).unwrap();
    util::write_atomic(&util::with_suffix(&path, ".sig"), manifest::sign(&bytes, &key).as_bytes()).unwrap();

    let source = path.to_string_lossy().into_owned();
    let fetched = manifest::fetch_and_cache(&fx.dirs, &source, &keys).unwrap();
    assert_eq!(fetched, manifest);
    assert_eq!(manifest::load_cached(&fx.dirs, &keys).unwrap(), manifest);

    // Backdate the cache to detect rewrites even on coarse filesystem clocks.
    let cached = fx.dirs.manifest_cache();
    let sig = fx.dirs.manifest_cache_sig();
    for file in [&cached, &sig] {
        fs::File::options().write(true).open(file).unwrap()
            .set_modified(std::time::UNIX_EPOCH).unwrap();
    }
    manifest::fetch_and_cache(&fx.dirs, &source, &keys).unwrap();
    for file in [&cached, &sig] {
        assert_eq!(fs::metadata(file).unwrap().modified().unwrap(), std::time::UNIX_EPOCH);
    }
    fs::write(&sig, b"broken").unwrap();
    assert!(manifest::load_cached(&fx.dirs, &keys).is_err());
    manifest::fetch_and_cache(&fx.dirs, &source, &keys).unwrap();
    assert_eq!(manifest::load_cached(&fx.dirs, &keys).unwrap(), manifest);

    // The app's own key did not sign this, so the app would refuse it.
    assert!(matches!(
        manifest::fetch(&source, &manifest::trusted_keys()),
        Err(Error::Signature(_))
    ));

    // One changed byte on the server is caught before anything is parsed.
    let mut tampered = bytes.clone();
    let index = tampered.iter().position(|b| *b == b'1').unwrap();
    tampered[index] = b'2';
    fs::write(&path, tampered).unwrap();
    assert!(matches!(manifest::fetch(&source, &keys), Err(Error::Signature(_))));
}

#[test]
fn manifest_fetch_falls_back_to_the_next_source() {
    let fx = Fixture::new();
    let manifest = fx.release("1.1.0");
    let (private, public) = manifest::generate_keypair();
    let key = manifest::parse_private_key(&private).unwrap();
    let keys = [manifest::parse_public_key(&public).unwrap()];
    let bytes = manifest.to_json();
    let signature = manifest::sign(&bytes, &key);

    // A host that answers with something else, such as a parked page.
    let wrong = fx.root.join("wrong").join("stable.json");
    util::write_atomic(&wrong, b"<html>not a manifest</html>").unwrap();
    util::write_atomic(&util::with_suffix(&wrong, ".sig"), signature.as_bytes()).unwrap();
    let good = fx.root.join("good").join("stable.json");
    util::write_atomic(&good, &bytes).unwrap();
    util::write_atomic(&util::with_suffix(&good, ".sig"), signature.as_bytes()).unwrap();

    let missing = fx.root.join("missing").join("stable.json").to_string_lossy().into_owned();
    let wrong = wrong.to_string_lossy().into_owned();
    let good = good.to_string_lossy().into_owned();

    let (fetched, _, _) = manifest::fetch_first(&[&missing, &wrong, &good], &keys).unwrap();
    assert_eq!(fetched, manifest);
    assert!(manifest::fetch_first(&[&missing, &wrong], &keys).is_err());
}

#[test]
fn user_folder_picker_forgives_picking_the_skins_folder() {
    let fx = Fixture::new();
    let ctx = fx.ctx(&Silent);
    let picked: &Path = &fx.user_dir.join("skins");
    assert_eq!(status::set_user_dir(&ctx, picked).unwrap(), fx.user_dir);
}

#[test]
fn game_version_is_compared_with_supported_builds() {
    let fx = Fixture::new();
    let manifest = fx.release("1.1.0");

    let snapshot = fx.snapshot(&manifest);
    assert_eq!(snapshot.game_version.as_deref(), Some("27.0.0"));
    assert_eq!(snapshot.game_builds, vec!["27.0.0".to_string()]);
    assert_eq!(snapshot.compatibility, Compatibility::Supported);

    fx.install(&manifest).unwrap();

    // The game updates without touching the patched bundles. The files still
    // match the release, so the state stays up to date, and the version says
    // the release was not made for this build.
    fx.set_game_version("27.1.0.2600000");
    let snapshot = fx.snapshot(&manifest);
    assert_eq!(snapshot.home, HomeState::UpToDate);
    assert_eq!(snapshot.game_version.as_deref(), Some("27.1.0"));
    assert_eq!(snapshot.compatibility, Compatibility::Newer);

    // A build number change alone is still the same supported version.
    fx.set_game_version("27.0.0.2500999");
    assert_eq!(fx.snapshot(&manifest).compatibility, Compatibility::Supported);

    // With no readable version the app says so, and hashes still decide.
    fs::remove_file(fx.game.root.join("fm_Data/globalgamemanagers")).unwrap();
    let snapshot = fx.snapshot(&manifest);
    assert_eq!(snapshot.game_version, None);
    assert_eq!(snapshot.compatibility, Compatibility::Unknown);
    assert_eq!(snapshot.home, HomeState::UpToDate);
}

#[test]
fn an_older_game_cannot_be_installed_on() {
    let mut fx = Fixture::new();
    let manifest = fx.release("1.1.0");
    fx.set_game_version("26.9.9.2400000");
    fx.game = discover::validate_game_dir(&fx.game.root, PLATFORM).unwrap();

    let snapshot = fx.snapshot(&manifest);
    assert_eq!(snapshot.compatibility, Compatibility::Older);
    assert_eq!(snapshot.home, HomeState::GameTooOld);

    // Refused with and without Install anyway, and nothing is touched.
    for force in [false, true] {
        let result = apply::install(&fx.ctx(&Silent), &manifest, &fx.game, &fx.user_dir, InstallOptions { force });
        assert!(matches!(result, Err(Error::GameTooOld { .. })), "{result:?}");
    }
    for name in BUNDLES {
        assert_eq!(fx.read_bundle(name), original(name));
    }
    assert!(!fx.skin_dir().exists());

    // Once the game is updated the same release installs.
    fx.set_game_version("27.0.0.2500001");
    fx.game = discover::validate_game_dir(&fx.game.root, PLATFORM).unwrap();
    assert_eq!(fx.snapshot(&manifest).home, HomeState::NotInstalled);
    fx.install(&manifest).unwrap();
}

#[test]
fn steam_app_id_comes_from_steams_own_manifest() {
    let temp = tempfile::tempdir().unwrap();
    let steamapps = temp.path().join("steamapps");
    let root = steamapps.join("common").join("Football Manager 27");
    fs::create_dir_all(PLATFORM.bundle_dir(&root)).unwrap();
    assert_eq!(discover::validate_game_dir(&root, PLATFORM).unwrap().steam_app_id, None);

    fs::write(
        steamapps.join("appmanifest_4530370.acf"),
        "\"AppState\"
{
	\"appid\"		\"4530370\"
	\"installdir\"		\"Football Manager 27\"
}
",
    )
    .unwrap();
    let game = discover::validate_game_dir(&root, PLATFORM).unwrap();
    assert_eq!(game.steam_app_id.as_deref(), Some("4530370"));

    // A copy of the game outside Steam is never sent to Steam.
    let copy = temp.path().join("copy").join("Football Manager 27");
    fs::create_dir_all(PLATFORM.bundle_dir(&copy)).unwrap();
    assert_eq!(discover::validate_game_dir(&copy, PLATFORM).unwrap().steam_app_id, None);
}
