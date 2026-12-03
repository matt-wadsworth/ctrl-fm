//! Trophy packs: optional competition trophy images in the user's `graphics`
//! folder.
//!
//! CTRL 27 asks the game for a trophy as `graphics/pictures/comp/trophy<id>/logo`,
//! where `<id>` is the competition ID. A pack is set up for the skin by
//! renaming each image to `<id>_trophy.png` and writing a `config.xml` that
//! maps it to that key. The suffix keeps the images from clashing with other
//! graphics packs that name their files by ID alone.
//!
//! Which competition an image belongs to comes from the pack's own
//! `config.xml` when it lists the image, and from a numeric file name
//! otherwise. That covers packs that name images by ID and packs that name
//! them freely but map them in a config.
//!
//! Each folder that is changed gets a small record of what was renamed and a
//! backup of its original `config.xml`, so the change can be undone.

use std::collections::{BTreeMap, BTreeSet, HashMap};
use std::fs::{self, File};
use std::io;
use std::path::{Component, Path, PathBuf};

use serde::{Deserialize, Serialize};

use crate::error::{Error, IoContext, Result};
use crate::report::{Context, Meter, Step};
use crate::state::State;
use crate::util;

const CONFIG: &str = "config.xml";
const CONFIG_BACKUP: &str = "config.xml.ctrl-27-backup";
const RECORD: &str = "ctrl-27-trophies.json";
const STAGING: &str = ".ctrl-27-trophy-staging";
const SUFFIX: &str = "_trophy";
/// Present in every config this app writes, so it can tell its own from a
/// pack's original.
const MARKER: &str = "Written by CTRL Companion";
/// A folder name the game does not show trophies from.
const BAD_NAME: &str = "trophies";
/// How far below the chosen folder images are looked for.
const MAX_DEPTH: usize = 4;

/// Where a pack is installed: `graphics/trophy` in the user folder.
pub fn default_dir(user_dir: &Path) -> PathBuf {
    graphics_dir(user_dir).join("trophy")
}

fn graphics_dir(user_dir: &Path) -> PathBuf {
    user_dir.join("graphics")
}

/// The key CTRL 27 looks a competition's trophy up by.
fn trophy_key(id: &str) -> String {
    format!("graphics/pictures/comp/trophy{id}/logo")
}

#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub enum TrophyState {
    /// The folder does not exist.
    Missing,
    /// The folder holds no image that can be matched to a competition.
    Empty,
    /// Images need renaming, or the config does not map them all.
    NeedsSetup,
    Ready,
}

#[derive(Clone, Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct TrophyFolder {
    pub path: PathBuf,
    pub state: TrophyState,
    /// Images matched to a competition.
    pub trophies: usize,
    /// Of those, how many still have to be renamed.
    pub pending: usize,
    /// Images that could not be matched to a competition.
    pub unmatched: usize,
    /// True when this app changed the folder and can put it back.
    pub can_undo: bool,
    /// True for `graphics/trophy`, where packs are installed.
    pub is_default: bool,
    /// True when the folder is inside the user's `graphics` folder, so the
    /// game reads it where it is.
    pub in_graphics: bool,
    /// True when the folder, or one above it inside `graphics`, is named
    /// `trophies`. The game does not show trophies from a folder of that name.
    pub bad_name: bool,
}

#[derive(Clone, Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct TrophyStatus {
    /// `None` until the user folder is known.
    pub default_dir: Option<PathBuf>,
    pub folders: Vec<TrophyFolder>,
}

#[derive(Clone, Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct TrophyReport {
    pub path: PathBuf,
    /// Files copied in from a pack. Zero when a folder was set up in place.
    pub copied: usize,
    pub trophies: usize,
    pub renamed: usize,
    pub unmatched: usize,
}

#[derive(Clone, Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct TrophyUndoReport {
    pub path: PathBuf,
    /// Images given their original names back.
    pub renamed: usize,
    /// Config files put back or removed.
    pub configs: usize,
}

/// What a folder's `config.xml` was before this app wrote its own.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
enum ConfigOrigin {
    /// The original is kept beside it as the backup file.
    Backup,
    /// There was none.
    Created,
}

/// Kept in each folder the app changes, so the change can be undone.
#[derive(Default, Serialize, Deserialize)]
struct Record {
    #[serde(default, skip_serializing_if = "Option::is_none")]
    config: Option<ConfigOrigin>,
    /// New file name to the name it had before.
    #[serde(default)]
    renamed: BTreeMap<String, String>,
}

impl Record {
    fn load(dir: &Path) -> Option<Self> {
        serde_json::from_slice(&fs::read(dir.join(RECORD)).ok()?).ok()
    }

    fn save(&self, dir: &Path) -> Result<()> {
        let bytes = serde_json::to_vec_pretty(self).expect("record serialises");
        util::write_atomic(&dir.join(RECORD), &bytes)
    }
}

// ---------------------------------------------------------------------------
// The app's own view: status, and the operations behind the Extras screen.
// ---------------------------------------------------------------------------

/// Every trophy folder the app knows about: the default one, then any other
/// folder the user has set up.
pub fn status(ctx: &Context<'_>) -> TrophyStatus {
    let state = State::load(&ctx.dirs);
    let user_dir = state.user_dir.as_deref();
    let default = user_dir.map(default_dir);
    let mut folders: Vec<TrophyFolder> = default.iter().map(|dir| describe(dir, user_dir)).collect();
    // A folder named `trophies` is a common slip, so it is listed without
    // being asked for and the screen can say why it does not work.
    let misnamed = user_dir.map(|dir| graphics_dir(dir).join(BAD_NAME));
    for dir in misnamed.iter().chain(&state.trophy_dirs) {
        let listed = folders.iter().any(|folder| same_dir(&folder.path, dir));
        if dir.is_dir() && !listed {
            folders.push(describe(dir, user_dir));
        }
    }
    TrophyStatus {
        default_dir: default,
        folders,
    }
}

/// Looks at one folder without changing it.
pub fn inspect(ctx: &Context<'_>, path: &Path) -> TrophyFolder {
    describe(path, State::load(&ctx.dirs).user_dir.as_deref())
}

/// Copies a pack (a ZIP file or a folder) into `graphics/trophy` and sets it
/// up. Files already there are kept unless the pack has one of the same name.
pub fn install(ctx: &Context<'_>, source: &Path) -> Result<TrophyReport> {
    let user_dir = State::load(&ctx.dirs).user_dir.ok_or(Error::NoUserDir)?;
    install_into(ctx, source, &default_dir(&user_dir))
}

/// Sets up a folder that is already inside the user's `graphics` folder.
pub fn setup(ctx: &Context<'_>, path: &Path) -> Result<TrophyReport> {
    let mut state = State::load(&ctx.dirs);
    let user_dir = state.user_dir.clone().ok_or(Error::NoUserDir)?;
    if !is_inside(path, &graphics_dir(&user_dir)) {
        return Err(Error::other(format!(
            "{} is not inside your graphics folder ({}), so the game would not read it. Install it as a pack instead and it is copied there.",
            path.display(),
            graphics_dir(&user_dir).display()
        )));
    }
    let report = setup_dir(ctx, path, 0.0, 100.0)?;
    if !same_dir(path, &default_dir(&user_dir)) && !state.trophy_dirs.iter().any(|dir| same_dir(dir, path)) {
        state.trophy_dirs.push(path.to_path_buf());
        state.save(&ctx.dirs)?;
    }
    Ok(report)
}

/// Puts a folder back as it was before `setup`: original image names and the
/// original `config.xml`. Images themselves are never removed.
pub fn undo(ctx: &Context<'_>, path: &Path) -> Result<TrophyUndoReport> {
    let report = undo_dir(ctx, path)?;
    let mut state = State::load(&ctx.dirs);
    let before = state.trophy_dirs.len();
    state.trophy_dirs.retain(|dir| !same_dir(dir, path));
    if state.trophy_dirs.len() != before {
        state.save(&ctx.dirs)?;
    }
    Ok(report)
}

fn describe(path: &Path, user_dir: Option<&Path>) -> TrophyFolder {
    let mut folder = TrophyFolder {
        path: path.to_path_buf(),
        state: TrophyState::Missing,
        trophies: 0,
        pending: 0,
        unmatched: 0,
        can_undo: false,
        is_default: user_dir.is_some_and(|dir| same_dir(&default_dir(dir), path)),
        in_graphics: user_dir.is_some_and(|dir| is_inside(path, &graphics_dir(dir))),
        bad_name: user_dir.is_some_and(|dir| has_bad_name(path, &graphics_dir(dir))),
    };
    if !path.is_dir() {
        return folder;
    }
    let scans = scan_tree(path);
    folder.trophies = scans.iter().map(DirScan::trophies).sum();
    folder.pending = scans.iter().map(|scan| scan.pending.len()).sum();
    folder.unmatched = scans.iter().map(|scan| scan.unmatched.len()).sum();
    folder.can_undo = scans.iter().any(|scan| scan.dir.join(RECORD).is_file());
    folder.state = if folder.trophies == 0 {
        TrophyState::Empty
    } else if scans.iter().any(DirScan::needs_work) {
        TrophyState::NeedsSetup
    } else {
        TrophyState::Ready
    };
    folder
}

fn canonical(path: &Path) -> PathBuf {
    fs::canonicalize(path).unwrap_or_else(|_| path.to_path_buf())
}

fn same_dir(a: &Path, b: &Path) -> bool {
    a == b || canonical(a) == canonical(b)
}

/// True when `path` is inside `graphics` and a folder on the way to it is
/// named `trophies`.
fn has_bad_name(path: &Path, graphics: &Path) -> bool {
    canonical(path).strip_prefix(canonical(graphics)).is_ok_and(|below| {
        below
            .components()
            .any(|part| part.as_os_str().to_string_lossy().eq_ignore_ascii_case(BAD_NAME))
    })
}

/// True when `path` is somewhere below `parent`, and not `parent` itself.
fn is_inside(path: &Path, parent: &Path) -> bool {
    let (path, parent) = (canonical(path), canonical(parent));
    path != parent && path.starts_with(&parent)
}

// ---------------------------------------------------------------------------
// Reading a folder.
// ---------------------------------------------------------------------------

/// What one folder holds and what setting it up would change. Only the
/// folder's own files are read, not its subfolders.
struct DirScan {
    dir: PathBuf,
    /// Competition ID to file name, for images already named `<id>_trophy`.
    done: BTreeMap<String, String>,
    /// Competition ID to file name, for images that need renaming.
    pending: BTreeMap<String, String>,
    /// Stems of images that match no competition.
    unmatched: BTreeSet<String>,
    /// Records of the existing config that belong to unmatched images. They
    /// are carried into the new config so those images keep working.
    kept: Vec<(String, String)>,
    has_config: bool,
    /// True when the existing config was written by this app.
    ours: bool,
    /// True when the existing config maps every trophy to the skin's key.
    config_ok: bool,
}

impl DirScan {
    fn trophies(&self) -> usize {
        self.done.len() + self.pending.len()
    }

    fn needs_work(&self) -> bool {
        self.trophies() > 0 && (!self.pending.is_empty() || !self.config_ok)
    }

    /// Every competition ID with an image, in numeric order.
    fn ids(&self) -> Vec<&str> {
        let mut ids: Vec<&str> = self.done.keys().chain(self.pending.keys()).map(String::as_str).collect();
        ids.sort_by(|a, b| a.len().cmp(&b.len()).then(a.cmp(b)));
        ids
    }
}

fn is_png(name: &str) -> bool {
    name.len() > 4 && name.is_char_boundary(name.len() - 4) && name[name.len() - 4..].eq_ignore_ascii_case(".png")
}

fn is_hidden(name: &str) -> bool {
    name.starts_with('.') || name == "__MACOSX"
}

/// A competition ID as the game writes it: digits with no leading zeros.
fn normalise_id(digits: &str) -> Option<String> {
    if digits.is_empty() || digits.len() > 18 || !digits.bytes().all(|b| b.is_ascii_digit()) {
        return None;
    }
    let trimmed = digits.trim_start_matches('0');
    Some(if trimmed.is_empty() { "0" } else { trimmed }.to_string())
}

/// The competition ID in a trophy mapping. Understands the usual
/// `.../comp/<id>/trophy` and the skin's own `.../comp/trophy<id>/logo`.
fn id_from_target(to: &str) -> Option<String> {
    let lower = to.to_ascii_lowercase().replace('\\', "/");
    let rest = &lower[lower.find("pictures/comp/")? + "pictures/comp/".len()..];
    let mut parts = rest.split('/');
    let first = parts.next()?;
    let second = parts.next().unwrap_or("");
    match first.strip_prefix("trophy") {
        Some(digits) => normalise_id(digits),
        None if second.starts_with("trophy") => normalise_id(first),
        None => None,
    }
}

/// Which competition an image is for. The pack's own config decides when it
/// lists the image; a file name that is an ID decides otherwise.
fn resolve(stem: &str, targets: &HashMap<&str, Vec<&str>>) -> Option<String> {
    match targets.get(stem) {
        Some(list) => list.iter().find_map(|to| id_from_target(to)),
        None => normalise_id(stem.strip_suffix(SUFFIX).unwrap_or(stem)),
    }
}

fn scan_dir(dir: &Path) -> DirScan {
    let text = fs::read(dir.join(CONFIG))
        .ok()
        .map(|bytes| String::from_utf8_lossy(&bytes).into_owned());
    let records = text.as_deref().map(parse_records).unwrap_or_default();
    let mut targets: HashMap<&str, Vec<&str>> = HashMap::new();
    for (from, to) in &records {
        targets.entry(from.as_str()).or_default().push(to.as_str());
    }

    let mut names: Vec<String> = fs::read_dir(dir)
        .map(|entries| {
            entries
                .flatten()
                .filter(|entry| entry.file_type().is_ok_and(|kind| kind.is_file()))
                .map(|entry| entry.file_name().to_string_lossy().into_owned())
                .filter(|name| is_png(name) && !is_hidden(name))
                .collect()
        })
        .unwrap_or_default();
    names.sort();

    let mut scan = DirScan {
        dir: dir.to_path_buf(),
        done: BTreeMap::new(),
        pending: BTreeMap::new(),
        unmatched: BTreeSet::new(),
        kept: Vec::new(),
        has_config: text.is_some(),
        ours: text.as_deref().is_some_and(|text| text.contains(MARKER)),
        config_ok: false,
    };
    for name in names {
        let stem = &name[..name.len() - 4];
        match resolve(stem, &targets) {
            Some(id) if stem == format!("{id}{SUFFIX}") => {
                scan.done.insert(id, name);
            }
            // Two images for one competition: the first is used.
            Some(id) if !scan.pending.contains_key(&id) => {
                scan.pending.insert(id, name);
            }
            _ => {
                scan.unmatched.insert(stem.to_string());
            }
        }
    }
    // A fresh image replaces one that was set up earlier, as when a newer
    // version of a pack is installed over an old one.
    for id in scan.pending.keys() {
        scan.done.remove(id);
    }

    let have: BTreeSet<(&str, &str)> = records.iter().map(|(from, to)| (from.as_str(), to.as_str())).collect();
    scan.config_ok = scan
        .ids()
        .iter()
        .all(|id| have.contains(&(format!("{id}{SUFFIX}").as_str(), trophy_key(id).as_str())));
    let mut seen = BTreeSet::new();
    for (from, to) in &records {
        if scan.unmatched.contains(from) && seen.insert((from, to)) {
            scan.kept.push((from.clone(), to.clone()));
        }
    }
    scan
}

/// The chosen folder and the folders below it, nearest first.
fn walk_dirs(root: &Path) -> Vec<PathBuf> {
    let mut dirs = vec![root.to_path_buf()];
    let mut level = vec![root.to_path_buf()];
    for _ in 0..MAX_DEPTH {
        let mut next = Vec::new();
        for dir in &level {
            let Ok(entries) = fs::read_dir(dir) else { continue };
            let mut children: Vec<PathBuf> = entries
                .flatten()
                .filter(|entry| entry.file_type().is_ok_and(|kind| kind.is_dir()))
                .filter(|entry| !is_hidden(&entry.file_name().to_string_lossy()))
                .map(|entry| entry.path())
                .collect();
            children.sort();
            next.extend(children);
        }
        dirs.extend(next.iter().cloned());
        level = next;
    }
    dirs
}

/// Scans of every folder under `root` that holds at least one trophy.
fn scan_tree(root: &Path) -> Vec<DirScan> {
    walk_dirs(root)
        .iter()
        .map(|dir| scan_dir(dir))
        .filter(|scan| scan.trophies() > 0)
        .collect()
}

// ---------------------------------------------------------------------------
// config.xml. The files are simple and machine written, so a small reader
// that only understands `<record from=".." to=".."/>` is enough.
// ---------------------------------------------------------------------------

/// Every `from`/`to` mapping in a config, in order. Comments are skipped.
fn parse_records(text: &str) -> Vec<(String, String)> {
    let mut records = Vec::new();
    let mut rest = text;
    while let Some(open) = rest.find('<') {
        rest = &rest[open..];
        if rest.starts_with("<!--") {
            match rest.find("-->") {
                Some(end) => {
                    rest = &rest[end + 3..];
                    continue;
                }
                None => break,
            }
        }
        let end = tag_end(rest);
        let tag = &rest[1..end];
        rest = &rest[(end + 1).min(rest.len())..];
        let Some(body) = tag.strip_prefix("record") else { continue };
        if !body.starts_with(|c: char| c.is_ascii_whitespace()) {
            continue;
        }
        let mut attributes = attributes(body);
        if let (Some(from), Some(to)) = (attributes.remove("from"), attributes.remove("to")) {
            records.push((from, to));
        }
    }
    records
}

/// Index of the `>` that closes the tag starting at the front of `text`.
fn tag_end(text: &str) -> usize {
    let mut quote = None;
    for (index, byte) in text.bytes().enumerate().skip(1) {
        match quote {
            Some(open) if byte == open => quote = None,
            Some(_) => {}
            None if byte == b'"' || byte == b'\'' => quote = Some(byte),
            None if byte == b'>' => return index,
            None => {}
        }
    }
    text.len()
}

fn attributes(body: &str) -> HashMap<&str, String> {
    let bytes = body.as_bytes();
    let mut found = HashMap::new();
    let mut i = 0;
    while i < bytes.len() {
        if bytes[i].is_ascii_whitespace() || bytes[i] == b'/' {
            i += 1;
            continue;
        }
        let start = i;
        while i < bytes.len() && !bytes[i].is_ascii_whitespace() && bytes[i] != b'=' {
            i += 1;
        }
        let name = &body[start..i];
        while i < bytes.len() && bytes[i].is_ascii_whitespace() {
            i += 1;
        }
        if i >= bytes.len() || bytes[i] != b'=' {
            continue;
        }
        i += 1;
        while i < bytes.len() && bytes[i].is_ascii_whitespace() {
            i += 1;
        }
        if i >= bytes.len() || (bytes[i] != b'"' && bytes[i] != b'\'') {
            continue;
        }
        let quote = bytes[i];
        i += 1;
        let value = i;
        while i < bytes.len() && bytes[i] != quote {
            i += 1;
        }
        found.insert(name, unescape(&body[value..i]));
        i += 1;
    }
    found
}

fn unescape(value: &str) -> String {
    value
        .replace("&lt;", "<")
        .replace("&gt;", ">")
        .replace("&quot;", "\"")
        .replace("&apos;", "'")
        .replace("&amp;", "&")
}

fn escape(value: &str) -> String {
    value
        .replace('&', "&amp;")
        .replace('<', "&lt;")
        .replace('>', "&gt;")
        .replace('"', "&quot;")
}

fn render_config(scan: &DirScan) -> String {
    let mut text = String::from("<?xml version='1.0' encoding='utf-8'?>\n<record>\n");
    text.push_str(&format!(
        "  <!-- Trophies for CTRL 27. {MARKER}, which keeps the original beside this file. -->\n"
    ));
    text.push_str("  <boolean id=\"preload\" value=\"false\" />\n  <boolean id=\"amap\" value=\"false\" />\n  <list id=\"maps\">\n");
    for id in scan.ids() {
        text.push_str(&format!("    <record from=\"{id}{SUFFIX}\" to=\"{}\" />\n", trophy_key(id)));
    }
    for (from, to) in &scan.kept {
        text.push_str(&format!("    <record from=\"{}\" to=\"{}\" />\n", escape(from), escape(to)));
    }
    text.push_str("  </list>\n</record>\n");
    text
}

// ---------------------------------------------------------------------------
// Setting a folder up, and undoing it.
// ---------------------------------------------------------------------------

/// Renames the images under `dir` and writes each folder's `config.xml`.
/// Running it again changes nothing. Progress fills `start` to `end`.
pub fn setup_dir(ctx: &Context<'_>, dir: &Path, start: f32, end: f32) -> Result<TrophyReport> {
    if !dir.is_dir() {
        return Err(Error::other(format!("{} is not a folder.", dir.display())));
    }
    let scans = scan_tree(dir);
    if scans.is_empty() {
        return Err(Error::other(format!(
            "No trophy images were found in {}. A trophy pack has PNG images named by competition ID, such as 11.png, or a config.xml that maps them to competitions.",
            dir.display()
        )));
    }
    let mut report = TrophyReport {
        path: dir.to_path_buf(),
        copied: 0,
        trophies: scans.iter().map(DirScan::trophies).sum(),
        renamed: 0,
        unmatched: scans.iter().map(|scan| scan.unmatched.len()).sum(),
    };
    let total: usize = scans.iter().map(|scan| scan.pending.len()).sum();
    // Not cancellable: a half renamed folder is safe to finish, not to leave.
    let mut meter = Meter::new(ctx, Step::Configuring, start, end, total as u64, false);
    for scan in scans.iter().filter(|scan| scan.needs_work()) {
        report.renamed += apply_dir(scan, &mut meter)?;
    }
    ctx.progress(Step::Configuring, "", end, false);
    ctx.log(format!(
        "Trophies set up in {}: {} trophies, {} renamed, {} not matched",
        dir.display(),
        report.trophies,
        report.renamed,
        report.unmatched
    ));
    Ok(report)
}

fn apply_dir(scan: &DirScan, meter: &mut Meter<'_, '_>) -> Result<usize> {
    let dir = &scan.dir;
    let config = dir.join(CONFIG);
    let mut record = Record::load(dir).unwrap_or_default();
    if scan.has_config && !scan.ours {
        // The pack's own config, or one edited by hand. Keep it.
        let backup = dir.join(CONFIG_BACKUP);
        fs::copy(&config, &backup).ctx(|| format!("Could not back up {}", config.display()))?;
        record.config = Some(ConfigOrigin::Backup);
    } else if !scan.has_config && record.config.is_none() {
        record.config = Some(ConfigOrigin::Created);
    }
    for (id, name) in &scan.pending {
        record.renamed.insert(format!("{id}{SUFFIX}.png"), name.clone());
    }
    // The record goes first, so a run that stops part way can still be undone.
    record.save(dir)?;

    for (id, name) in &scan.pending {
        let target = format!("{id}{SUFFIX}.png");
        util::rename_retry(&dir.join(name), &dir.join(&target))?;
        meter.add(1, &target);
    }
    util::write_atomic(&config, render_config(scan).as_bytes())?;
    Ok(scan.pending.len())
}

/// A name from the record file is only used when it is a plain file name.
fn plain_name(name: &str) -> bool {
    let mut parts = Path::new(name).components();
    matches!((parts.next(), parts.next()), (Some(Component::Normal(_)), None))
}

/// Puts back the original image names and configs under `dir`.
pub fn undo_dir(ctx: &Context<'_>, dir: &Path) -> Result<TrophyUndoReport> {
    let mut report = TrophyUndoReport {
        path: dir.to_path_buf(),
        renamed: 0,
        configs: 0,
    };
    let mut found = false;
    for folder in walk_dirs(dir) {
        let Some(record) = Record::load(&folder) else { continue };
        found = true;
        for (current, original) in &record.renamed {
            if !plain_name(current) || !plain_name(original) {
                continue;
            }
            let (from, to) = (folder.join(current), folder.join(original));
            if from.is_file() && !to.exists() {
                util::rename_retry(&from, &to)?;
                report.renamed += 1;
            }
        }
        let config = folder.join(CONFIG);
        let backup = folder.join(CONFIG_BACKUP);
        let ours = fs::read(&config).is_ok_and(|bytes| String::from_utf8_lossy(&bytes).contains(MARKER));
        match record.config {
            Some(ConfigOrigin::Backup) if backup.is_file() => {
                util::rename_retry(&backup, &config)?;
                report.configs += 1;
            }
            Some(ConfigOrigin::Created) if ours => {
                util::remove_file_retry(&config)?;
                report.configs += 1;
            }
            _ => {}
        }
        util::remove_file_retry(&folder.join(RECORD))?;
    }
    if !found {
        return Err(Error::other(format!(
            "There is nothing to undo in {}. CTRL Companion has not changed this folder.",
            dir.display()
        )));
    }
    ctx.log(format!(
        "Trophy setup undone in {}: {} images renamed back, {} configs restored",
        dir.display(),
        report.renamed,
        report.configs
    ));
    Ok(report)
}

// ---------------------------------------------------------------------------
// Installing a pack.
// ---------------------------------------------------------------------------

/// One file of a pack that is worth copying: an image or a `config.xml`.
struct PackFile {
    /// Path inside the pack.
    path: PathBuf,
    size: u64,
    /// Position in the archive, for a ZIP.
    index: usize,
    /// The file itself, for a folder.
    origin: PathBuf,
}

fn wanted(path: &Path) -> bool {
    let mut parts = path.components().peekable();
    while let Some(part) = parts.next() {
        let Component::Normal(name) = part else { return false };
        let name = name.to_string_lossy();
        if is_hidden(&name) {
            return false;
        }
        if parts.peek().is_none() {
            return is_png(&name) || name.eq_ignore_ascii_case(CONFIG);
        }
    }
    false
}

fn is_image(path: &Path) -> bool {
    path.file_name().is_some_and(|name| is_png(&name.to_string_lossy()))
}

/// Keeps the files under the folder that holds every image, with paths made
/// relative to it. Archives usually wrap a pack in a folder of its own, and
/// some hold other graphics beside the trophies.
fn trim_to_images(files: Vec<PackFile>) -> Vec<PackFile> {
    let mut root: Option<PathBuf> = None;
    for file in files.iter().filter(|file| is_image(&file.path)) {
        let parent = file.path.parent().unwrap_or(Path::new(""));
        root = Some(match root {
            None => parent.to_path_buf(),
            Some(root) => root
                .components()
                .zip(parent.components())
                .take_while(|(a, b)| a == b)
                .map(|(a, _)| a)
                .collect(),
        });
    }
    let Some(root) = root else { return Vec::new() };
    files
        .into_iter()
        .filter_map(|file| {
            let path = file.path.strip_prefix(&root).ok()?.to_path_buf();
            (path.components().count() <= MAX_DEPTH + 1).then_some(PackFile { path, ..file })
        })
        .collect()
}

fn list_folder(root: &Path) -> Vec<PackFile> {
    let mut files = Vec::new();
    let mut pending = vec![(root.to_path_buf(), 0usize)];
    while let Some((dir, depth)) = pending.pop() {
        let Ok(entries) = fs::read_dir(&dir) else { continue };
        for entry in entries.flatten() {
            let Ok(meta) = entry.metadata() else { continue };
            let path = entry.path();
            if meta.is_dir() {
                // Deeper than a set up folder is read, to allow for wrappers.
                if depth < MAX_DEPTH * 2 {
                    pending.push((path, depth + 1));
                }
            } else if let Ok(relative) = path.strip_prefix(root) {
                if wanted(relative) {
                    files.push(PackFile {
                        path: relative.to_path_buf(),
                        size: meta.len(),
                        index: 0,
                        origin: path.clone(),
                    });
                }
            }
        }
    }
    files.sort_by(|a, b| a.path.cmp(&b.path));
    files
}

fn bad_zip(source: &Path, error: impl std::fmt::Display) -> Error {
    Error::other(format!(
        "{} could not be read as a ZIP file ({error}). Extract it yourself, then choose the extracted folder.",
        util::file_name(source)
    ))
}

fn list_zip(source: &Path, archive: &mut zip::ZipArchive<File>) -> Result<Vec<PackFile>> {
    let mut files = Vec::new();
    for index in 0..archive.len() {
        let entry = archive.by_index_raw(index).map_err(|e| bad_zip(source, e))?;
        if entry.is_dir() {
            continue;
        }
        // `enclosed_name` rejects absolute paths and anything that climbs
        // out. Such an entry is skipped, not trusted.
        let Some(path) = entry.enclosed_name() else { continue };
        if wanted(&path) {
            files.push(PackFile {
                path,
                size: entry.size(),
                index,
                origin: PathBuf::new(),
            });
        }
    }
    Ok(files)
}

fn copy_stream(mut from: impl io::Read, to: &Path) -> Result<()> {
    if let Some(parent) = to.parent() {
        fs::create_dir_all(parent).ctx(|| format!("Could not create {}", parent.display()))?;
    }
    let mut file = File::create(to).ctx(|| format!("Could not create {}", to.display()))?;
    io::copy(&mut from, &mut file).ctx(|| format!("Could not write {}", to.display()))?;
    Ok(())
}

/// Copies a pack into `dest` and sets it up. The pack is copied to a staging
/// folder first, so cancelling or a bad pack leaves `dest` as it was.
pub fn install_into(ctx: &Context<'_>, source: &Path, dest: &Path) -> Result<TrophyReport> {
    let is_zip = source.is_file()
        && source
            .extension()
            .is_some_and(|extension| extension.eq_ignore_ascii_case("zip"));
    if !is_zip && !source.is_dir() {
        return Err(Error::other(format!(
            "{} is not a ZIP file or a folder. Extract other archive types yourself, then choose the extracted folder.",
            source.display()
        )));
    }
    if source.is_dir() {
        if same_dir(source, dest) {
            return setup_dir(ctx, dest, 0.0, 100.0);
        }
        if is_inside(dest, source) {
            return Err(Error::other(format!(
                "{} holds the folder trophies are installed to. Choose the trophy pack's own folder.",
                source.display()
            )));
        }
    }

    ctx.progress(Step::Copying, "", 0.0, true);
    let mut archive = match is_zip {
        true => {
            let file = File::open(source).ctx(|| format!("Could not open {}", source.display()))?;
            Some(zip::ZipArchive::new(file).map_err(|e| bad_zip(source, e))?)
        }
        false => None,
    };
    let files = trim_to_images(match &mut archive {
        Some(archive) => list_zip(source, archive)?,
        None => list_folder(source),
    });
    if files.is_empty() {
        return Err(Error::other(format!(
            "No PNG images were found in {}. Nothing was changed.",
            util::file_name(source)
        )));
    }

    let parent = dest
        .parent()
        .ok_or_else(|| Error::other("The trophy folder has no parent folder."))?;
    let staging = parent.join(STAGING);
    util::remove_dir_retry(&staging)?;
    fs::create_dir_all(&staging).ctx(|| format!("Could not create {}", staging.display()))?;

    let staged = (|| {
        let total = files.iter().map(|file| file.size).sum();
        let mut meter = Meter::new(ctx, Step::Copying, 0.0, 85.0, total, true);
        for file in &files {
            if ctx.cancelled() {
                return Err(Error::Cancelled);
            }
            let target = staging.join(&file.path);
            match &mut archive {
                Some(archive) => {
                    let entry = archive.by_index(file.index).map_err(|e| bad_zip(source, e))?;
                    copy_stream(entry, &target)?;
                }
                None => {
                    let from = &file.origin;
                    let reader = File::open(from).ctx(|| format!("Could not open {}", from.display()))?;
                    copy_stream(reader, &target)?;
                }
            }
            meter.add(file.size, &util::file_name(&file.path));
        }
        if scan_tree(&staging).is_empty() {
            return Err(Error::other(format!(
                "{} does not look like a trophy pack. Its images are not named by competition ID, such as 11.png, and no config.xml maps them to competitions. Nothing was changed.",
                util::file_name(source)
            )));
        }
        Ok(())
    })();
    if let Err(error) = staged {
        let _ = util::remove_dir_retry(&staging);
        return Err(error);
    }

    // From here the trophy folder changes, so there is no cancelling.
    ctx.progress(Step::Configuring, "", 85.0, false);
    for file in &files {
        let target = dest.join(&file.path);
        if let Some(folder) = target.parent() {
            fs::create_dir_all(folder).ctx(|| format!("Could not create {}", folder.display()))?;
        }
        util::rename_retry(&staging.join(&file.path), &target)?;
    }
    let _ = util::remove_dir_retry(&staging);
    ctx.log(format!(
        "Trophy pack {} copied to {} ({} files)",
        source.display(),
        dest.display(),
        files.len()
    ));

    let mut report = setup_dir(ctx, dest, 90.0, 100.0)?;
    report.copied = files.len();
    Ok(report)
}

#[cfg(test)]
mod tests {
    use std::io::Write;
    use std::sync::atomic::{AtomicBool, Ordering};

    use tempfile::TempDir;

    use super::*;
    use crate::paths::AppDirs;
    use crate::report::{Reporter, Silent};
    use crate::Platform;

    fn ctx<'a>(temp: &TempDir, reporter: &'a dyn Reporter) -> Context<'a> {
        Context::new(AppDirs::at(temp.path().join("app")), Platform::Win, "0.1.0", reporter)
    }

    /// A folder laid out like the sortitoutsi megapack: images named by ID,
    /// a config that maps them the usual way, and a subfolder of defaults.
    fn megapack(root: &Path) {
        fs::create_dir_all(root.join("default")).unwrap();
        for id in ["11", "98", "1001959"] {
            fs::write(root.join(format!("{id}.png")), format!("trophy {id}")).unwrap();
        }
        fs::write(
            root.join(CONFIG),
            "<record>\n<boolean id=\"preload\" value=\"false\"/>\n<list id=\"maps\">\n\
             <record from=\"11\" to=\"graphics/pictures/comp/11/trophy\"/>\n\
             <record from=\"98\" to=\"graphics/pictures/comp/98/trophy\"/>\n\
             <record from=\"1001959\" to=\"graphics/pictures/comp/1001959/trophy\"/>\n</list>\n</record>\n",
        )
        .unwrap();
        fs::write(root.join("default/national cup 1.png"), "default").unwrap();
        fs::write(
            root.join("default").join(CONFIG),
            "<record><list id=\"maps\"><record from=\"national cup 1\" to=\"graphics/pictures/comp/trophy/8\"/></list></record>",
        )
        .unwrap();
    }

    fn names(dir: &Path) -> Vec<String> {
        let mut names: Vec<String> = fs::read_dir(dir)
            .unwrap()
            .flatten()
            .map(|entry| entry.file_name().to_string_lossy().into_owned())
            .collect();
        names.sort();
        names
    }

    fn zip_of(path: &Path, files: &[(&str, &str)]) {
        let mut writer = zip::ZipWriter::new(File::create(path).unwrap());
        let options = zip::write::SimpleFileOptions::default().compression_method(zip::CompressionMethod::Deflated);
        for (name, body) in files {
            writer.start_file(*name, options).unwrap();
            writer.write_all(body.as_bytes()).unwrap();
        }
        writer.finish().unwrap();
    }

    #[test]
    fn reads_records_in_either_style() {
        let text = "<record>\n<!-- <record from=\"no\" to=\"no\"/> -->\n<list id='maps'>\n\
                    <record from=\"11\" to=\"graphics/pictures/comp/11/trophy\"/>\n\
                    <record to='a &amp; b' from='FA Cup' />\n</list></record>";
        assert_eq!(
            parse_records(text),
            vec![
                ("11".to_string(), "graphics/pictures/comp/11/trophy".to_string()),
                ("FA Cup".to_string(), "a & b".to_string()),
            ]
        );
    }

    #[test]
    fn finds_the_competition_in_a_mapping() {
        assert_eq!(id_from_target("graphics/pictures/comp/11/trophy").as_deref(), Some("11"));
        assert_eq!(id_from_target("graphics/pictures/comp/trophy11/logo").as_deref(), Some("11"));
        // A competition logo and the game's default trophies are not trophies of a competition.
        assert_eq!(id_from_target("graphics/pictures/comp/11/logo"), None);
        assert_eq!(id_from_target("graphics/pictures/comp/trophy/8"), None);
        assert_eq!(id_from_target("graphics/pictures/club/11/logo"), None);
    }

    #[test]
    fn sets_up_a_megapack_folder_and_undoes_it() {
        let temp = tempfile::tempdir().unwrap();
        let ctx = ctx(&temp, &Silent);
        let dir = temp.path().join("trophy");
        megapack(&dir);
        let original = fs::read_to_string(dir.join(CONFIG)).unwrap();

        let report = setup_dir(&ctx, &dir, 0.0, 100.0).unwrap();
        assert_eq!((report.trophies, report.renamed, report.unmatched), (3, 3, 0));
        assert!(dir.join("11_trophy.png").is_file());
        assert!(!dir.join("11.png").exists());
        let config = fs::read_to_string(dir.join(CONFIG)).unwrap();
        assert!(config.contains("<record from=\"11_trophy\" to=\"graphics/pictures/comp/trophy11/logo\" />"));
        assert!(!config.contains("comp/11/trophy"));
        // IDs are listed in numeric order.
        assert!(config.find("98_trophy").unwrap() < config.find("1001959_trophy").unwrap());
        // The subfolder of default trophies is not a competition pack.
        assert_eq!(names(&dir.join("default")), vec![CONFIG, "national cup 1.png"]);

        let folder = describe(&dir, None);
        assert_eq!((folder.state, folder.trophies, folder.pending), (TrophyState::Ready, 3, 0));
        assert!(folder.can_undo);

        // A second run finds nothing to do and keeps the original backup.
        let again = setup_dir(&ctx, &dir, 0.0, 100.0).unwrap();
        assert_eq!((again.trophies, again.renamed), (3, 0));
        assert_eq!(fs::read_to_string(dir.join(CONFIG_BACKUP)).unwrap(), original);

        let undone = undo_dir(&ctx, &dir).unwrap();
        assert_eq!((undone.renamed, undone.configs), (3, 1));
        assert_eq!(names(&dir), vec!["1001959.png", "11.png", "98.png", CONFIG, "default"]);
        assert_eq!(fs::read_to_string(dir.join(CONFIG)).unwrap(), original);
        assert!(undo_dir(&ctx, &dir).is_err());
    }

    #[test]
    fn uses_the_pack_config_for_named_images() {
        let temp = tempfile::tempdir().unwrap();
        let ctx = ctx(&temp, &Silent);
        let dir = temp.path().join("pack");
        fs::create_dir_all(&dir).unwrap();
        for name in ["FA Cup.png", "poster.png", "club.png", "7.png"] {
            fs::write(dir.join(name), name).unwrap();
        }
        fs::write(
            dir.join(CONFIG),
            "<record><list id=\"maps\">\
             <record from=\"FA Cup\" to=\"graphics/pictures/comp/12/trophy\"/>\
             <record from=\"club\" to=\"graphics/pictures/club/7/logo\"/>\
             </list></record>",
        )
        .unwrap();

        let report = setup_dir(&ctx, &dir, 0.0, 100.0).unwrap();
        assert_eq!((report.trophies, report.renamed, report.unmatched), (2, 2, 2));
        assert_eq!(fs::read_to_string(dir.join("12_trophy.png")).unwrap(), "FA Cup.png");
        assert!(dir.join("7_trophy.png").is_file());
        // An image mapped to something else keeps its name and its mapping.
        assert!(dir.join("club.png").is_file());
        let config = fs::read_to_string(dir.join(CONFIG)).unwrap();
        assert!(config.contains("<record from=\"club\" to=\"graphics/pictures/club/7/logo\" />"));

        undo_dir(&ctx, &dir).unwrap();
        assert!(dir.join("FA Cup.png").is_file());
    }

    #[test]
    fn folder_without_a_config_gets_one_and_loses_it_on_undo() {
        let temp = tempfile::tempdir().unwrap();
        let ctx = ctx(&temp, &Silent);
        let dir = temp.path().join("images");
        fs::create_dir_all(&dir).unwrap();
        fs::write(dir.join("0011.PNG"), "x").unwrap();

        assert_eq!(describe(&dir, None).state, TrophyState::NeedsSetup);
        setup_dir(&ctx, &dir, 0.0, 100.0).unwrap();
        assert!(dir.join("11_trophy.png").is_file());
        undo_dir(&ctx, &dir).unwrap();
        assert_eq!(names(&dir), vec!["0011.PNG"]);
    }

    #[test]
    fn installs_a_zip_and_updates_over_it() {
        let temp = tempfile::tempdir().unwrap();
        let ctx = ctx(&temp, &Silent);
        let dest = temp.path().join("user/graphics/trophy");
        let config = "<record><list id=\"maps\"><record from=\"11\" to=\"graphics/pictures/comp/11/trophy\"/>\
                      <record from=\"12\" to=\"graphics/pictures/comp/12/trophy\"/></list></record>";
        let pack = temp.path().join("pack.zip");
        zip_of(
            &pack,
            &[
                ("Megapack 2026/11.png", "old 11"),
                ("Megapack 2026/12.png", "old 12"),
                ("Megapack 2026/config.xml", config),
                ("Megapack 2026/readme.txt", "not copied"),
                ("__MACOSX/Megapack 2026/._11.png", "junk"),
                ("../escape.png", "unsafe"),
            ],
        );

        let report = install_into(&ctx, &pack, &dest).unwrap();
        assert_eq!((report.copied, report.trophies, report.renamed), (3, 2, 2));
        assert_eq!(names(&dest), vec!["11_trophy.png", "12_trophy.png", CONFIG, CONFIG_BACKUP, RECORD]);
        assert!(!dest.parent().unwrap().join(STAGING).exists());
        assert!(!temp.path().join("user/escape.png").exists());

        // A newer pack: one image changed, one dropped, one added.
        let newer = temp.path().join("newer.zip");
        zip_of(
            &newer,
            &[("11.png", "new 11"), ("13.png", "new 13"), ("config.xml", "<record><list id=\"maps\"/></record>")],
        );
        let report = install_into(&ctx, &newer, &dest).unwrap();
        assert_eq!((report.trophies, report.renamed), (3, 2));
        assert_eq!(fs::read_to_string(dest.join("11_trophy.png")).unwrap(), "new 11");
        assert_eq!(fs::read_to_string(dest.join("12_trophy.png")).unwrap(), "old 12");
        assert!(!dest.join("11.png").exists());
        let written = fs::read_to_string(dest.join(CONFIG)).unwrap();
        for id in ["11", "12", "13"] {
            assert!(written.contains(&format!("from=\"{id}_trophy\"")));
        }
    }

    #[test]
    fn installs_from_a_folder_that_wraps_the_images() {
        let temp = tempfile::tempdir().unwrap();
        let ctx = ctx(&temp, &Silent);
        let source = temp.path().join("download");
        megapack(&source.join("ms_trophies/images"));
        fs::write(source.join("ms_trophies").join(CONFIG), "<record/>").unwrap();
        let dest = temp.path().join("user/graphics/trophy");

        let report = install_into(&ctx, &source, &dest).unwrap();
        assert_eq!((report.trophies, report.renamed), (3, 3));
        assert!(dest.join("11_trophy.png").is_file());
        assert!(dest.join("default/national cup 1.png").is_file());
        // The source is copied, never changed.
        assert!(source.join("ms_trophies/images/11.png").is_file());
    }

    #[test]
    fn refuses_a_pack_that_is_not_trophies() {
        let temp = tempfile::tempdir().unwrap();
        let ctx = ctx(&temp, &Silent);
        let dest = temp.path().join("user/graphics/trophy");
        megapack(&dest);
        let before = names(&dest);
        let pack = temp.path().join("logos.zip");
        zip_of(
            &pack,
            &[
                ("11.png", "logo"),
                ("config.xml", "<record><list id=\"maps\"><record from=\"11\" to=\"graphics/pictures/comp/11/logo\"/></list></record>"),
            ],
        );
        assert!(install_into(&ctx, &pack, &dest).is_err());
        assert!(install_into(&ctx, &temp.path().join("pack.rar"), &dest).is_err());
        assert_eq!(names(&dest), before);
        assert!(!dest.parent().unwrap().join(STAGING).exists());
    }

    struct CancelAtOnce(AtomicBool);

    impl Reporter for CancelAtOnce {
        fn cancelled(&self) -> bool {
            self.0.load(Ordering::SeqCst)
        }
    }

    #[test]
    fn cancelling_a_copy_changes_nothing() {
        let temp = tempfile::tempdir().unwrap();
        let reporter = CancelAtOnce(AtomicBool::new(true));
        let ctx = ctx(&temp, &reporter);
        let source = temp.path().join("pack");
        megapack(&source);
        let dest = temp.path().join("user/graphics/trophy");

        assert!(matches!(install_into(&ctx, &source, &dest), Err(Error::Cancelled)));
        assert!(!dest.exists());
        assert!(!dest.parent().unwrap().join(STAGING).exists());
    }

    #[test]
    fn remembers_folders_inside_graphics_only() {
        let temp = tempfile::tempdir().unwrap();
        let ctx = ctx(&temp, &Silent);
        let user = temp.path().join("user");
        let other = user.join("graphics/cups");
        megapack(&other);
        let outside = temp.path().join("elsewhere");
        megapack(&outside);
        let mut state = State::default();
        state.user_dir = Some(user.clone());
        state.save(&ctx.dirs).unwrap();

        assert!(setup(&ctx, &outside).is_err());
        assert!(outside.join("11.png").is_file());

        setup(&ctx, &other).unwrap();
        let status = status(&ctx);
        assert_eq!(status.default_dir.as_deref(), Some(default_dir(&user).as_path()));
        assert_eq!(status.folders.len(), 2);
        assert_eq!((status.folders[0].state, status.folders[0].is_default), (TrophyState::Missing, true));
        assert_eq!((status.folders[1].state, status.folders[1].in_graphics), (TrophyState::Ready, true));

        undo(&ctx, &other).unwrap();
        assert_eq!(super::status(&ctx).folders.len(), 1);

        // A folder named `trophies` is listed unasked, and flagged.
        megapack(&user.join("graphics/Trophies"));
        let status = super::status(&ctx);
        assert_eq!(status.folders.len(), 2);
        assert!(status.folders[1].bad_name && !status.folders[0].bad_name);
        assert!(inspect(&ctx, &user.join("graphics/Trophies/default")).bad_name);
        assert!(!inspect(&ctx, &outside).bad_name);
    }
}
