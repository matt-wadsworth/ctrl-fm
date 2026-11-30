//! Reading the installed game's version and comparing it with the builds a
//! skin release supports.
//!
//! The version is read from the game's own files, so it works the same for
//! Steam, Epic and Game Pass. The files hold `27.1.1.2511875`; the app uses
//! the first three parts, `27.1.1`, which is what the game shows and what
//! changes when an update matters to the skin. Two places hold it:
//!
//! 1. `globalgamemanagers` in the game's data folder, as the player's bundle
//!    version. It is a plain file the skin never patches.
//! 2. `globalobjects_assets_all.bundle`, under the key `short version`. Used
//!    when the first is unreadable.
//!
//! Hashes still decide what the app may replace. The version explains
//! what the hashes mean to the person looking at the screen.

use std::cmp::Ordering;
use std::fs;
use std::path::{Path, PathBuf};

use serde::Serialize;

const MANAGERS_FILE: &str = "globalgamemanagers";
const GLOBAL_OBJECTS_BUNDLE: &str = "globalobjects_assets_all.bundle";
const VERSION_KEY: &[u8] = b"short version";
/// Neither file is anywhere near this size. Anything larger is not read.
const MAX_BYTES: u64 = 64 * 1024 * 1024;

/// How the installed game relates to the builds a skin release supports.
#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub enum Compatibility {
    /// The game is one of the builds the release was made for.
    Supported,
    /// The game is newer than every supported build.
    Newer,
    /// The game is older than every supported build.
    Older,
    /// The game sits between supported builds without being one of them.
    Untested,
    /// The version could not be read, or the release lists no builds.
    Unknown,
}

/// The data folder for a bundle folder: three levels up from
/// `StreamingAssets/aa/<platform>`.
fn data_dir(bundle_dir: &Path) -> Option<PathBuf> {
    bundle_dir.ancestors().nth(3).map(Path::to_path_buf)
}

/// The installed game's version as people know it, such as `27.1.1`, or
/// `None` when it cannot be read.
pub fn read(bundle_dir: &Path) -> Option<String> {
    read_full(bundle_dir).map(|version| short(&version))
}

/// The first three parts of a version: `27.1.1.2511875` becomes `27.1.1`.
pub fn short(version: &str) -> String {
    version.split('.').take(3).collect::<Vec<_>>().join(".")
}

/// The version exactly as the game files hold it, build number included.
pub fn read_full(bundle_dir: &Path) -> Option<String> {
    let from_managers = data_dir(bundle_dir)
        .and_then(|dir| read_capped(&dir.join(MANAGERS_FILE)))
        .and_then(|bytes| version_in_managers(&bytes));
    from_managers.or_else(|| {
        read_capped(&bundle_dir.join(GLOBAL_OBJECTS_BUNDLE)).and_then(|bytes| version_in_bundle(&bytes))
    })
}

fn read_capped(path: &Path) -> Option<Vec<u8>> {
    let meta = fs::metadata(path).ok()?;
    if !meta.is_file() || meta.len() > MAX_BYTES {
        return None;
    }
    fs::read(path).ok()
}

/// True for a dotted number with at least three parts, such as `27.1.1` or
/// `27.1.1.2511875`.
fn is_version(text: &[u8]) -> bool {
    if text.len() < 5 || text.len() > 40 {
        return false;
    }
    let mut parts = 0;
    for part in text.split(|b| *b == b'.') {
        if part.is_empty() || part.len() > 10 || !part.iter().all(u8::is_ascii_digit) {
            return false;
        }
        parts += 1;
    }
    parts >= 3
}

fn u32_le(bytes: &[u8], at: usize) -> Option<usize> {
    let slice = bytes.get(at..at.checked_add(4)?)?;
    Some(u32::from_le_bytes(slice.try_into().ok()?) as usize)
}

/// A Unity serialised string: a little-endian length, then the bytes.
fn string_at(bytes: &[u8], at: usize) -> Option<&[u8]> {
    let len = u32_le(bytes, at)?;
    bytes.get(at + 4..(at + 4).checked_add(len)?)
}

/// Finds the player's bundle version in `globalgamemanagers`: the first
/// length-prefixed string that is a version. Unity's own version, such as
/// `6000.3.18f1`, carries a letter and never qualifies.
pub fn version_in_managers(bytes: &[u8]) -> Option<String> {
    let mut at = 4;
    while at < bytes.len() {
        if !bytes[at].is_ascii_digit() {
            at += 1;
            continue;
        }
        let end = bytes[at..]
            .iter()
            .position(|b| !(b.is_ascii_digit() || *b == b'.'))
            .map_or(bytes.len(), |n| at + n);
        let text = &bytes[at..end];
        if is_version(text) && u32_le(bytes, at - 4) == Some(text.len()) {
            return String::from_utf8(text.to_vec()).ok();
        }
        at = end;
    }
    None
}

/// Finds the value stored under `short version` in the global objects bundle.
pub fn version_in_bundle(bytes: &[u8]) -> Option<String> {
    let data = unityfs_data(bytes)?;
    let mut from = 0;
    while let Some(found) = find(&data[from..], VERSION_KEY) {
        let key_at = from + found;
        from = key_at + VERSION_KEY.len();
        // The key must be a whole string, not part of a longer one.
        if key_at < 4 || u32_le(&data, key_at - 4) != Some(VERSION_KEY.len()) {
            continue;
        }
        // Strings are padded to four bytes. The value follows the key.
        let value_at = (from + 3) & !3;
        if let Some(value) = string_at(&data, value_at).filter(|value| is_version(value)) {
            return String::from_utf8(value.to_vec()).ok();
        }
    }
    None
}

fn find(haystack: &[u8], needle: &[u8]) -> Option<usize> {
    haystack.windows(needle.len()).position(|window| window == needle)
}

/// Cursor over the big-endian header of a UnityFS file.
struct Reader<'a> {
    bytes: &'a [u8],
    at: usize,
}

impl<'a> Reader<'a> {
    fn take(&mut self, len: usize) -> Option<&'a [u8]> {
        let slice = self.bytes.get(self.at..self.at.checked_add(len)?)?;
        self.at += len;
        Some(slice)
    }

    fn u16(&mut self) -> Option<u16> {
        Some(u16::from_be_bytes(self.take(2)?.try_into().ok()?))
    }

    fn u32(&mut self) -> Option<u32> {
        Some(u32::from_be_bytes(self.take(4)?.try_into().ok()?))
    }

    fn u64(&mut self) -> Option<u64> {
        Some(u64::from_be_bytes(self.take(8)?.try_into().ok()?))
    }

    fn cstr(&mut self) -> Option<&'a [u8]> {
        let len = self.bytes.get(self.at..)?.iter().position(|b| *b == 0)?;
        let text = self.take(len)?;
        self.at += 1;
        Some(text)
    }

    fn align(&mut self, to: usize) {
        self.at = self.at.div_ceil(to) * to;
    }
}

const COMPRESSION_MASK: u32 = 0x3f;
const BLOCKS_INFO_AT_END: u32 = 0x80;
const BLOCKS_INFO_PADDED: u32 = 0x200;

fn unpack(packed: &[u8], unpacked: usize, compression: u32) -> Option<Vec<u8>> {
    match compression {
        0 => (packed.len() == unpacked).then(|| packed.to_vec()),
        // LZ4 and LZ4HC share one block format.
        2 | 3 => lz4_block(packed, unpacked),
        // LZMA and anything newer is not read.
        _ => None,
    }
}

/// The unpacked contents of a UnityFS bundle: every data block, in order.
fn unityfs_data(bytes: &[u8]) -> Option<Vec<u8>> {
    let mut reader = Reader { bytes, at: 0 };
    if reader.cstr()? != b"UnityFS" {
        return None;
    }
    let format = reader.u32()?;
    reader.cstr()?;
    reader.cstr()?;
    reader.u64()?;
    let packed_info = reader.u32()? as usize;
    let unpacked_info = reader.u32()? as usize;
    let flags = reader.u32()?;
    if format >= 7 {
        reader.align(16);
    }
    if unpacked_info as u64 > MAX_BYTES {
        return None;
    }
    let info_bytes = if flags & BLOCKS_INFO_AT_END != 0 {
        bytes.get(bytes.len().checked_sub(packed_info)?..)?
    } else {
        reader.take(packed_info)?
    };
    let info = unpack(info_bytes, unpacked_info, flags & COMPRESSION_MASK)?;
    if flags & BLOCKS_INFO_PADDED != 0 {
        reader.align(16);
    }

    let mut blocks = Reader { bytes: &info, at: 16 };
    let count = blocks.u32()?;
    let mut data = Vec::new();
    for _ in 0..count {
        let unpacked = blocks.u32()? as usize;
        let packed = blocks.u32()? as usize;
        let block_flags = blocks.u16()? as u32;
        if (data.len() + unpacked) as u64 > MAX_BYTES {
            return None;
        }
        data.extend(unpack(reader.take(packed)?, unpacked, block_flags & COMPRESSION_MASK)?);
    }
    Some(data)
}

/// Decodes one LZ4 block. Returns `None` on anything malformed or on a
/// result that is not exactly `expected` bytes.
fn lz4_block(src: &[u8], expected: usize) -> Option<Vec<u8>> {
    fn length(src: &[u8], at: &mut usize, nibble: usize) -> Option<usize> {
        let mut len = nibble;
        if nibble == 15 {
            loop {
                let byte = *src.get(*at)? as usize;
                *at += 1;
                len += byte;
                if byte != 255 {
                    break;
                }
            }
        }
        Some(len)
    }

    let mut out = Vec::with_capacity(expected);
    let mut at = 0;
    while at < src.len() {
        let token = src[at] as usize;
        at += 1;
        let literals = length(src, &mut at, token >> 4)?;
        out.extend_from_slice(src.get(at..at.checked_add(literals)?)?);
        at += literals;
        if at >= src.len() {
            break;
        }
        let offset = u16::from_le_bytes(src.get(at..at + 2)?.try_into().ok()?) as usize;
        at += 2;
        let matched = length(src, &mut at, token & 15)? + 4;
        if offset == 0 || offset > out.len() || out.len() + matched > expected {
            return None;
        }
        let start = out.len() - offset;
        for i in 0..matched {
            out.push(out[start + i]);
        }
    }
    (out.len() == expected).then_some(out)
}

fn parts(version: &str) -> Option<Vec<u64>> {
    let parts: Option<Vec<u64>> = version.trim().split('.').map(|part| part.parse().ok()).collect();
    parts.filter(|parts| !parts.is_empty())
}

/// Compares the game with one supported build, looking only at as many parts
/// as the build names. A build listed as `27.1.1` covers every `27.1.1.x`.
fn against(game: &[u64], build: &[u64]) -> Ordering {
    for (index, wanted) in build.iter().enumerate() {
        match game.get(index).copied().unwrap_or(0).cmp(wanted) {
            Ordering::Equal => {}
            other => return other,
        }
    }
    Ordering::Equal
}

/// True when `build`, as listed in a manifest, covers the game version.
pub fn covers(build: &str, game: &str) -> bool {
    match (parts(build), parts(game)) {
        (Some(build), Some(game)) => against(&game, &build) == Ordering::Equal,
        _ => build.trim() == game.trim(),
    }
}

pub fn compatibility(game: Option<&str>, supported: &[String]) -> Compatibility {
    let Some(game) = game else {
        return Compatibility::Unknown;
    };
    if supported.iter().any(|build| covers(build, game)) {
        return Compatibility::Supported;
    }
    let Some(game) = parts(game) else {
        return Compatibility::Unknown;
    };
    let orders: Vec<Ordering> = supported
        .iter()
        .filter_map(|build| parts(build))
        .map(|build| against(&game, &build))
        .collect();
    if orders.is_empty() {
        Compatibility::Unknown
    } else if orders.iter().all(|order| *order == Ordering::Greater) {
        Compatibility::Newer
    } else if orders.iter().all(|order| *order == Ordering::Less) {
        Compatibility::Older
    } else {
        Compatibility::Untested
    }
}

/// Test helpers that write the two files the version is read from. Public so
/// the end-to-end tests can build a game folder with a version.
pub mod fixture {
    /// A stand-in for `globalgamemanagers` holding this bundle version.
    pub fn managers(version: &str) -> Vec<u8> {
        let mut bytes = b"\0\0\0\0\0\0\0\x166000.3.18f1-custom\0".to_vec();
        bytes.resize(64, 0);
        for text in ["1.0", "1.0", version] {
            bytes.extend((text.len() as u32).to_le_bytes());
            bytes.extend(text.as_bytes());
            bytes.resize(bytes.len().div_ceil(4) * 4, 0);
        }
        bytes.extend([1, 0, 0, 0, 1, 0, 0, 0]);
        bytes
    }

    /// A stand-in for the global objects bundle: a UnityFS file with one LZ4
    /// block that holds `short version` and its value.
    pub fn bundle(version: &str) -> Vec<u8> {
        let mut data = vec![7u8; 40];
        for text in ["Navigation/Click", "short version", version] {
            data.extend((text.len() as u32).to_le_bytes());
            data.extend(text.as_bytes());
            data.resize(data.len().div_ceil(4) * 4, 0);
        }
        let packed = lz4_literals(&data);

        let mut info = vec![0u8; 16];
        info.extend(1u32.to_be_bytes());
        info.extend((data.len() as u32).to_be_bytes());
        info.extend((packed.len() as u32).to_be_bytes());
        info.extend(3u16.to_be_bytes());
        info.extend(0u32.to_be_bytes());
        let packed_info = lz4_literals(&info);

        let mut out = b"UnityFS\0".to_vec();
        out.extend(8u32.to_be_bytes());
        out.extend(b"5.x.x\06000.3.18f1-custom\0");
        out.extend(0u64.to_be_bytes());
        out.extend((packed_info.len() as u32).to_be_bytes());
        out.extend((info.len() as u32).to_be_bytes());
        out.extend(0x243u32.to_be_bytes());
        out.resize(out.len().div_ceil(16) * 16, 0);
        out.extend(packed_info);
        out.resize(out.len().div_ceil(16) * 16, 0);
        out.extend(packed);
        out
    }

    /// Encodes bytes as one LZ4 block made only of literals.
    fn lz4_literals(data: &[u8]) -> Vec<u8> {
        let mut out = Vec::new();
        if data.len() < 15 {
            out.push((data.len() as u8) << 4);
        } else {
            out.push(0xf0);
            let mut rest = data.len() - 15;
            while rest >= 255 {
                out.push(255);
                rest -= 255;
            }
            out.push(rest as u8);
        }
        out.extend(data);
        out
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn builds(list: &[&str]) -> Vec<String> {
        list.iter().map(|b| b.to_string()).collect()
    }

    #[test]
    fn reads_version_from_managers() {
        let bytes = fixture::managers("27.1.1.2511875");
        assert_eq!(version_in_managers(&bytes).as_deref(), Some("27.1.1.2511875"));
        // The Unity version and the short "1.0" strings are never taken.
        assert_eq!(version_in_managers(&fixture::managers("custom")), None);
        assert_eq!(version_in_managers(b""), None);
        assert_eq!(version_in_managers(b"27.1.1.2511875"), None);
    }

    #[test]
    fn reads_version_from_bundle() {
        let bytes = fixture::bundle("27.1.1.2511875");
        assert_eq!(version_in_bundle(&bytes).as_deref(), Some("27.1.1.2511875"));
        assert_eq!(version_in_bundle(&bytes[..bytes.len() - 9]), None);
        assert_eq!(version_in_bundle(b"UnityFS\0"), None);
        assert_eq!(version_in_bundle(b"not a bundle"), None);
    }

    #[test]
    fn lz4_copies_matches() {
        // Literals "abc", then a nine byte overlapping match at offset 3.
        let block = [0x35, b'a', b'b', b'c', 3, 0];
        assert_eq!(lz4_block(&block, 12).as_deref(), Some(&b"abcabcabcabc"[..]));
        assert_eq!(lz4_block(&block, 11), None);
        assert_eq!(lz4_block(&[0x05, 9, 0], 9), None);
    }

    #[test]
    fn falls_back_to_the_bundle() {
        let temp = tempfile::tempdir().unwrap();
        let bundle_dir = temp.path().join("fm_Data/StreamingAssets/aa/StandaloneWindows64");
        fs::create_dir_all(&bundle_dir).unwrap();
        assert_eq!(read(&bundle_dir), None);
        fs::write(bundle_dir.join(GLOBAL_OBJECTS_BUNDLE), fixture::bundle("27.1.0.100")).unwrap();
        assert_eq!(read(&bundle_dir).as_deref(), Some("27.1.0"));
        assert_eq!(read_full(&bundle_dir).as_deref(), Some("27.1.0.100"));
        fs::write(temp.path().join("fm_Data").join(MANAGERS_FILE), fixture::managers("27.1.1.200")).unwrap();
        assert_eq!(read(&bundle_dir).as_deref(), Some("27.1.1"));
    }

    #[test]
    fn compares_with_supported_builds() {
        use Compatibility::*;
        let one = builds(&["27.1.1.2511875"]);
        assert_eq!(compatibility(Some("27.1.1.2511875"), &one), Supported);
        assert_eq!(compatibility(Some("27.1.1.2511900"), &one), Newer);
        assert_eq!(compatibility(Some("27.2.0.1"), &one), Newer);
        assert_eq!(compatibility(Some("27.1.0.2600000"), &one), Older);
        assert_eq!(compatibility(None, &one), Unknown);
        assert_eq!(compatibility(Some("27.1.1.2511875"), &[]), Unknown);

        // A shorter build covers every version that starts with it.
        let short = builds(&["27.1.1"]);
        assert_eq!(compatibility(Some("27.1.1.2511875"), &short), Supported);
        assert_eq!(compatibility(Some("27.1.2.1"), &short), Newer);

        let two = builds(&["27.1.0", "27.1.2"]);
        assert_eq!(compatibility(Some("27.1.1.5"), &two), Untested);
        assert_eq!(compatibility(Some("27.1.2.9"), &two), Supported);
        assert_eq!(compatibility(Some("27.0.9.9"), &two), Older);
    }
}
