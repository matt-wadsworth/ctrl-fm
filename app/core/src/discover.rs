//! Finding the game and the user data folder without asking.

use std::fs;
use std::path::{Path, PathBuf};

use serde::Serialize;

use crate::vdf::Vdf;
use crate::Platform;

const GAME_NAME: &str = "Football Manager 27";
/// Steam app IDs seen for Football Manager 27.
const STEAM_APP_IDS: &[&str] = &["4530370", "4688490"];

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub enum Store {
    Steam,
    Epic,
    GamePass,
    Manual,
}

#[derive(Clone, Debug, PartialEq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct GameInstall {
    /// Windows: the folder that holds `fm.exe`. macOS: the `.app` bundle.
    pub root: PathBuf,
    pub bundle_dir: PathBuf,
    pub store: Store,
    /// True for Game Pass style folders, which are often not writable.
    pub protected: bool,
    /// The Steam app ID, when Steam's own records show it owns this folder.
    /// Lets the app ask Steam to verify the game files.
    pub steam_app_id: Option<String>,
    /// The game's own version, such as `27.1.1`, when it can be read.
    pub version: Option<String>,
}

/// Checks a folder the user picked. Accepts the game folder itself, a folder
/// inside it (up to three levels down), or on macOS the folder that holds
/// the `.app`. Returns `None` when it is not a Football Manager 27 install.
pub fn validate_game_dir(picked: &Path, platform: Platform) -> Option<GameInstall> {
    let mut candidate = Some(picked);
    for _ in 0..=3 {
        let dir = candidate?;
        if let Some(install) = game_at(dir, platform, Store::Manual) {
            return Some(install);
        }
        candidate = dir.parent();
    }
    None
}

fn game_at(dir: &Path, platform: Platform, store: Store) -> Option<GameInstall> {
    let found = |root: &Path| {
        let bundle_dir = platform.bundle_dir(root);
        bundle_dir.is_dir().then(|| GameInstall {
            root: root.to_path_buf(),
            version: crate::gamever::read(&bundle_dir),
            steam_app_id: steam_app_id(root),
            bundle_dir,
            store: if store == Store::Manual { guess_store(root) } else { store },
            protected: is_protected(root),
        })
    };
    if let Some(install) = found(dir) {
        return Some(install);
    }
    if platform == Platform::Mac {
        // A Steam or Epic folder that holds the .app.
        for entry in fs::read_dir(dir).ok()?.flatten() {
            let path = entry.path();
            if path.extension().is_some_and(|ext| ext.eq_ignore_ascii_case("app")) {
                if let Some(install) = found(&path) {
                    return Some(install);
                }
            }
        }
    }
    None
}

/// The Steam app ID for a game root, read from the app manifest Steam keeps
/// beside its `common` folder. `None` when Steam does not list this folder.
pub fn steam_app_id(root: &Path) -> Option<String> {
    // Windows: steamapps/common/<folder>. macOS: steamapps/common/<folder>/fm.app.
    let folder = root.ancestors().take(2).find(|dir| {
        dir.parent()
            .and_then(Path::file_name)
            .is_some_and(|name| name.eq_ignore_ascii_case("common"))
    })?;
    let steamapps = folder.parent()?.parent()?;
    let name = folder.file_name()?.to_string_lossy().into_owned();
    STEAM_APP_IDS.iter().find_map(|id| {
        let text = fs::read_to_string(steamapps.join(format!("appmanifest_{id}.acf"))).ok()?;
        let doc = Vdf::parse(&text)?;
        let installdir = doc.path(&["AppState", "installdir"])?.as_str()?;
        installdir.eq_ignore_ascii_case(&name).then(|| id.to_string())
    })
}

fn guess_store(root: &Path) -> Store {
    let text = root.to_string_lossy().replace('\\', "/").to_ascii_lowercase();
    if is_protected(root) {
        Store::GamePass
    } else if text.contains("/steamapps/common/") {
        Store::Steam
    } else if text.contains("/epic games/") {
        Store::Epic
    } else {
        Store::Manual
    }
}

/// Game Pass installs live under `WindowsApps` or `XboxGames`.
pub fn is_protected(root: &Path) -> bool {
    let text = root.to_string_lossy().replace('\\', "/").to_ascii_lowercase();
    text.contains("/windowsapps/") || text.contains("/xboxgames/")
}

/// Every install found on this machine, in order: Steam, Epic, Game Pass.
pub fn find_games(platform: Platform) -> Vec<GameInstall> {
    let mut found: Vec<GameInstall> = Vec::new();
    let mut add = |install: Option<GameInstall>| {
        if let Some(install) = install {
            if !found.iter().any(|known| same_path(&known.root, &install.root)) {
                found.push(install);
            }
        }
    };

    for library in steam_libraries(platform) {
        for dir in steam_game_dirs(&library) {
            add(game_at(&dir, platform, Store::Steam));
        }
    }
    for dir in epic_game_dirs(platform) {
        add(game_at(&dir, platform, Store::Epic));
    }
    for dir in other_game_dirs(platform) {
        let store = if is_protected(&dir) { Store::GamePass } else { Store::Manual };
        add(game_at(&dir, platform, store));
    }
    found
}

fn same_path(a: &Path, b: &Path) -> bool {
    let norm = |p: &Path| p.to_string_lossy().replace('\\', "/").trim_end_matches('/').to_ascii_lowercase();
    norm(a) == norm(b)
}

fn home() -> Option<PathBuf> {
    dirs::home_dir()
}

/// Steam install folders to look in.
fn steam_roots(platform: Platform) -> Vec<PathBuf> {
    let mut roots = Vec::new();
    match platform {
        Platform::Win => {
            #[cfg(windows)]
            {
                use winreg::enums::{HKEY_CURRENT_USER, HKEY_LOCAL_MACHINE};
                use winreg::RegKey;
                let lookups = [
                    (HKEY_CURRENT_USER, r"Software\Valve\Steam", "SteamPath"),
                    (HKEY_LOCAL_MACHINE, r"SOFTWARE\WOW6432Node\Valve\Steam", "InstallPath"),
                    (HKEY_LOCAL_MACHINE, r"SOFTWARE\Valve\Steam", "InstallPath"),
                ];
                for (hive, key, value) in lookups {
                    if let Ok(path) = RegKey::predef(hive)
                        .open_subkey(key)
                        .and_then(|k| k.get_value::<String, _>(value))
                    {
                        roots.push(PathBuf::from(path));
                    }
                }
            }
            for var in ["ProgramFiles(x86)", "ProgramFiles"] {
                if let Some(base) = std::env::var_os(var) {
                    roots.push(PathBuf::from(base).join("Steam"));
                }
            }
        }
        Platform::Mac => {
            if let Some(home) = home() {
                roots.push(home.join("Library/Application Support/Steam"));
            }
        }
    }
    let mut unique: Vec<PathBuf> = Vec::new();
    for root in roots {
        if root.is_dir() && !unique.iter().any(|known| same_path(known, &root)) {
            unique.push(root);
        }
    }
    unique
}

/// Steam library folders, read from `libraryfolders.vdf`.
fn steam_libraries(platform: Platform) -> Vec<PathBuf> {
    let mut libraries: Vec<PathBuf> = Vec::new();
    for root in steam_roots(platform) {
        let mut paths = vec![root.clone()];
        for file in ["steamapps/libraryfolders.vdf", "config/libraryfolders.vdf"] {
            if let Ok(text) = fs::read_to_string(root.join(file)) {
                paths.extend(parse_library_folders(&text));
            }
        }
        for path in paths {
            if !libraries.iter().any(|known| same_path(known, &path)) {
                libraries.push(path);
            }
        }
    }
    libraries
}

pub(crate) fn parse_library_folders(text: &str) -> Vec<PathBuf> {
    let Some(doc) = Vdf::parse(text) else {
        return Vec::new();
    };
    let Some(folders) = doc.get("libraryfolders") else {
        return Vec::new();
    };
    folders
        .entries()
        .iter()
        .filter_map(|(_, entry)| match entry {
            // Current format: an object with a "path" key.
            Vdf::Obj(_) => entry.get("path")?.as_str().map(PathBuf::from),
            // Older format: the key is a number and the value is the path.
            Vdf::Str(path) if path.contains(['/', '\\']) => Some(PathBuf::from(path)),
            Vdf::Str(_) => None,
        })
        .collect()
}

/// Folders a Steam library may hold the game in. The app manifest names the
/// install folder; the default name is tried as well.
fn steam_game_dirs(library: &Path) -> Vec<PathBuf> {
    let steamapps = library.join("steamapps");
    let common = steamapps.join("common");
    let mut dirs = Vec::new();
    for id in STEAM_APP_IDS {
        let manifest = steamapps.join(format!("appmanifest_{id}.acf"));
        if let Some(name) = fs::read_to_string(manifest)
            .ok()
            .and_then(|text| Vdf::parse(&text))
            .and_then(|doc| doc.path(&["AppState", "installdir"])?.as_str().map(String::from))
        {
            dirs.push(common.join(name));
        }
    }
    dirs.push(common.join(GAME_NAME));
    dirs
}

/// Install folders listed by the Epic Games Launcher.
fn epic_game_dirs(platform: Platform) -> Vec<PathBuf> {
    let manifests = match platform {
        Platform::Win => std::env::var_os("ProgramData")
            .map(|base| PathBuf::from(base).join(r"Epic\EpicGamesLauncher\Data\Manifests")),
        Platform::Mac => home().map(|h| h.join("Library/Application Support/Epic/EpicGamesLauncher/Data/Manifests")),
    };
    let Some(entries) = manifests.and_then(|dir| fs::read_dir(dir).ok()) else {
        return Vec::new();
    };
    entries
        .flatten()
        .filter(|entry| entry.path().extension().is_some_and(|ext| ext == "item"))
        .filter_map(|entry| fs::read_to_string(entry.path()).ok())
        .filter_map(|text| parse_epic_item(&text))
        .collect()
}

pub(crate) fn parse_epic_item(text: &str) -> Option<PathBuf> {
    let item: serde_json::Value = serde_json::from_str(text).ok()?;
    let name = item.get("DisplayName")?.as_str()?;
    if !name.to_ascii_lowercase().contains("football manager 27") || name.to_ascii_lowercase().contains("editor") {
        return None;
    }
    item.get("InstallLocation")?.as_str().map(PathBuf::from)
}

/// Known Game Pass paths on Windows, and `/Applications` on macOS.
fn other_game_dirs(platform: Platform) -> Vec<PathBuf> {
    match platform {
        Platform::Win => ('C'..='Z')
            .map(|drive| PathBuf::from(format!(r"{drive}:\XboxGames\{GAME_NAME}\Content")))
            .filter(|path| path.is_dir())
            .collect(),
        Platform::Mac => {
            let mut dirs = vec![PathBuf::from(format!("/Applications/{GAME_NAME}.app"))];
            if let Some(home) = home() {
                dirs.push(home.join(format!("Applications/{GAME_NAME}.app")));
            }
            dirs
        }
    }
}

/// True when a folder already looks like a Football Manager user folder.
pub fn looks_like_user_dir(dir: &Path) -> bool {
    ["skins", "graphics", "games"].iter().any(|name| dir.join(name).is_dir())
}

/// User data folder candidates, best first. Lookup order: the game's
/// `user_data_location.xml`, the Steam launch option, then the default
/// locations. Folders that already hold `skins`, `graphics` or `games` are
/// preferred over ones that merely exist.
pub fn find_user_dirs(platform: Platform, game: Option<&GameInstall>) -> Vec<PathBuf> {
    let mut candidates: Vec<PathBuf> = Vec::new();

    for file in user_data_location_files(platform, game) {
        if let Ok(text) = fs::read_to_string(&file) {
            candidates.extend(parse_user_data_location(&text));
        }
    }
    candidates.extend(steam_launch_option_dirs(platform));

    let relative = Path::new("Sports Interactive").join(GAME_NAME);
    match platform {
        Platform::Win => {
            if let Some(documents) = dirs::document_dir() {
                candidates.push(documents.join(&relative));
            }
            if let Some(home) = home() {
                candidates.push(home.join("Documents").join(&relative));
                candidates.push(home.join("OneDrive").join("Documents").join(&relative));
            }
            for var in ["OneDrive", "OneDriveConsumer", "OneDriveCommercial"] {
                if let Some(base) = std::env::var_os(var) {
                    candidates.push(PathBuf::from(base).join("Documents").join(&relative));
                }
            }
        }
        Platform::Mac => {
            if let Some(home) = home() {
                candidates.push(home.join("Library/Application Support").join(&relative));
            }
        }
    }

    let mut existing: Vec<PathBuf> = Vec::new();
    for candidate in candidates {
        if candidate.is_dir() && !existing.iter().any(|known| same_path(known, &candidate)) {
            existing.push(candidate);
        }
    }
    // Stable sort: keeps lookup order within each group.
    existing.sort_by_key(|dir| !looks_like_user_dir(dir));
    existing
}

fn user_data_location_files(platform: Platform, game: Option<&GameInstall>) -> Vec<PathBuf> {
    const FILE: &str = "user_data_location.xml";
    let relative = Path::new("Sports Interactive").join(GAME_NAME).join(FILE);
    let mut files = Vec::new();
    if let Some(game) = game {
        files.push(game.root.join(FILE));
        if platform == Platform::Mac {
            files.push(game.root.join("Contents/Resources").join(FILE));
        }
    }
    for base in [dirs::data_local_dir(), dirs::config_dir(), dirs::document_dir()].into_iter().flatten() {
        files.push(base.join(&relative));
    }
    files
}

/// Pulls folder paths out of `user_data_location.xml`. The file is small and
/// its exact layout is not documented, so this reads every attribute value
/// and element text and keeps the ones that are absolute paths.
pub(crate) fn parse_user_data_location(text: &str) -> Vec<PathBuf> {
    let mut values: Vec<String> = Vec::new();
    let mut rest = text;
    while let Some(start) = rest.find('"') {
        let after = &rest[start + 1..];
        let Some(end) = after.find('"') else { break };
        values.push(after[..end].to_string());
        rest = &after[end + 1..];
    }
    let mut rest = text;
    while let Some(start) = rest.find('>') {
        let after = &rest[start + 1..];
        let Some(end) = after.find('<') else { break };
        values.push(after[..end].trim().to_string());
        rest = &after[end..];
    }
    values
        .into_iter()
        .map(|value| value.replace("&amp;", "&"))
        .filter(|value| !value.is_empty())
        .map(PathBuf::from)
        .filter(|path| path.is_absolute())
        .collect()
}

/// Reads `--user_data_location=` from the game's Steam launch options.
fn steam_launch_option_dirs(platform: Platform) -> Vec<PathBuf> {
    let mut dirs = Vec::new();
    for root in steam_roots(platform) {
        let Ok(users) = fs::read_dir(root.join("userdata")) else {
            continue;
        };
        for user in users.flatten() {
            let Ok(text) = fs::read_to_string(user.path().join("config/localconfig.vdf")) else {
                continue;
            };
            dirs.extend(parse_launch_options(&text));
        }
    }
    dirs
}

pub(crate) fn parse_launch_options(localconfig: &str) -> Vec<PathBuf> {
    let Some(doc) = Vdf::parse(localconfig) else {
        return Vec::new();
    };
    let Some(apps) = doc.path(&["UserLocalConfigStore", "Software", "Valve", "Steam", "apps"]) else {
        return Vec::new();
    };
    STEAM_APP_IDS
        .iter()
        .filter_map(|id| apps.get(id)?.get("LaunchOptions")?.as_str())
        .filter_map(user_data_option)
        .collect()
}

fn user_data_option(options: &str) -> Option<PathBuf> {
    const FLAG: &str = "--user_data_location=";
    let start = options.to_ascii_lowercase().find(FLAG)? + FLAG.len();
    let value = &options[start..];
    let path = match value.strip_prefix('"') {
        Some(quoted) => quoted.split('"').next()?,
        None => value.split(" -").next()?.trim(),
    };
    (!path.is_empty()).then(|| PathBuf::from(path))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn reads_both_library_formats() {
        let modern = r#""libraryfolders" { "0" { "path" "C:\\Steam" } "1" { "path" "D:\\Games\\Steam" } }"#;
        assert_eq!(
            parse_library_folders(modern),
            [PathBuf::from(r"C:\Steam"), PathBuf::from(r"D:\Games\Steam")]
        );
        let legacy = r#""LibraryFolders" { "TimeNextStatsReport" "123" "1" "E:\\SteamLibrary" }"#;
        assert_eq!(parse_library_folders(legacy), [PathBuf::from(r"E:\SteamLibrary")]);
    }

    #[test]
    fn reads_epic_items() {
        let item = r#"{"DisplayName":"Football Manager 27","InstallLocation":"D:\\Epic Games\\FootballManager27"}"#;
        assert_eq!(parse_epic_item(item), Some(PathBuf::from(r"D:\Epic Games\FootballManager27")));
        let editor = r#"{"DisplayName":"Football Manager 27 Editor","InstallLocation":"D:\\x"}"#;
        assert_eq!(parse_epic_item(editor), None);
        assert_eq!(parse_epic_item(r#"{"DisplayName":"Fortnite","InstallLocation":"D:\\y"}"#), None);
    }

    #[test]
    fn reads_launch_options() {
        let config = r#"
"UserLocalConfigStore" { "Software" { "Valve" { "Steam" { "apps" {
  "4530370" { "LaunchOptions" "--user_data_location=\"D:\\FM Data\\FM27\" -small_screen" }
  "4688490" { "LaunchOptions" "--user_data_location=E:\\FM27 -windowed" }
  "999" { "LaunchOptions" "--user_data_location=Z:\\other" }
} } } } }"#;
        assert_eq!(
            parse_launch_options(config),
            [PathBuf::from(r"D:\FM Data\FM27"), PathBuf::from(r"E:\FM27")]
        );
    }

    #[test]
    fn flags_game_pass_folders() {
        assert!(is_protected(Path::new(r"C:\XboxGames\Football Manager 27\Content")));
        assert!(is_protected(Path::new(r"C:\Program Files\WindowsApps\SEGA.FM27\x")));
        assert!(!is_protected(Path::new(r"D:\Games\Steam\steamapps\common\Football Manager 27")));
    }

    #[test]
    fn picker_walks_up_to_the_game_folder() {
        let temp = tempfile::tempdir().unwrap();
        let root = temp.path().join("Football Manager 27");
        let bundles = Platform::Win.bundle_dir(&root);
        fs::create_dir_all(&bundles).unwrap();

        // Picking fm_Data/StreamingAssets/aa is three levels below the root.
        let picked = bundles.parent().unwrap();
        let install = validate_game_dir(picked, Platform::Win).unwrap();
        assert_eq!(install.root, root);
        assert_eq!(install.bundle_dir, bundles);

        // A wrong folder is spotted.
        let wrong = temp.path().join("Something Else");
        fs::create_dir_all(&wrong).unwrap();
        assert!(validate_game_dir(&wrong, Platform::Win).is_none());
    }

    #[test]
    fn mac_picker_accepts_the_folder_holding_the_app() {
        let temp = tempfile::tempdir().unwrap();
        let app = temp.path().join("Football Manager 27").join("fm.app");
        fs::create_dir_all(Platform::Mac.bundle_dir(&app)).unwrap();
        let install = validate_game_dir(app.parent().unwrap(), Platform::Mac).unwrap();
        assert_eq!(install.root, app);
    }

    #[cfg(windows)]
    #[test]
    fn reads_user_data_location_paths() {
        let xml = r#"<?xml version="1.0"?><record><string id="path" value="D:\FM &amp; Co\FM27"/><note>relative\path</note></record>"#;
        assert_eq!(parse_user_data_location(xml), [PathBuf::from(r"D:\FM & Co\FM27")]);
    }
}
