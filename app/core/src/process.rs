//! Detecting a running game, so files are never swapped under it.

use std::path::Path;

use sysinfo::{ProcessRefreshKind, ProcessesToUpdate, System, UpdateKind};

const GAME_PROCESS_NAMES: &[&str] = &["fm.exe", "fm", "football manager 27"];

/// True when Football Manager 27 looks to be running from `game_root`.
///
/// A matching process whose path cannot be read is treated as running. That
/// is the safe answer: the cost is asking the user to close the game.
pub fn game_running(game_root: &Path) -> bool {
    let mut system = System::new();
    system.refresh_processes_specifics(
        ProcessesToUpdate::All,
        true,
        ProcessRefreshKind::nothing().with_exe(UpdateKind::Always),
    );
    let root = normalise(game_root);
    system.processes().values().any(|process| {
        let name = process.name().to_string_lossy().to_ascii_lowercase();
        if !GAME_PROCESS_NAMES.contains(&name.as_str()) {
            return false;
        }
        match process.exe() {
            Some(exe) => normalise(exe).starts_with(&root),
            None => true,
        }
    })
}

fn normalise(path: &Path) -> String {
    let resolved = path.canonicalize().unwrap_or_else(|_| path.to_path_buf());
    let text = resolved.to_string_lossy().replace('\\', "/").to_ascii_lowercase();
    text.trim_start_matches("//?/").to_string()
}
