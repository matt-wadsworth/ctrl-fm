use std::path::{Path, PathBuf};

use crate::error::{Error, IoContext, Result};
use crate::Platform;

/// Where the app keeps its own state, backups and logs.
///
/// Windows: `%LOCALAPPDATA%\CTRL Companion`.
/// macOS: `~/Library/Application Support/CTRL Companion`.
#[derive(Clone, Debug)]
pub struct AppDirs {
    root: PathBuf,
}

impl AppDirs {
    pub const FOLDER_NAME: &'static str = "CTRL Companion";

    /// The default location. `CTRL_COMPANION_HOME` overrides it for testing.
    pub fn default_location() -> Result<Self> {
        if let Some(custom) = std::env::var_os("CTRL_COMPANION_HOME").filter(|v| !v.is_empty()) {
            return Ok(Self::at(PathBuf::from(custom)));
        }
        let base = dirs::data_local_dir()
            .ok_or_else(|| Error::other("Could not find the local application data folder."))?;
        Ok(Self::at(base.join(Self::FOLDER_NAME)))
    }

    pub fn at(root: impl Into<PathBuf>) -> Self {
        Self { root: root.into() }
    }

    pub fn root(&self) -> &Path {
        &self.root
    }

    pub fn state_file(&self) -> PathBuf {
        self.root.join("state.json")
    }

    pub fn hash_cache_file(&self) -> PathBuf {
        self.root.join("hash-cache.json")
    }

    pub fn journal_file(&self) -> PathBuf {
        self.root.join("journal.json")
    }

    pub fn manifest_cache(&self) -> PathBuf {
        self.root.join("manifest-cache.json")
    }

    pub fn manifest_cache_sig(&self) -> PathBuf {
        self.root.join("manifest-cache.json.sig")
    }

    pub fn staging(&self) -> PathBuf {
        self.root.join("staging")
    }

    pub fn logs(&self) -> PathBuf {
        self.root.join("logs")
    }

    pub fn log_file(&self) -> PathBuf {
        self.logs().join("companion.log")
    }

    pub fn backups(&self) -> PathBuf {
        self.root.join("backups")
    }

    pub fn backup_dir(&self, platform: Platform) -> PathBuf {
        self.backups().join(platform.key())
    }

    /// Backups are named by the SHA-256 of the file they hold.
    pub fn backup_file(&self, platform: Platform, sha256: &str) -> PathBuf {
        self.backup_dir(platform).join(format!("{sha256}.bundle"))
    }

    pub fn ensure(&self) -> Result<()> {
        for dir in [self.root.clone(), self.logs(), self.staging(), self.backups()] {
            std::fs::create_dir_all(&dir).ctx(|| format!("Could not create {}", dir.display()))?;
        }
        Ok(())
    }
}
