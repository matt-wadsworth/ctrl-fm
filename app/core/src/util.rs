use std::fs::{self, File};
use std::io::{Read, Write};
use std::path::{Path, PathBuf};
use std::time::{Duration, SystemTime, UNIX_EPOCH};

use sha2::{Digest, Sha256};

use crate::error::{Error, IoContext, Result};

const CHUNK: usize = 1024 * 1024;

pub fn is_sha256(value: &str) -> bool {
    value.len() == 64 && value.bytes().all(|b| b.is_ascii_digit() || (b'a'..=b'f').contains(&b))
}

pub fn sha256_bytes(bytes: &[u8]) -> String {
    hex::encode(Sha256::digest(bytes))
}

/// SHA-256 of a file. `on_bytes` is called with the size of each chunk read.
pub fn sha256_file(path: &Path, on_bytes: impl FnMut(u64)) -> Result<String> {
    sha256_file_cancellable(path, on_bytes, || false)
}

pub(crate) fn sha256_file_cancellable(
    path: &Path,
    mut on_bytes: impl FnMut(u64),
    cancelled: impl Fn() -> bool,
) -> Result<String> {
    let mut file = File::open(path).ctx(|| format!("Could not open {}", path.display()))?;
    let mut hasher = Sha256::new();
    let mut buffer = vec![0u8; CHUNK];
    loop {
        if cancelled() {
            return Err(Error::Cancelled);
        }
        let read = file
            .read(&mut buffer)
            .ctx(|| format!("Could not read {}", path.display()))?;
        if read == 0 {
            break;
        }
        hasher.update(&buffer[..read]);
        on_bytes(read as u64);
    }
    Ok(hex::encode(hasher.finalize()))
}

/// Copies `from` to `to` and returns the SHA-256 of what was written. The
/// copy is flushed to disk before returning. Returns `Error::Cancelled` and
/// removes the partial file when `cancelled` turns true.
pub fn copy_hashed(
    from: &Path,
    to: &Path,
    mut on_bytes: impl FnMut(u64),
    cancelled: impl Fn() -> bool,
) -> Result<String> {
    let mut source = File::open(from).ctx(|| format!("Could not open {}", from.display()))?;
    let mut target = File::create(to).ctx(|| format!("Could not create {}", to.display()))?;
    let mut hasher = Sha256::new();
    let mut buffer = vec![0u8; CHUNK];
    loop {
        if cancelled() {
            drop(target);
            let _ = fs::remove_file(to);
            return Err(Error::Cancelled);
        }
        let read = source
            .read(&mut buffer)
            .ctx(|| format!("Could not read {}", from.display()))?;
        if read == 0 {
            break;
        }
        hasher.update(&buffer[..read]);
        if let Err(source) = target.write_all(&buffer[..read]) {
            drop(target);
            let _ = fs::remove_file(to);
            return Err(Error::Io {
                context: format!("Could not write {}", to.display()),
                source,
            });
        }
        on_bytes(read as u64);
    }
    target
        .sync_all()
        .ctx(|| format!("Could not finish writing {}", to.display()))?;
    Ok(hex::encode(hasher.finalize()))
}

/// Copies a file and checks the copy against an expected SHA-256.
pub fn copy_verified(
    from: &Path,
    to: &Path,
    expected: &str,
    on_bytes: impl FnMut(u64),
    cancelled: impl Fn() -> bool,
) -> Result<()> {
    let actual = copy_hashed(from, to, on_bytes, cancelled)?;
    if actual != expected {
        let _ = fs::remove_file(to);
        return Err(Error::HashMismatch {
            name: file_name(to),
            expected: expected.to_string(),
            actual,
        });
    }
    Ok(())
}

/// Writes a file by writing a temporary sibling and renaming it into place.
pub fn write_atomic(path: &Path, bytes: &[u8]) -> Result<()> {
    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent).ctx(|| format!("Could not create {}", parent.display()))?;
    }
    let temp = with_suffix(path, ".tmp");
    {
        let mut file = File::create(&temp).ctx(|| format!("Could not create {}", temp.display()))?;
        file.write_all(bytes)
            .ctx(|| format!("Could not write {}", temp.display()))?;
        file.sync_all()
            .ctx(|| format!("Could not finish writing {}", temp.display()))?;
    }
    rename_retry(&temp, path)
}

/// Appends a suffix to the full file name, keeping the extension in place.
pub fn with_suffix(path: &Path, suffix: &str) -> PathBuf {
    let mut name = path.file_name().map(|n| n.to_os_string()).unwrap_or_default();
    name.push(suffix);
    path.with_file_name(name)
}

pub fn file_name(path: &Path) -> String {
    path.file_name()
        .map(|n| n.to_string_lossy().into_owned())
        .unwrap_or_else(|| path.display().to_string())
}

/// Rename with a few retries. Antivirus scanners on Windows often hold a new
/// file open for a moment after it is written.
pub fn rename_retry(from: &Path, to: &Path) -> Result<()> {
    retry(|| fs::rename(from, to))
        .ctx(|| format!("Could not move {} to {}", from.display(), to.display()))
}

pub fn remove_file_retry(path: &Path) -> Result<()> {
    retry(|| match fs::remove_file(path) {
        Err(error) if error.kind() == std::io::ErrorKind::NotFound => Ok(()),
        other => other,
    })
    .ctx(|| format!("Could not remove {}", path.display()))
}

pub fn remove_dir_retry(path: &Path) -> Result<()> {
    retry(|| match fs::remove_dir_all(path) {
        Err(error) if error.kind() == std::io::ErrorKind::NotFound => Ok(()),
        other => other,
    })
    .ctx(|| format!("Could not remove {}", path.display()))
}

fn retry<T>(mut action: impl FnMut() -> std::io::Result<T>) -> std::io::Result<T> {
    let mut attempt = 0;
    loop {
        match action() {
            Ok(value) => return Ok(value),
            Err(error) if attempt < 5 && is_transient(&error) => {
                attempt += 1;
                std::thread::sleep(Duration::from_millis(150 * attempt));
            }
            Err(error) => return Err(error),
        }
    }
}

fn is_transient(error: &std::io::Error) -> bool {
    // 32 is ERROR_SHARING_VIOLATION and 5 is ERROR_ACCESS_DENIED on Windows.
    matches!(error.kind(), std::io::ErrorKind::PermissionDenied)
        || matches!(error.raw_os_error(), Some(32) | Some(5))
}

/// Total size and count of the files under a folder.
pub fn dir_usage(path: &Path) -> (u64, u64) {
    let mut bytes = 0;
    let mut files = 0;
    let Ok(entries) = fs::read_dir(path) else {
        return (0, 0);
    };
    for entry in entries.flatten() {
        let Ok(meta) = entry.metadata() else { continue };
        if meta.is_dir() {
            let (b, f) = dir_usage(&entry.path());
            bytes += b;
            files += f;
        } else {
            bytes += meta.len();
            files += 1;
        }
    }
    (bytes, files)
}

/// Checks a folder is writable by creating and removing a small file in it.
pub fn probe_writable(dir: &Path) -> bool {
    let probe = dir.join(format!(".ctrl-write-test-{}", std::process::id()));
    let ok = File::create(&probe).and_then(|mut f| f.write_all(b"ctrl")).is_ok();
    let _ = fs::remove_file(&probe);
    ok
}

pub fn now_unix() -> u64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_secs())
        .unwrap_or(0)
}

/// Formats seconds since the Unix epoch as `YYYY-MM-DD HH:MM:SS` in UTC.
pub fn format_utc(unix: u64) -> String {
    let days = (unix / 86_400) as i64;
    let rest = unix % 86_400;
    let (year, month, day) = civil_from_days(days);
    format!(
        "{year:04}-{month:02}-{day:02} {:02}:{:02}:{:02}",
        rest / 3600,
        (rest % 3600) / 60,
        rest % 60
    )
}

pub fn today_utc() -> String {
    format_utc(now_unix())[..10].to_string()
}

// Howard Hinnant's days-to-civil algorithm.
fn civil_from_days(days: i64) -> (i64, i64, i64) {
    let z = days + 719_468;
    let era = z.div_euclid(146_097);
    let doe = z.rem_euclid(146_097);
    let yoe = (doe - doe / 1_460 + doe / 36_524 - doe / 146_096) / 365;
    let doy = doe - (365 * yoe + yoe / 4 - yoe / 100);
    let mp = (5 * doy + 2) / 153;
    let day = doy - (153 * mp + 2) / 5 + 1;
    let month = if mp < 10 { mp + 3 } else { mp - 9 };
    let year = yoe + era * 400 + if month <= 2 { 1 } else { 0 };
    (year, month, day)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn formats_known_dates() {
        assert_eq!(format_utc(0), "1970-01-01 00:00:00");
        assert_eq!(format_utc(1_700_000_000), "2023-11-14 22:13:20");
        assert_eq!(format_utc(951_782_400), "2000-02-29 00:00:00");
    }

    #[test]
    fn recognises_sha256() {
        assert!(is_sha256(&sha256_bytes(b"ctrl")));
        assert!(!is_sha256("ABC"));
        assert!(!is_sha256(&"G".repeat(64)));
    }

    #[test]
    fn suffix_keeps_extension() {
        let path = Path::new("a").join("ui.bundle");
        assert_eq!(file_name(&with_suffix(&path, ".ctrl-new")), "ui.bundle.ctrl-new");
    }
}
