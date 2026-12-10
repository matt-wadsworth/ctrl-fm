use std::collections::BTreeMap;
use std::fs;
use std::io::Write;
use std::path::{Path, PathBuf};
use std::process::ExitCode;
use std::sync::Mutex;

use clap::{Args, Parser, Subcommand};
use ctrl_core::apply::{self, InstallOptions};
use ctrl_core::discover::GameInstall;
use ctrl_core::manifest::{self, Manifest};
use ctrl_core::paths::AppDirs;
use ctrl_core::publish::{self, BuildInput};
use ctrl_core::report::{Context, Progress, Reporter};
use ctrl_core::state::State;
use ctrl_core::status::{self, ManifestSource};
use ctrl_core::{gamever, restore, trophies, util, Error, Platform, Result};

#[derive(Parser)]
#[command(name = "ctrl-cli", version, about = "Install, update and remove CTRL 27 from the command line")]
struct Cli {
    #[command(subcommand)]
    command: Command,
}

#[derive(Args)]
struct Target {
    /// Manifest URL or local path. Defaults to the stable channel.
    #[arg(long, global = true)]
    manifest: Option<String>,
    /// Trust this public key file instead of the built-in key. For testing.
    #[arg(long, global = true)]
    pubkey: Option<PathBuf>,
    /// Football Manager 27 folder. Detected when omitted.
    #[arg(long, global = true)]
    game_dir: Option<PathBuf>,
    /// Football Manager 27 user data folder. Detected when omitted.
    #[arg(long, global = true)]
    user_dir: Option<PathBuf>,
    /// Folder for state, backups and logs. Defaults to the app's own folder.
    #[arg(long, global = true)]
    home: Option<PathBuf>,
    /// Act as this platform (win or mac). Defaults to the current one.
    #[arg(long, global = true)]
    platform: Option<String>,
}

#[derive(Subcommand)]
enum Command {
    /// Show what is installed and what an install would do. Changes nothing.
    Status {
        #[command(flatten)]
        target: Target,
        /// Print the full snapshot as JSON.
        #[arg(long)]
        json: bool,
    },
    /// Install, update or repair CTRL 27.
    Install {
        #[command(flatten)]
        target: Target,
        /// Replace game files that match no known build. Read the warning first.
        #[arg(long)]
        force: bool,
    },
    /// Put the original bundles back. The skin folder is kept.
    Restore {
        #[command(flatten)]
        target: Target,
    },
    /// Restore the bundles and remove the skin files the app placed.
    Uninstall {
        #[command(flatten)]
        target: Target,
    },
    /// Show the trophy folders, or install, set up or undo a trophy pack.
    Trophies {
        #[command(flatten)]
        target: Target,
        #[command(subcommand)]
        action: Option<TrophyAction>,
    },
    /// Create a manifest signing key pair.
    Keygen {
        /// Folder to write manifest.key and manifest.pub into.
        #[arg(long)]
        out: PathBuf,
    },
    /// Sign a manifest. Writes <manifest>.sig beside it.
    Sign {
        manifest: PathBuf,
        /// Private key file. Falls back to the CTRL_MANIFEST_KEY variable.
        #[arg(long)]
        key: Option<PathBuf>,
    },
    /// Check a manifest against its signature.
    Verify {
        manifest: String,
        #[arg(long)]
        pubkey: Option<PathBuf>,
    },
    /// Print the version of a game install, such as 27.1.1. Reads only.
    GameVersion {
        /// The game folder (Windows) or the game app (macOS).
        #[arg(long)]
        game_dir: PathBuf,
        #[arg(long)]
        platform: Option<String>,
        /// Print the version with its build number, as the game files hold it.
        #[arg(long)]
        full: bool,
    },
    /// Hash the clean bundles of a verified game install.
    Baseline {
        /// The game's bundle folder (StandaloneWindows64 or StandaloneOSX).
        #[arg(long)]
        bundle_dir: PathBuf,
        #[arg(long)]
        game_build: String,
        #[arg(long)]
        platform: String,
        /// Only hash bundles whose names start with one of these. Repeat to
        /// pass several.
        #[arg(long, default_values_t = ["ui-".to_string(), "settings_".to_string()])]
        prefix: Vec<String>,
        /// A manifest whose patched hashes mark an install as not clean.
        #[arg(long)]
        known: Option<PathBuf>,
        #[arg(long)]
        out: PathBuf,
    },
    /// Build the channel manifest from a staged release.
    BuildManifest {
        #[arg(long)]
        version: String,
        /// Release date as YYYY-MM-DD. Defaults to today.
        #[arg(long)]
        date: Option<String>,
        #[arg(long, default_value = "matt-wadsworth/ctrl-fm")]
        repo: String,
        #[arg(long, default_value = "0.1.0")]
        min_app: String,
        /// Staged release folder: dist/<version> in the skin source repo.
        #[arg(long)]
        dist: PathBuf,
        /// Where to write the skin archive. Defaults to the staged release folder.
        #[arg(long)]
        work_dir: Option<PathBuf>,
        #[arg(long)]
        baselines: PathBuf,
        /// Game build this release supports. Repeat for several.
        #[arg(long = "game-build", required = true)]
        game_builds: Vec<String>,
        /// Platform to publish (win or mac). Repeat for several. Defaults to both.
        #[arg(long = "platform")]
        platforms: Vec<String>,
        /// The manifest currently published, if there is one.
        #[arg(long)]
        previous: Option<PathBuf>,
        #[arg(long)]
        changelog: Option<PathBuf>,
        /// Older staged release to list in history, as VERSION=FOLDER.
        #[arg(long = "history")]
        history: Vec<String>,
        #[arg(long)]
        out: PathBuf,
        /// Where to write the list of files to upload.
        #[arg(long)]
        uploads: Option<PathBuf>,
    },
}

#[derive(Subcommand)]
enum TrophyAction {
    /// Copy a pack (a ZIP file or a folder) into graphics/trophy and set it up.
    Install { source: PathBuf },
    /// Set up a folder that is already inside the graphics folder.
    Setup { folder: PathBuf },
    /// Put a folder back as it was before it was set up.
    Undo { folder: PathBuf },
}

struct Console {
    last: Mutex<i32>,
}

impl Reporter for Console {
    fn progress(&self, progress: &Progress) {
        let mut last = self.last.lock().unwrap();
        let percent = progress.percent as i32;
        if percent != *last {
            *last = percent;
            eprint!("\r{:>3}%  {:<32} {:<60}", percent, progress.label, progress.detail);
            let _ = std::io::stderr().flush();
            if percent >= 100 {
                eprintln!();
            }
        }
    }
}

fn main() -> ExitCode {
    match run(Cli::parse().command) {
        Ok(()) => ExitCode::SUCCESS,
        Err(error) => {
            eprintln!("\nError: {error}");
            for name in error.names() {
                eprintln!("  {name}");
            }
            ExitCode::FAILURE
        }
    }
}

struct Session {
    dirs: AppDirs,
    platform: Platform,
    keys: Vec<manifest::VerifyingKey>,
    manifest_source: String,
}

fn session(target: &Target) -> Result<Session> {
    let dirs = match &target.home {
        Some(home) => AppDirs::at(home.clone()),
        None => AppDirs::default_location()?,
    };
    let platform = match &target.platform {
        Some(value) => Platform::parse(value).ok_or_else(|| Error::other(format!("Unknown platform '{value}'.")))?,
        None => Platform::current().ok_or_else(|| Error::other("This platform is not supported."))?,
    };
    let keys = match &target.pubkey {
        Some(path) => vec![manifest::parse_public_key(&read_text(path)?)?],
        None => manifest::trusted_keys(),
    };
    Ok(Session {
        dirs,
        platform,
        keys,
        manifest_source: target.manifest.clone().unwrap_or_else(ctrl_core::manifest_url),
    })
}

fn read_text(path: &Path) -> Result<String> {
    fs::read_to_string(path).map_err(|e| Error::other(format!("Could not read {}: {e}", path.display())))
}

fn folders(ctx: &Context<'_>, target: &Target) -> Result<(GameInstall, PathBuf)> {
    if let Some(dir) = &target.game_dir {
        status::set_game_dir(ctx, dir)?;
    }
    if let Some(dir) = &target.user_dir {
        status::set_user_dir(ctx, dir)?;
    }
    let mut state = State::load(&ctx.dirs);
    let (game, _, _) = status::resolve_folders(ctx, &mut state);
    Ok((game.ok_or(Error::NoGame)?, state.user_dir.ok_or(Error::NoUserDir)?))
}

fn run(command: Command) -> Result<()> {
    let console = Console { last: Mutex::new(-1) };
    match command {
        Command::Status { target, json } => {
            let session = session(&target)?;
            let ctx = Context::new(session.dirs.clone(), session.platform, env!("CARGO_PKG_VERSION"), &console);
            if let Some(dir) = &target.game_dir {
                status::set_game_dir(&ctx, dir)?;
            }
            if let Some(dir) = &target.user_dir {
                status::set_user_dir(&ctx, dir)?;
            }
            let fetched = manifest::fetch_and_cache(&session.dirs, &session.manifest_source, &session.keys);
            let (manifest, error) = match fetched {
                Ok(manifest) => (Some(manifest), None),
                Err(error) => (None, Some(error.to_string())),
            };
            let snapshot = status::snapshot(
                &ctx,
                ManifestSource {
                    manifest: manifest.as_ref(),
                    error,
                    stale: false,
                },
            )?;
            eprintln!();
            if json {
                println!("{}", serde_json::to_string_pretty(&snapshot).expect("snapshot serialises"));
                return Ok(());
            }
            println!("State:      {:?}", snapshot.home);
            println!("Installed:  {}", snapshot.installed_version.as_deref().unwrap_or("not installed"));
            println!("Latest:     {}", snapshot.latest_version.as_deref().unwrap_or("unknown"));
            match &snapshot.game {
                Some(game) => println!("Game:       {} ({:?})", game.root.display(), game.store),
                None => println!("Game:       not found ({} candidate(s))", snapshot.game_candidates.len()),
            }
            println!(
                "Game build: {} ({:?}; this release supports {})",
                snapshot.game_version.as_deref().unwrap_or("unknown"),
                snapshot.compatibility,
                if snapshot.game_builds.is_empty() { "no builds listed".to_string() } else { snapshot.game_builds.join(", ") }
            );
            match &snapshot.user_dir {
                Some(dir) => println!("User data:  {}", dir.display()),
                None => println!("User data:  not found"),
            }
            if let Some(error) = &snapshot.manifest_error {
                println!("Manifest:   {error}");
            }
            if let Some(skin) = snapshot.skin {
                println!("Skin:       {skin:?}");
            }
            println!("Download:   {:.1} MB", snapshot.download_bytes as f64 / 1_048_576.0);
            for bundle in &snapshot.bundles {
                println!("  {:<70} {:?}", bundle.name, bundle.status);
            }
            Ok(())
        }
        Command::Install { target, force } => {
            let session = session(&target)?;
            let ctx = Context::new(session.dirs.clone(), session.platform, env!("CARGO_PKG_VERSION"), &console);
            let (game, user_dir) = folders(&ctx, &target)?;
            let manifest = manifest::fetch_and_cache(&session.dirs, &session.manifest_source, &session.keys)?;
            let report = apply::install(&ctx, &manifest, &game, &user_dir, InstallOptions { force })?;
            println!(
                "\nCTRL 27 {} is installed. {} bundle(s) replaced, {} already current.",
                report.version,
                report.replaced.len(),
                report.skipped.len()
            );
            if report.skin_dev_copy {
                println!("The skin folder is a git working copy, so it was left alone.");
            }
            Ok(())
        }
        Command::Restore { target } => {
            let session = session(&target)?;
            let ctx = Context::new(session.dirs.clone(), session.platform, env!("CARGO_PKG_VERSION"), &console);
            let (game, _) = folders(&ctx, &target)?;
            let manifest = any_manifest(&session);
            print_restore(&restore::restore(&ctx, &game, manifest.as_ref())?);
            Ok(())
        }
        Command::Uninstall { target } => {
            let session = session(&target)?;
            let ctx = Context::new(session.dirs.clone(), session.platform, env!("CARGO_PKG_VERSION"), &console);
            let (game, user_dir) = folders(&ctx, &target)?;
            let manifest = any_manifest(&session);
            let report = restore::uninstall(&ctx, &game, Some(&user_dir), manifest.as_ref())?;
            print_restore(&report);
            println!("Skin files removed: {}", report.skin_files_removed);
            Ok(())
        }
        Command::Trophies { target, action } => {
            let session = session(&target)?;
            let ctx = Context::new(session.dirs.clone(), session.platform, env!("CARGO_PKG_VERSION"), &console);
            if let Some(dir) = &target.user_dir {
                status::set_user_dir(&ctx, dir)?;
            }
            status::resolve_folders(&ctx, &mut State::load(&ctx.dirs));
            let print = |report: trophies::TrophyReport| {
                println!(
                    "\n{} trophies are set up in {}. {} copied, {} renamed, {} not matched to a competition.",
                    report.trophies,
                    report.path.display(),
                    report.copied,
                    report.renamed,
                    report.unmatched
                );
            };
            match action {
                None => {
                    let found = trophies::status(&ctx);
                    if found.folders.is_empty() {
                        println!("The user data folder was not found. Pass --user-dir.");
                    }
                    for folder in found.folders {
                        println!(
                            "{:?}: {} ({} trophies, {} to rename, {} not matched)",
                            folder.state,
                            folder.path.display(),
                            folder.trophies,
                            folder.pending,
                            folder.unmatched
                        );
                        if folder.bad_name {
                            println!("  The game does not show trophies from a folder named trophies. Rename it to trophy.");
                        }
                    }
                }
                Some(TrophyAction::Install { source }) => print(trophies::install(&ctx, &source)?),
                Some(TrophyAction::Setup { folder }) => print(trophies::setup(&ctx, &folder)?),
                Some(TrophyAction::Undo { folder }) => {
                    let report = trophies::undo(&ctx, &folder)?;
                    println!(
                        "{} images renamed back and {} config files restored in {}.",
                        report.renamed,
                        report.configs,
                        report.path.display()
                    );
                }
            }
            Ok(())
        }
        Command::Keygen { out } => {
            let private_path = out.join("manifest.key");
            if private_path.exists() {
                return Err(Error::other(format!(
                    "{} already exists. Move it away first if you really want a new key.",
                    private_path.display()
                )));
            }
            let (private, public) = manifest::generate_keypair();
            util::write_atomic(&private_path, private.as_bytes())?;
            util::write_atomic(&out.join("manifest.pub"), public.as_bytes())?;
            println!("Private key: {}", private_path.display());
            println!("Public key:  {public}");
            println!("Keep the private key out of every repo. Copy manifest.pub to app/core/keys/manifest.pub.");
            Ok(())
        }
        Command::Sign { manifest: path, key } => {
            let key_text = match key {
                Some(path) => read_text(&path)?,
                None => std::env::var("CTRL_MANIFEST_KEY")
                    .map_err(|_| Error::other("Pass --key or set CTRL_MANIFEST_KEY to the private key."))?,
            };
            let key = manifest::parse_private_key(&key_text)?;
            let bytes = fs::read(&path).map_err(|e| Error::other(format!("Could not read {}: {e}", path.display())))?;
            let parsed: Manifest = serde_json::from_slice(&bytes).map_err(|e| Error::Manifest(e.to_string()))?;
            parsed.validate()?;
            let signature = manifest::sign(&bytes, &key);
            let sig_path = util::with_suffix(&path, ".sig");
            util::write_atomic(&sig_path, signature.as_bytes())?;
            println!("Signed {} ({})", path.display(), sig_path.display());
            Ok(())
        }
        Command::Verify { manifest: source, pubkey } => {
            let keys = match pubkey {
                Some(path) => vec![manifest::parse_public_key(&read_text(&path)?)?],
                None => manifest::trusted_keys(),
            };
            let (manifest, _, _) = manifest::fetch(&source, &keys)?;
            println!("Signature is good. CTRL 27 {} ({}).", manifest.skin.version, manifest.skin.date);
            for (key, release) in &manifest.platforms {
                println!("  {key}: {} bundle(s), game builds {:?}", release.bundles.len(), release.game_builds);
            }
            Ok(())
        }
        Command::GameVersion { game_dir, platform, full } => {
            let platform = match platform {
                Some(value) => {
                    Platform::parse(&value).ok_or_else(|| Error::other(format!("Unknown platform '{value}'.")))?
                }
                None => Platform::current().ok_or_else(|| Error::other("Pass --platform win or mac."))?,
            };
            let game = ctrl_core::discover::validate_game_dir(&game_dir, platform)
                .ok_or_else(|| Error::other(format!("{} is not a Football Manager 27 folder.", game_dir.display())))?;
            let version = if full { gamever::read_full(&game.bundle_dir) } else { game.version };
            let version = version.ok_or_else(|| {
                Error::other("The game version could not be read from the game files. Pass the build by hand instead.")
            })?;
            println!("{version}");
            Ok(())
        }
        Command::Baseline {
            bundle_dir,
            game_build,
            platform,
            prefix,
            known,
            out,
        } => {
            let platform =
                Platform::parse(&platform).ok_or_else(|| Error::other(format!("Unknown platform '{platform}'.")))?;
            let known_patched = match known {
                Some(path) => {
                    let manifest: Manifest =
                        serde_json::from_str(&read_text(&path)?).map_err(|e| Error::Manifest(e.to_string()))?;
                    publish::known_patched(&manifest, platform)
                }
                None => BTreeMap::new(),
            };
            let prefixes: Vec<&str> = prefix.iter().map(String::as_str).collect();
            let baseline = publish::record_baseline(&bundle_dir, platform, &game_build, &prefixes, &known_patched, |name| {
                eprintln!("  hashing {name}")
            })?;
            let mut bytes = serde_json::to_vec_pretty(&baseline).expect("baseline serialises");
            bytes.push(b'\n');
            util::write_atomic(&out, &bytes)?;
            println!("Recorded {} bundle(s) to {}", baseline.bundles.len(), out.display());
            Ok(())
        }
        Command::BuildManifest {
            version,
            date,
            repo,
            min_app,
            dist,
            work_dir,
            baselines,
            game_builds,
            platforms,
            previous,
            changelog,
            history,
            out,
            uploads,
        } => {
            let previous = match previous.filter(|path| path.is_file()) {
                Some(path) => Some(
                    serde_json::from_str::<Manifest>(&read_text(&path)?).map_err(|e| Error::Manifest(e.to_string()))?,
                ),
                None => None,
            };
            let history_dists = history
                .iter()
                .map(|item| {
                    item.split_once('=')
                        .map(|(version, dir)| (version.to_string(), PathBuf::from(dir)))
                        .ok_or_else(|| Error::other(format!("--history expects VERSION=FOLDER, got '{item}'.")))
                })
                .collect::<Result<Vec<_>>>()?;
            let platforms = if platforms.is_empty() {
                vec![Platform::Win, Platform::Mac]
            } else {
                platforms
                    .iter()
                    .map(|value| Platform::parse(value).ok_or_else(|| Error::other(format!("Unknown platform '{value}'."))))
                    .collect::<Result<Vec<_>>>()?
            };
            let date = date.unwrap_or_else(util::today_utc);
            let output = publish::build_manifest(&BuildInput {
                version: &version,
                date: &date,
                repo: &repo,
                min_app: &min_app,
                dist: &dist,
                work_dir: work_dir.as_deref(),
                baselines: &baselines,
                game_builds: &game_builds,
                platforms: &platforms,
                previous: previous.as_ref(),
                changelog: changelog.as_deref(),
                history_dists: &history_dists,
            })?;
            util::write_atomic(&out, &output.manifest.to_json())?;
            if let Some(path) = uploads {
                let mut bytes = serde_json::to_vec_pretty(&output.uploads).expect("uploads serialise");
                bytes.push(b'\n');
                util::write_atomic(&path, &bytes)?;
            }
            println!("Wrote {}", out.display());
            let upload_bytes: u64 = output.uploads.iter().map(|u| u.size).sum();
            println!(
                "{} file(s) to upload ({:.1} MB), {} unchanged and reused.",
                output.uploads.len(),
                upload_bytes as f64 / 1_048_576.0,
                output.reused.len()
            );
            Ok(())
        }
    }
}

/// A fresh manifest if one can be fetched, else the saved copy. Restore and
/// uninstall work without one, from the state file alone.
fn any_manifest(session: &Session) -> Option<Manifest> {
    manifest::fetch_and_cache(&session.dirs, &session.manifest_source, &session.keys)
        .or_else(|_| manifest::load_cached(&session.dirs, &session.keys))
        .ok()
}

fn print_restore(report: &restore::RestoreReport) {
    println!("\nRestored: {}", report.restored.len());
    println!("Left alone (not CTRL 27 files): {}", report.left_alone.len());
    if !report.missing_backup.is_empty() {
        println!("No backup for {} file(s):", report.missing_backup.len());
        for name in &report.missing_backup {
            println!("  {name}");
        }
        println!("In Steam, use Verify integrity of game files to restore them.");
    }
}
