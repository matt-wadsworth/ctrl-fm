use std::path::{Path, PathBuf};

use serde::{Deserialize, Serialize};

#[derive(Clone, Copy, Debug, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Platform {
    Win,
    Mac,
}

impl Platform {
    /// The platform this build runs on. `None` on anything else, such as Linux.
    pub fn current() -> Option<Self> {
        if cfg!(windows) {
            Some(Platform::Win)
        } else if cfg!(target_os = "macos") {
            Some(Platform::Mac)
        } else {
            None
        }
    }

    /// Key used in manifests, baselines and asset names.
    pub fn key(self) -> &'static str {
        match self {
            Platform::Win => "win",
            Platform::Mac => "mac",
        }
    }

    pub fn label(self) -> &'static str {
        match self {
            Platform::Win => "Windows",
            Platform::Mac => "macOS",
        }
    }

    pub fn parse(value: &str) -> Option<Self> {
        match value.to_ascii_lowercase().as_str() {
            "win" | "windows" => Some(Platform::Win),
            "mac" | "macos" | "osx" => Some(Platform::Mac),
            _ => None,
        }
    }

    /// Bundle folder for a game root. On Windows the root is the folder that
    /// holds `fm.exe`. On macOS it is the `.app` bundle.
    pub fn bundle_dir(self, game_root: &Path) -> PathBuf {
        let parts: &[&str] = match self {
            Platform::Win => &["fm_Data", "StreamingAssets", "aa", "StandaloneWindows64"],
            Platform::Mac => &[
                "Contents",
                "Resources",
                "Data",
                "StreamingAssets",
                "aa",
                "StandaloneOSX",
            ],
        };
        parts.iter().fold(game_root.to_path_buf(), |path, part| path.join(part))
    }
}
