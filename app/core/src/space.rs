use std::path::Path;

use crate::error::{Error, IoContext, Result};

#[cfg(windows)]
fn volume(path: &Path) -> Result<std::ffi::OsString> {
    let path = path
        .canonicalize()
        .ctx(|| format!("Could not resolve {}", path.display()))?;
    Ok(path.components().next().unwrap().as_os_str().to_owned())
}

#[cfg(unix)]
fn volume(path: &Path) -> Result<u64> {
    use std::os::unix::fs::MetadataExt;
    Ok(path
        .metadata()
        .ctx(|| format!("Could not inspect {}", path.display()))?
        .dev())
}

// Staging, backups, and adjacent copies can all occupy the same volume at once.
pub fn check(requirements: &[(&Path, u64)]) -> Result<()> {
    let mut totals = std::collections::HashMap::new();
    for &(path, bytes) in requirements {
        if bytes == 0 {
            continue;
        }
        let (total, _) = totals.entry(volume(path)?).or_insert((0u64, path));
        *total = total.saturating_add(bytes);
    }
    for (total, path) in totals.into_values() {
        let free = fs2::available_space(path).ctx(|| format!("Could not check space for {}", path.display()))?;
        ensure_free(path, total, free)?;
    }
    Ok(())
}

fn ensure_free(path: &Path, needed: u64, free: u64) -> Result<()> {
    if needed > free {
        let mb = (needed - free).div_ceil(1024 * 1024);
        return Err(Error::InsufficientSpace {
            mb,
            path: path.to_owned(),
        });
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn combined_space_and_shortfall() {
        let tmp = tempfile::tempdir().unwrap();
        let dir = tmp.path();
        assert!(ensure_free(dir, 100, 100).is_ok());
        assert!(ensure_free(dir, 101, 100).unwrap_err().to_string().contains("1 MB"));
        let half = fs2::available_space(dir).unwrap() / 2;
        assert!(check(&[(dir, half), (dir, half + 1024 * 1024 * 128)]).is_err());
    }

    #[test]
    fn exclusive_until_dropped() {
        let tmp = tempfile::tempdir().unwrap();
        let dirs = crate::paths::AppDirs::at(tmp.path());
        let guard = dirs.lock_operation().unwrap();
        assert!(dirs.lock_operation().is_err());
        drop(guard);
        assert!(dirs.lock_operation().is_ok());
    }
}
