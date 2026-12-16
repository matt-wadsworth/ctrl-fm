//! Install engine for CTRL 27.
//!
//! This crate has no UI code. The desktop app and the command line tool are
//! both thin layers over it. Everything that touches the game folder lives
//! here so it can be tested against temporary folders.

pub mod apply;
pub mod defender;
pub mod discover;
pub mod error;
pub mod gamever;
pub mod journal;
pub mod manifest;
pub mod net;
pub mod paths;
pub mod plan;
pub mod platform;
pub mod process;
pub mod publish;
pub mod report;
pub mod restore;
mod space;
pub mod state;
pub mod status;
pub mod trophies;
pub mod util;
pub mod vdf;

pub use error::{Error, Result};
pub use platform::Platform;

/// Folder name of the skin inside the user's `skins` folder.
pub const SKIN_FOLDER: &str = "ctrl-27";

/// Where the app reads the stable channel from. This address belongs to the
/// project, so the files behind it can move without stranding installed apps.
pub const DEFAULT_MANIFEST_URL: &str = "https://ctrlfm.app/channels/stable.json";

/// Tried when the address above cannot be read or fails its checks. Read as a
/// plain file so the GitHub API and its anonymous rate limit are never
/// involved.
pub const FALLBACK_MANIFEST_URL: &str =
    "https://raw.githubusercontent.com/matt-wadsworth/ctrl-fm/main/channels/stable.json";

/// Manual install steps, linked from errors the app cannot fix itself.
pub const MANUAL_STEPS_URL: &str = "https://github.com/matt-wadsworth/ctrl-fm#manual-install";

/// The manifest URL in use. `CTRL_MANIFEST_URL` overrides it for testing. The
/// signature is checked either way.
pub fn manifest_url() -> String {
    std::env::var("CTRL_MANIFEST_URL")
        .ok()
        .filter(|value| !value.trim().is_empty())
        .unwrap_or_else(|| DEFAULT_MANIFEST_URL.to_string())
}
