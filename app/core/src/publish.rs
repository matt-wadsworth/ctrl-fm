//! Release-time tooling: recording baselines of clean game files and
//! building the manifest from a staged release. Used by the scripts in
//! `scripts/`, never by the app.

use std::collections::BTreeMap;
use std::fs::{self, File};
use std::io::{self, Write};
use std::path::{Path, PathBuf};

use serde::{Deserialize, Serialize};

use crate::error::{Error, IoContext, Result};
use crate::manifest::{
    self, Asset, Bundle, ChangelogEntry, ChangelogSection, HistoryEntry, Manifest, PlatformRelease, SkinRelease,
};
use crate::{util, Platform, SKIN_FOLDER};

/// Hashes of the clean bundles of one game build on one platform.
#[derive(Clone, Debug, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Baseline {
    pub schema: u32,
    pub game_build: String,
    pub platform: Platform,
    pub recorded: String,
    pub bundles: BTreeMap<String, BaselineFile>,
}

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct BaselineFile {
    pub sha256: String,
    pub size: u64,
}

/// Hashes every bundle in `bundle_dir` whose name starts with one of `prefixes`.
///
/// `known_patched` holds hashes of CTRL's own files. Finding one means the
/// install is not clean, and the baseline is refused: a baseline taken from
/// patched files would make the app treat them as originals.
pub fn record_baseline(
    bundle_dir: &Path,
    platform: Platform,
    game_build: &str,
    prefixes: &[&str],
    known_patched: &BTreeMap<String, String>,
    mut on_file: impl FnMut(&str),
) -> Result<Baseline> {
    let mut bundles = BTreeMap::new();
    let entries = fs::read_dir(bundle_dir).ctx(|| format!("Could not read {}", bundle_dir.display()))?;
    let mut paths: Vec<PathBuf> = entries.flatten().map(|e| e.path()).collect();
    paths.sort();
    for path in paths {
        let name = util::file_name(&path);
        if !path.is_file() || !manifest::is_bundle_name(&name) || !prefixes.iter().any(|p| name.starts_with(p)) {
            continue;
        }
        on_file(&name);
        let sha256 = util::sha256_file(&path, |_| {})?;
        if let Some(version) = known_patched.get(&sha256) {
            return Err(Error::other(format!(
                "{name} is a CTRL 27 {version} file, not a clean game file. In Steam, use Verify integrity of game files, then record the baseline again."
            )));
        }
        let size = fs::metadata(&path).ctx(|| format!("Could not read {}", path.display()))?.len();
        bundles.insert(name, BaselineFile { sha256, size });
    }
    if bundles.is_empty() {
        return Err(Error::other(format!(
            "No bundles starting with {} were found in {}.",
            prefixes.iter().map(|p| format!("'{p}'")).collect::<Vec<_>>().join(" or "),
            bundle_dir.display()
        )));
    }
    Ok(Baseline {
        schema: 1,
        game_build: game_build.to_string(),
        platform,
        recorded: util::today_utc(),
        bundles,
    })
}

/// Every patched hash a manifest knows about, mapped to its version. Used to
/// spot a baseline taken from an install that is not clean.
pub fn known_patched(manifest: &Manifest, platform: Platform) -> BTreeMap<String, String> {
    let mut known = BTreeMap::new();
    if let Some(release) = manifest.platforms.get(platform.key()) {
        for bundle in &release.bundles {
            known.insert(bundle.patched.clone(), manifest.skin.version.clone());
        }
    }
    for entry in &manifest.history {
        if let Some(files) = entry.patched.get(platform.key()) {
            for hash in files.values() {
                known.insert(hash.clone(), entry.version.clone());
            }
        }
    }
    known
}

pub struct BuildInput<'a> {
    pub version: &'a str,
    pub date: &'a str,
    /// `owner/name` of the public releases repo.
    pub repo: &'a str,
    pub min_app: &'a str,
    /// The staged release: `dist/<version>` in the skin source repo.
    pub dist: &'a Path,
    /// Where the skin archive is written. Defaults to the staged release folder.
    pub work_dir: Option<&'a Path>,
    /// Folder holding `<game build>/<platform>.json` baselines.
    pub baselines: &'a Path,
    /// Game builds this release supports. Their baselines must exist.
    pub game_builds: &'a [String],
    /// Platforms to publish. A platform left out is absent from the manifest,
    /// so the app tells its users this release does not support them yet.
    pub platforms: &'a [Platform],
    pub previous: Option<&'a Manifest>,
    pub changelog: Option<&'a Path>,
    /// Older staged releases to seed `history` from, as (version, dist folder).
    pub history_dists: &'a [(String, PathBuf)],
}

#[derive(Clone, Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Upload {
    /// Tag of the GitHub release the asset belongs on. The manual ZIPs go on
    /// `v<version>`. The files the app downloads go on `files-<version>`, so
    /// the release people browse lists only the ZIPs.
    pub tag: String,
    /// Asset name on the GitHub release.
    pub name: String,
    pub path: PathBuf,
    pub size: u64,
}

pub struct BuildOutput {
    pub manifest: Manifest,
    /// Files to upload to the `v<version>` release. Unchanged bundles are
    /// not listed: the manifest keeps pointing at the older release.
    pub uploads: Vec<Upload>,
    pub reused: Vec<String>,
}

fn staged_bundles(dist: &Path, platform: Platform) -> Result<Vec<PathBuf>> {
    let dir = dist.join(platform.key()).join("bundles");
    let Ok(entries) = fs::read_dir(&dir) else {
        return Ok(Vec::new());
    };
    let mut paths: Vec<PathBuf> = entries
        .flatten()
        .map(|e| e.path())
        .filter(|p| p.is_file() && manifest::is_bundle_name(&util::file_name(p)))
        .collect();
    paths.sort();
    Ok(paths)
}

fn load_baseline(dir: &Path, game_build: &str, platform: Platform) -> Result<Baseline> {
    let path = dir.join(game_build).join(format!("{}.json", platform.key()));
    let bytes = fs::read(&path).map_err(|_| {
        Error::other(format!(
            "No baseline for game build {game_build} on {} ({}). Record one from a clean install with Record-Baseline.ps1.",
            platform.label(),
            path.display()
        ))
    })?;
    serde_json::from_slice(&bytes).map_err(|e| Error::other(format!("{} is not a valid baseline: {e}", path.display())))
}

pub fn build_manifest(input: &BuildInput<'_>) -> Result<BuildOutput> {
    if semver::Version::parse(input.version).is_err() {
        return Err(Error::other(format!("'{}' is not a version.", input.version)));
    }
    let main_tag = format!("v{}", input.version);
    let files_tag = format!("files-{}", input.version);
    let files_url = |asset: &str| format!("https://github.com/{}/releases/download/{files_tag}/{asset}", input.repo);
    let mut uploads: Vec<Upload> = Vec::new();
    let mut reused: Vec<String> = Vec::new();
    let mut platforms: BTreeMap<String, PlatformRelease> = BTreeMap::new();

    for platform in [Platform::Win, Platform::Mac] {
        if !input.platforms.contains(&platform) {
            continue;
        }
        let staged = staged_bundles(input.dist, platform)?;
        if staged.is_empty() {
            continue;
        }
        let baselines: Vec<Baseline> = input
            .game_builds
            .iter()
            .map(|build| load_baseline(input.baselines, build, platform))
            .collect::<Result<_>>()?;
        let previous = input.previous.and_then(|m| m.platforms.get(platform.key()));

        let mut bundles = Vec::new();
        for path in staged {
            let name = util::file_name(&path);
            let patched = util::sha256_file(&path, |_| {})?;
            let size = fs::metadata(&path).ctx(|| format!("Could not read {}", path.display()))?.len();

            let mut original: Vec<String> = Vec::new();
            for baseline in &baselines {
                if let Some(file) = baseline.bundles.get(&name) {
                    if file.sha256 == patched {
                        return Err(Error::other(format!(
                            "The baseline for game build {} lists {name} with the patched hash. It was recorded from an install that was not clean. Record it again.",
                            baseline.game_build
                        )));
                    }
                    if !original.contains(&file.sha256) {
                        original.push(file.sha256.clone());
                    }
                }
            }
            if original.is_empty() {
                return Err(Error::other(format!(
                    "No baseline lists {name} for {}. Record a baseline that covers it.",
                    platform.label()
                )));
            }

            let unchanged = previous
                .and_then(|p| p.bundles.iter().find(|b| b.name == name))
                .filter(|b| b.patched == patched);
            let url = match unchanged {
                Some(bundle) => {
                    reused.push(format!("{}/{name}", platform.key()));
                    bundle.url.clone()
                }
                None => {
                    let asset = format!("{}-{name}", platform.key());
                    uploads.push(Upload {
                        tag: files_tag.clone(),
                        name: asset.clone(),
                        path: path.clone(),
                        size,
                    });
                    files_url(&asset)
                }
            };
            bundles.push(Bundle {
                name,
                original,
                patched,
                size,
                url,
            });
        }
        platforms.insert(
            platform.key().to_string(),
            PlatformRelease {
                game_builds: input.game_builds.to_vec(),
                bundles,
            },
        );
    }
    if platforms.is_empty() {
        return Err(Error::other(format!(
            "No staged bundles were found under {}. Add them to win/bundles and mac/bundles first.",
            input.dist.display()
        )));
    }

    // The skin folder is the same on both platforms. It is zipped once.
    let skin_source = [Platform::Win, Platform::Mac]
        .iter()
        .map(|p| input.dist.join(p.key()).join("skin").join(SKIN_FOLDER))
        .find(|dir| dir.join("skin.json").is_file())
        .ok_or_else(|| Error::other("No staged skin folder was found. Run Prepare-Release.ps1 first."))?;
    let testing = skin_source.join("styles").join("TESTING.uss");
    if testing.is_file() && has_active_rules(&fs::read_to_string(&testing).unwrap_or_default()) {
        return Err(Error::other(
            "styles/TESTING.uss has active rules. Move or remove them, run Prepare-Release.ps1 -Refresh, then publish again.",
        ));
    }
    let skin_asset = format!("ctrl-27-skin-{}.zip", input.version);
    let skin_zip = input.work_dir.unwrap_or(input.dist).join(&skin_asset);
    write_skin_zip(&skin_source, &skin_zip)?;
    let skin_sha = util::sha256_file(&skin_zip, |_| {})?;
    let skin_size = fs::metadata(&skin_zip).ctx(|| format!("Could not read {}", skin_zip.display()))?.len();
    let skin_url = match input.previous.filter(|m| m.skin.folder.sha256 == skin_sha) {
        Some(previous) => {
            reused.push("skin folder".into());
            previous.skin.folder.url.clone()
        }
        None => {
            uploads.push(Upload {
                tag: files_tag.clone(),
                name: skin_asset.clone(),
                path: skin_zip.clone(),
                size: skin_size,
            });
            files_url(&skin_asset)
        }
    };

    // The full ZIPs stay available for manual installs.
    for suffix in ["WIN", "MAC"] {
        let name = format!("CTRL27-{}-{suffix}.zip", input.version);
        let path = input.dist.join(&name);
        if let Ok(meta) = fs::metadata(&path) {
            uploads.push(Upload {
                tag: main_tag.clone(),
                name,
                path,
                size: meta.len(),
            });
        }
    }

    let mut history: Vec<HistoryEntry> = Vec::new();
    let mut add_history = |entry: HistoryEntry| {
        if entry.version != input.version && !entry.patched.is_empty() && !history.iter().any(|h| h.version == entry.version)
        {
            history.push(entry);
        }
    };
    if let Some(previous) = input.previous {
        let mut patched = BTreeMap::new();
        for (key, release) in &previous.platforms {
            let files: BTreeMap<String, String> =
                release.bundles.iter().map(|b| (b.name.clone(), b.patched.clone())).collect();
            if !files.is_empty() {
                patched.insert(key.clone(), files);
            }
        }
        add_history(HistoryEntry {
            version: previous.skin.version.clone(),
            patched,
        });
        for entry in &previous.history {
            add_history(entry.clone());
        }
    }
    for (version, dist) in input.history_dists {
        let mut patched = BTreeMap::new();
        for platform in [Platform::Win, Platform::Mac] {
            let mut files = BTreeMap::new();
            for path in staged_bundles(dist, platform)? {
                files.insert(util::file_name(&path), util::sha256_file(&path, |_| {})?);
            }
            if !files.is_empty() {
                patched.insert(platform.key().to_string(), files);
            }
        }
        add_history(HistoryEntry {
            version: version.clone(),
            patched,
        });
    }
    // A hash shared with the current release is not history: it is current.
    for entry in &mut history {
        for (key, files) in entry.patched.iter_mut() {
            if let Some(release) = platforms.get(key) {
                files.retain(|name, hash| !release.bundles.iter().any(|b| &b.name == name && &b.patched == hash));
            }
        }
    }
    history.sort_by_key(|entry| std::cmp::Reverse(version_key(&entry.version)));

    let changelog = match input.changelog {
        Some(path) => parse_changelog(&fs::read_to_string(path).ctx(|| format!("Could not read {}", path.display()))?),
        None => Vec::new(),
    };

    let manifest = Manifest {
        schema: manifest::SCHEMA,
        channel: "stable".into(),
        skin: SkinRelease {
            version: input.version.to_string(),
            date: input.date.to_string(),
            notes: format!("https://github.com/{}/releases/tag/v{}", input.repo, input.version),
            min_app: input.min_app.to_string(),
            folder: Asset {
                url: skin_url,
                sha256: skin_sha,
                size: skin_size,
            },
        },
        platforms,
        history,
        changelog,
    };
    manifest.validate()?;
    Ok(BuildOutput {
        manifest,
        uploads,
        reused,
    })
}

fn version_key(version: &str) -> semver::Version {
    semver::Version::parse(version).unwrap_or_else(|_| semver::Version::new(0, 0, 0))
}

/// True when a USS sheet has anything left once comments are removed.
pub fn has_active_rules(uss: &str) -> bool {
    let mut rest = uss;
    let mut active = String::new();
    while let Some(start) = rest.find("/*") {
        active.push_str(&rest[..start]);
        match rest[start + 2..].find("*/") {
            Some(end) => rest = &rest[start + 2 + end + 2..],
            None => {
                rest = "";
                break;
            }
        }
    }
    active.push_str(rest);
    !active.trim().is_empty()
}

/// Writes the skin folder as a ZIP with a `ctrl-27/` root. Entries are sorted
/// and carry a fixed timestamp, so the same files always give the same hash.
pub fn write_skin_zip(skin_dir: &Path, zip_path: &Path) -> Result<()> {
    let mut files: Vec<(String, PathBuf)> = Vec::new();
    collect_files(skin_dir, skin_dir, &mut files)?;
    files.sort();
    if let Some((name, _)) = files.iter().find(|(name, _)| name.to_ascii_lowercase().ends_with(".psd")) {
        return Err(Error::other(format!("Remove the PSD before publishing: {name}")));
    }

    let temp = util::with_suffix(zip_path, ".tmp");
    let zip_error = |e: zip::result::ZipError| Error::other(format!("Could not write the skin archive: {e}"));
    {
        let file = File::create(&temp).ctx(|| format!("Could not create {}", temp.display()))?;
        let mut writer = zip::ZipWriter::new(file);
        let options = zip::write::SimpleFileOptions::default()
            .compression_method(zip::CompressionMethod::Deflated)
            .last_modified_time(zip::DateTime::default())
            .unix_permissions(0o644);
        for (name, path) in &files {
            writer.start_file(format!("{SKIN_FOLDER}/{name}"), options).map_err(zip_error)?;
            let mut source = File::open(path).ctx(|| format!("Could not open {}", path.display()))?;
            io::copy(&mut source, &mut writer).ctx(|| format!("Could not add {name} to the skin archive"))?;
        }
        let mut file = writer.finish().map_err(zip_error)?;
        file.flush().ctx(|| format!("Could not finish {}", temp.display()))?;
    }
    util::rename_retry(&temp, zip_path)
}

fn collect_files(root: &Path, dir: &Path, out: &mut Vec<(String, PathBuf)>) -> Result<()> {
    for entry in fs::read_dir(dir).ctx(|| format!("Could not read {}", dir.display()))?.flatten() {
        let path = entry.path();
        let name = util::file_name(&path);
        if name.starts_with('.') || name == "Thumbs.db" || name == "Desktop.ini" {
            continue;
        }
        if path.is_dir() {
            collect_files(root, &path, out)?;
        } else {
            let relative = path.strip_prefix(root).expect("walked from root");
            out.push((relative.to_string_lossy().replace('\\', "/"), path));
        }
    }
    Ok(())
}

/// Reads release notes from a Keep a Changelog file. The Unreleased section
/// is skipped.
pub fn parse_changelog(markdown: &str) -> Vec<ChangelogEntry> {
    let mut entries: Vec<ChangelogEntry> = Vec::new();
    let mut current: Option<ChangelogEntry> = None;
    for line in markdown.lines() {
        let line = line.trim_end();
        if let Some(heading) = line.strip_prefix("## ") {
            if let Some(entry) = current.take() {
                entries.push(entry);
            }
            let heading = heading.trim();
            let (version, date) = match heading.split_once(" - ") {
                Some((version, date)) => (version, date.trim()),
                None => (heading, ""),
            };
            // "[1.2.0](link)" and "[1.2.0]" both give "1.2.0".
            let version = version
                .trim()
                .trim_start_matches('[')
                .split(']')
                .next()
                .unwrap_or_default()
                .trim();
            if semver::Version::parse(version).is_ok() {
                current = Some(ChangelogEntry {
                    version: version.to_string(),
                    date: date.to_string(),
                    sections: Vec::new(),
                });
            }
        } else if let Some(entry) = current.as_mut() {
            if let Some(title) = line.strip_prefix("### ") {
                entry.sections.push(ChangelogSection {
                    title: title.trim().to_string(),
                    items: Vec::new(),
                });
            } else if let Some(item) = line.trim_start().strip_prefix("- ") {
                if entry.sections.is_empty() {
                    entry.sections.push(ChangelogSection {
                        title: "Changed".into(),
                        items: Vec::new(),
                    });
                }
                if let Some(section) = entry.sections.last_mut() {
                    section.items.push(item.trim().to_string());
                }
            }
        }
    }
    entries.extend(current);
    entries
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parses_keep_a_changelog() {
        let text = "# Changelog\n\n## [Unreleased]\n\n- not yet\n\n## 1.1.0 - 28 November 2026\n\n### Added\n\n- Trophies - Added support.\n- Training - Praise buttons.\n\n### Fixed\n\n- Scrolling.\n\n## [1.0.0](https://example.com) - 24 November 2026\n\n### Added\n\n- CTRL 27 theme.\n";
        let entries = parse_changelog(text);
        assert_eq!(entries.len(), 2);
        assert_eq!(entries[0].version, "1.1.0");
        assert_eq!(entries[0].date, "28 November 2026");
        assert_eq!(entries[0].sections.len(), 2);
        assert_eq!(entries[0].sections[0].items.len(), 2);
        assert_eq!(entries[1].version, "1.0.0");
    }

    #[test]
    fn spots_active_testing_rules() {
        assert!(!has_active_rules(""));
        assert!(!has_active_rules("/* notes */\n\n/* more\n notes */\n"));
        assert!(has_active_rules("/* notes */\n.a { color: red; }\n"));
    }
}
