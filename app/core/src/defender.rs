//! Windows Security's Controlled folder access. It stops apps Windows does
//! not recognise from writing to Documents, which is where the game keeps its
//! user folder by default. Running as administrator does not get past it.

/// Group Policy first: when it sets the value, it overrides the local one.
#[cfg(windows)]
const KEYS: [&str; 2] = [
    r"SOFTWARE\Policies\Microsoft\Windows Defender\Windows Defender Exploit Guard\Controlled Folder Access",
    r"SOFTWARE\Microsoft\Windows Defender\Windows Defender Exploit Guard\Controlled Folder Access",
];

/// True when Controlled folder access is set to block. Reads the registry
/// and changes nothing.
pub fn controlled_folder_access() -> bool {
    #[cfg(windows)]
    {
        use winreg::enums::HKEY_LOCAL_MACHINE;
        use winreg::RegKey;
        let read = |key: &str| {
            RegKey::predef(HKEY_LOCAL_MACHINE)
                .open_subkey(key)
                .and_then(|key| key.get_value::<u32, _>("EnableControlledFolderAccess"))
                .ok()
        };
        blocks(read(KEYS[0]), read(KEYS[1]))
    }
    #[cfg(not(windows))]
    {
        false
    }
}

/// 1 blocks. 0 is off, 2 only audits, and 3 and 4 cover disk sectors, not
/// folders.
#[cfg_attr(not(windows), allow(dead_code))]
fn blocks(policy: Option<u32>, local: Option<u32>) -> bool {
    policy.or(local) == Some(1)
}

#[cfg(test)]
mod tests {
    use super::blocks;

    #[test]
    fn only_block_mode_counts() {
        assert!(blocks(None, Some(1)));
        assert!(!blocks(None, None));
        assert!(!blocks(None, Some(0)));
        assert!(!blocks(None, Some(2)));
        assert!(!blocks(None, Some(3)));
    }

    #[test]
    fn policy_overrides_the_local_setting() {
        assert!(blocks(Some(1), Some(0)));
        assert!(!blocks(Some(0), Some(1)));
    }
}
