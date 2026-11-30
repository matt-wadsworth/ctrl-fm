//! A small journal that lets an interrupted swap be undone on next launch.
//!
//! The swap works on siblings of each target: the new file is written as
//! `<name>.ctrl-new`, the current file is renamed to `<name>.ctrl-old`, and
//! the new file is renamed into place. The journal is written before the
//! first rename and marked committed after the last. Until it is committed,
//! recovery puts every `.ctrl-old` back. Once committed, recovery only
//! clears leftovers.

use std::fs;
use std::path::{Path, PathBuf};

use serde::{Deserialize, Serialize};

use crate::error::Result;
use crate::paths::AppDirs;
use crate::plan::is_dev_copy;
use crate::util;
use crate::SKIN_FOLDER;

pub const NEW: &str = ".ctrl-new";
pub const OLD: &str = ".ctrl-old";

#[derive(Clone, Debug, Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Journal {
    pub bundle_dir: PathBuf,
    pub bundles: Vec<String>,
    #[serde(default)]
    pub skin: Option<SkinJournal>,
    #[serde(default)]
    pub committed: bool,
}

#[derive(Clone, Debug, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SkinJournal {
    pub skins_dir: PathBuf,
    /// Whether a `ctrl-27` folder existed before the swap.
    pub had_previous: bool,
}

impl Journal {
    pub fn save(&self, dirs: &AppDirs) -> Result<()> {
        let bytes = serde_json::to_vec_pretty(self).expect("journal serialises");
        util::write_atomic(&dirs.journal_file(), &bytes)
    }

    pub fn load(dirs: &AppDirs) -> Option<Self> {
        let bytes = fs::read(dirs.journal_file()).ok()?;
        serde_json::from_slice(&bytes).ok()
    }

    pub fn clear(dirs: &AppDirs) {
        let _ = fs::remove_file(dirs.journal_file());
    }

    /// Undoes a swap that did not finish: every original goes back.
    pub fn roll_back(&self, log: &dyn Fn(&str)) -> Result<()> {
        for name in &self.bundles {
            let target = self.bundle_dir.join(name);
            let old = util::with_suffix(&target, OLD);
            let new = util::with_suffix(&target, NEW);
            if old.exists() {
                util::remove_file_retry(&target)?;
                util::rename_retry(&old, &target)?;
                log(&format!("Rolled back {name}"));
            }
            util::remove_file_retry(&new)?;
        }
        if let Some(skin) = &self.skin {
            let target = skin.skins_dir.join(SKIN_FOLDER);
            let old = skin.skins_dir.join(format!("{SKIN_FOLDER}{OLD}"));
            let new = skin.skins_dir.join(format!("{SKIN_FOLDER}{NEW}"));
            if old.exists() {
                remove_skin_dir(&target)?;
                util::rename_retry(&old, &target)?;
                log("Rolled back the skin folder");
            } else if !skin.had_previous && !new.exists() && target.exists() {
                // The new folder was moved in and there was nothing before it.
                remove_skin_dir(&target)?;
                log("Removed the partly installed skin folder");
            }
            util::remove_dir_retry(&new)?;
        }
        Ok(())
    }

    /// Clears what a finished swap leaves behind.
    pub fn clean_up(&self) {
        for name in &self.bundles {
            let target = self.bundle_dir.join(name);
            let _ = util::remove_file_retry(&util::with_suffix(&target, OLD));
            let _ = util::remove_file_retry(&util::with_suffix(&target, NEW));
        }
        if let Some(skin) = &self.skin {
            let _ = util::remove_dir_retry(&skin.skins_dir.join(format!("{SKIN_FOLDER}{OLD}")));
            let _ = util::remove_dir_retry(&skin.skins_dir.join(format!("{SKIN_FOLDER}{NEW}")));
        }
    }
}

/// Removes a skin folder, unless it is a git working copy.
pub fn remove_skin_dir(dir: &Path) -> Result<()> {
    if is_dev_copy(dir) {
        return Err(crate::Error::other(format!(
            "{} is a git working copy, so it was left alone.",
            dir.display()
        )));
    }
    util::remove_dir_retry(dir)
}

/// Finishes or undoes whatever an earlier run left behind. Returns true when
/// an unfinished install was rolled back.
pub fn recover(dirs: &AppDirs, log: &dyn Fn(&str)) -> Result<bool> {
    let Some(journal) = Journal::load(dirs) else {
        return Ok(false);
    };
    let rolled_back = if journal.committed {
        journal.clean_up();
        false
    } else {
        log("An earlier install did not finish. Putting the original files back.");
        journal.roll_back(log)?;
        true
    };
    Journal::clear(dirs);
    Ok(rolled_back)
}
