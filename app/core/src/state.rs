//! What the app remembers between launches.

use std::collections::BTreeMap;
use std::fs;
use std::path::{Path, PathBuf};
use std::time::UNIX_EPOCH;

use serde::{Deserialize, Serialize};

use crate::error::Result;
use crate::paths::AppDirs;
use crate::util;
use crate::Platform;

#[derive(Clone, Debug, Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct State {
    #[serde(default)]
    pub schema: u32,
    /// Remembered folders. Both are checked again on every launch.
    #[serde(default)]
    pub game_dir: Option<PathBuf>,
    #[serde(default)]
    pub user_dir: Option<PathBuf>,
    #[serde(default)]
    pub installed: Option<Installed>,
    /// Trophy folders the user has set up, other than `graphics/trophy`.
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub trophy_dirs: Vec<PathBuf>,
}

#[derive(Clone, Debug, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Installed {
    pub version: String,
    pub platform: Platform,
    pub installed_at: u64,
    /// Every bundle the app placed, with the hash it placed.
    #[serde(default)]
    pub bundles: Vec<PlacedBundle>,
    #[serde(default)]
    pub skin: Option<PlacedSkin>,
}

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct PlacedBundle {
    pub name: String,
    pub sha256: String,
    /// SHA-256 of the file that was there before, which is also the name of
    /// its backup. `None` when the app never saw the original.
    #[serde(default)]
    pub backup: Option<String>,
}

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct PlacedSkin {
    /// SHA-256 of the skin archive the files came from.
    pub sha256: String,
    pub files: Vec<PlacedFile>,
}

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct PlacedFile {
    /// Path inside the skin folder, with forward slashes.
    pub path: String,
    pub sha256: String,
}

impl State {
    pub fn load(dirs: &AppDirs) -> Self {
        fs::read(dirs.state_file())
            .ok()
            .and_then(|bytes| serde_json::from_slice(&bytes).ok())
            .unwrap_or_default()
    }

    pub fn save(&mut self, dirs: &AppDirs) -> Result<()> {
        self.schema = 1;
        let bytes = serde_json::to_vec_pretty(self).expect("state serialises");
        util::write_atomic(&dirs.state_file(), &bytes)
    }

    pub fn placed(&self, name: &str) -> Option<&PlacedBundle> {
        self.installed.as_ref()?.bundles.iter().find(|b| b.name == name)
    }
}

/// Remembers file hashes by size and modified time, so launch does not have
/// to read hundreds of megabytes when nothing has changed.
#[derive(Default, Serialize, Deserialize)]
pub struct HashCache {
    #[serde(default)]
    entries: BTreeMap<String, CacheEntry>,
    #[serde(skip)]
    dirty: bool,
}

#[derive(Serialize, Deserialize)]
struct CacheEntry {
    size: u64,
    modified: u128,
    sha256: String,
}

fn modified_nanos(meta: &fs::Metadata) -> u128 {
    meta.modified()
        .ok()
        .and_then(|time| time.duration_since(UNIX_EPOCH).ok())
        .map(|d| d.as_nanos())
        .unwrap_or(0)
}

impl HashCache {
    pub fn load(dirs: &AppDirs) -> Self {
        fs::read(dirs.hash_cache_file())
            .ok()
            .and_then(|bytes| serde_json::from_slice(&bytes).ok())
            .unwrap_or_default()
    }

    pub fn save(&mut self, dirs: &AppDirs) {
        if self.dirty {
            if let Ok(bytes) = serde_json::to_vec(self) {
                let _ = util::write_atomic(&dirs.hash_cache_file(), &bytes);
            }
            self.dirty = false;
        }
    }

    /// SHA-256 of a file, or `None` when it does not exist.
    pub fn sha256(&mut self, path: &Path, on_bytes: impl FnMut(u64)) -> Result<Option<String>> {
        let Ok(meta) = fs::metadata(path) else {
            return Ok(None);
        };
        if !meta.is_file() {
            return Ok(None);
        }
        if let Some(hash) = self.cached(path, &meta) {
            return Ok(Some(hash));
        }
        let sha256 = util::sha256_file(path, on_bytes)?;
        self.record(path, &meta, &sha256);
        Ok(Some(sha256))
    }

    pub(crate) fn cached(&self, path: &Path, meta: &fs::Metadata) -> Option<String> {
        let entry = self.entries.get(path.to_string_lossy().as_ref())?;
        let modified = modified_nanos(meta);
        (entry.size == meta.len() && entry.modified == modified && modified != 0)
            .then(|| entry.sha256.clone())
    }

    pub(crate) fn record(&mut self, path: &Path, meta: &fs::Metadata, sha256: &str) {
        self.entries.insert(
            path.to_string_lossy().into_owned(),
            CacheEntry {
                size: meta.len(),
                modified: modified_nanos(meta),
                sha256: sha256.to_owned(),
            },
        );
        self.dirty = true;
    }

    /// Record the verified sibling's metadata before it is renamed. Save
    /// the cache only after commit. Any later edit still misses the cache.
    pub(crate) fn stage_verified(&mut self, staged: &Path, target: &Path, sha256: &str) {
        self.forget(target);
        if let Ok(meta) = fs::metadata(staged) {
            self.record(target, &meta, sha256);
        }
    }

    pub fn forget(&mut self, path: &Path) {
        if self.entries.remove(path.to_string_lossy().as_ref()).is_some() {
            self.dirty = true;
        }
    }
}
