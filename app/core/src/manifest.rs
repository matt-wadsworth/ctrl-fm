//! The signed release manifest the app reads from `channels/stable.json`.

use std::collections::BTreeMap;
use std::fs;

use base64::engine::general_purpose::STANDARD as BASE64;
use base64::Engine;
pub use ed25519_dalek::VerifyingKey;
use ed25519_dalek::{Signature, Signer, SigningKey, Verifier};
use serde::{Deserialize, Serialize};

use crate::error::{Error, IoContext, Result};
use crate::paths::AppDirs;
use crate::util;
use crate::{net, Platform};

pub const SCHEMA: u32 = 1;

/// Public keys trusted to sign manifests, base64 encoded. More than one key
/// may be listed so a key can be rotated without stranding older apps.
const TRUSTED_KEYS: &[&str] = &[include_str!("../keys/manifest.pub")];

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Manifest {
    pub schema: u32,
    pub channel: String,
    pub skin: SkinRelease,
    #[serde(default)]
    pub platforms: BTreeMap<String, PlatformRelease>,
    /// Patched hashes of older CTRL releases, so files they left behind are
    /// recognised, including manual installs.
    #[serde(default)]
    pub history: Vec<HistoryEntry>,
    /// Release notes, newest first.
    #[serde(default)]
    pub changelog: Vec<ChangelogEntry>,
}

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SkinRelease {
    pub version: String,
    pub date: String,
    #[serde(default)]
    pub notes: String,
    /// Oldest app version that can install this release.
    #[serde(default)]
    pub min_app: String,
    pub folder: Asset,
}

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
pub struct Asset {
    pub url: String,
    pub sha256: String,
    pub size: u64,
}

#[derive(Clone, Debug, Default, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PlatformRelease {
    #[serde(default)]
    pub game_builds: Vec<String>,
    #[serde(default)]
    pub bundles: Vec<Bundle>,
}

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
pub struct Bundle {
    pub name: String,
    /// SHA-256 of each clean game file this bundle may replace. A list, so one
    /// release can support several game builds.
    pub original: Vec<String>,
    pub patched: String,
    pub size: u64,
    pub url: String,
}

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
pub struct HistoryEntry {
    pub version: String,
    /// Platform key, then bundle name, then patched SHA-256.
    #[serde(default)]
    pub patched: BTreeMap<String, BTreeMap<String, String>>,
}

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
pub struct ChangelogEntry {
    pub version: String,
    #[serde(default)]
    pub date: String,
    #[serde(default)]
    pub sections: Vec<ChangelogSection>,
}

#[derive(Clone, Debug, PartialEq, Serialize, Deserialize)]
pub struct ChangelogSection {
    pub title: String,
    pub items: Vec<String>,
}

impl Manifest {
    pub fn platform(&self, platform: Platform) -> Option<&PlatformRelease> {
        self.platforms.get(platform.key()).filter(|p| !p.bundles.is_empty())
    }

    /// The older CTRL release that produced this hash for this bundle, if any.
    pub fn history_version(&self, platform: Platform, name: &str, sha256: &str) -> Option<&str> {
        self.history.iter().find_map(|entry| {
            let hash = entry.patched.get(platform.key())?.get(name)?;
            (hash == sha256).then_some(entry.version.as_str())
        })
    }

    /// Checks the manifest is safe to act on. Bundle names become file names
    /// inside the game folder, so they must be plain names.
    pub fn validate(&self) -> Result<()> {
        let bad = |message: String| Err(Error::Manifest(message));
        if self.schema != SCHEMA {
            return bad(format!("schema {} is not supported by this app", self.schema));
        }
        if semver::Version::parse(&self.skin.version).is_err() {
            return bad(format!("skin version '{}' is not a version", self.skin.version));
        }
        if !self.skin.min_app.is_empty() && semver::Version::parse(&self.skin.min_app).is_err() {
            return bad(format!("minApp '{}' is not a version", self.skin.min_app));
        }
        check_asset("skin folder", &self.skin.folder.url, &self.skin.folder.sha256)?;
        for (key, platform) in &self.platforms {
            if Platform::parse(key).is_none() {
                return bad(format!("unknown platform '{key}'"));
            }
            let mut seen = std::collections::BTreeSet::new();
            for bundle in &platform.bundles {
                if !is_bundle_name(&bundle.name) {
                    return bad(format!("'{}' is not a valid bundle name", bundle.name));
                }
                if !seen.insert(bundle.name.to_ascii_lowercase()) {
                    return bad(format!("'{}' is listed twice", bundle.name));
                }
                check_asset(&bundle.name, &bundle.url, &bundle.patched)?;
                if bundle.original.is_empty() {
                    return bad(format!("'{}' lists no original hash", bundle.name));
                }
                for original in &bundle.original {
                    if !util::is_sha256(original) {
                        return bad(format!("'{}' has a malformed original hash", bundle.name));
                    }
                    if original == &bundle.patched {
                        return bad(format!("'{}' has the same original and patched hash", bundle.name));
                    }
                }
            }
        }
        Ok(())
    }

    pub fn to_json(&self) -> Vec<u8> {
        let mut bytes = serde_json::to_vec_pretty(self).expect("manifest serialises");
        bytes.push(b'\n');
        bytes
    }
}

/// A bundle name is a plain file name ending in `.bundle`.
pub fn is_bundle_name(name: &str) -> bool {
    name.len() > ".bundle".len()
        && name.len() <= 160
        && name.ends_with(".bundle")
        && !name.starts_with('.')
        && name
            .chars()
            .all(|c| c.is_ascii_alphanumeric() || matches!(c, '-' | '_' | '.'))
        && !name.contains("..")
}

fn check_asset(name: &str, url: &str, sha256: &str) -> Result<()> {
    if !util::is_sha256(sha256) {
        return Err(Error::Manifest(format!("{name} has a malformed hash")));
    }
    if net::is_remote(url) && !url.starts_with("https://") {
        return Err(Error::Manifest(format!("{name} is not served over HTTPS")));
    }
    Ok(())
}

/// The keys built into this app.
pub fn trusted_keys() -> Vec<VerifyingKey> {
    TRUSTED_KEYS.iter().filter_map(|key| parse_public_key(key).ok()).collect()
}

pub fn parse_public_key(text: &str) -> Result<VerifyingKey> {
    let bytes = BASE64
        .decode(text.trim())
        .map_err(|_| Error::Signature("public key is not base64".into()))?;
    let bytes: [u8; 32] = bytes
        .try_into()
        .map_err(|_| Error::Signature("public key has the wrong length".into()))?;
    VerifyingKey::from_bytes(&bytes).map_err(|_| Error::Signature("public key is not valid".into()))
}

pub fn parse_private_key(text: &str) -> Result<SigningKey> {
    let bytes = BASE64
        .decode(text.trim())
        .map_err(|_| Error::Signature("private key is not base64".into()))?;
    let bytes: [u8; 32] = bytes
        .try_into()
        .map_err(|_| Error::Signature("private key has the wrong length".into()))?;
    Ok(SigningKey::from_bytes(&bytes))
}

/// Creates a new signing key. Returns the private and public keys as base64.
pub fn generate_keypair() -> (String, String) {
    let key = SigningKey::generate(&mut rand_core::OsRng);
    (
        BASE64.encode(key.to_bytes()),
        BASE64.encode(key.verifying_key().to_bytes()),
    )
}

/// Signs the exact bytes of a manifest. Returns the signature as base64.
pub fn sign(manifest_bytes: &[u8], key: &SigningKey) -> String {
    BASE64.encode(key.sign(manifest_bytes).to_bytes())
}

/// Checks the signature over the exact manifest bytes, then parses and
/// validates the manifest. Nothing is parsed before the signature passes.
pub fn verify(manifest_bytes: &[u8], signature: &str, keys: &[VerifyingKey]) -> Result<Manifest> {
    let raw = BASE64
        .decode(signature.trim())
        .map_err(|_| Error::Signature("signature is not base64".into()))?;
    let signature = Signature::from_slice(&raw)
        .map_err(|_| Error::Signature("signature has the wrong length".into()))?;
    if keys.is_empty() {
        return Err(Error::Signature("no trusted key is built into this app".into()));
    }
    if !keys.iter().any(|key| key.verify(manifest_bytes, &signature).is_ok()) {
        return Err(Error::Signature("signature does not match a trusted key".into()));
    }
    let manifest: Manifest =
        serde_json::from_slice(manifest_bytes).map_err(|error| Error::Manifest(error.to_string()))?;
    manifest.validate()?;
    Ok(manifest)
}

/// Fetches a manifest and its `.sig` neighbour, then verifies them. `source`
/// is an HTTPS URL or, for testing, a local path. The built-in address falls
/// back to its GitHub copy, so one host being down does not block updates.
pub fn fetch(source: &str, keys: &[VerifyingKey]) -> Result<(Manifest, Vec<u8>, String)> {
    if source == crate::DEFAULT_MANIFEST_URL {
        fetch_first(&[source, crate::FALLBACK_MANIFEST_URL], keys)
    } else {
        fetch_one(source, keys)
    }
}

/// Tries each source in turn and returns the first that passes verification.
/// A source that is unreachable, or serves something the trusted keys did not
/// sign, is skipped. The last error is returned when none pass.
pub fn fetch_first(sources: &[&str], keys: &[VerifyingKey]) -> Result<(Manifest, Vec<u8>, String)> {
    let mut last = Error::Manifest("no manifest source was given".into());
    for source in sources {
        match fetch_one(source, keys) {
            Ok(fetched) => return Ok(fetched),
            Err(error) => last = error,
        }
    }
    Err(last)
}

fn fetch_one(source: &str, keys: &[VerifyingKey]) -> Result<(Manifest, Vec<u8>, String)> {
    let bytes = net::read(source)?;
    let signature = String::from_utf8(net::read(&format!("{source}.sig"))?)
        .map_err(|_| Error::Signature("signature is not text".into()))?;
    let manifest = verify(&bytes, &signature, keys)?;
    Ok((manifest, bytes, signature))
}

/// Fetches and verifies the manifest, and keeps a copy for offline use.
pub fn fetch_and_cache(dirs: &AppDirs, source: &str, keys: &[VerifyingKey]) -> Result<Manifest> {
    let (manifest, bytes, signature) = fetch(source, keys)?;
    // Avoid two disk flushes on an unchanged release. Check both files so
    // a refresh also repairs an incomplete or damaged offline cache.
    for (path, data) in [
        (dirs.manifest_cache(), bytes.as_slice()),
        (dirs.manifest_cache_sig(), signature.as_bytes()),
    ] {
        if fs::read(&path).ok().as_deref() != Some(data) {
            let _ = util::write_atomic(&path, data);
        }
    }
    Ok(manifest)
}

/// The last manifest that was fetched. It is verified again on every load.
pub fn load_cached(dirs: &AppDirs, keys: &[VerifyingKey]) -> Result<Manifest> {
    let bytes = fs::read(dirs.manifest_cache()).ctx(|| "No saved manifest".to_string())?;
    let signature =
        fs::read_to_string(dirs.manifest_cache_sig()).ctx(|| "No saved manifest signature".to_string())?;
    verify(&bytes, &signature, keys)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn sample() -> Manifest {
        let sha = |seed: &str| util::sha256_bytes(seed.as_bytes());
        Manifest {
            schema: SCHEMA,
            channel: "stable".into(),
            skin: SkinRelease {
                version: "1.2.0".into(),
                date: "2026-12-05".into(),
                notes: "https://example.com/notes".into(),
                min_app: "0.1.0".into(),
                folder: Asset {
                    url: "https://example.com/skin.zip".into(),
                    sha256: sha("skin"),
                    size: 10,
                },
            },
            platforms: BTreeMap::from([(
                "win".to_string(),
                PlatformRelease {
                    game_builds: vec!["27.0.0".into()],
                    bundles: vec![Bundle {
                        name: "ui-tileslayouts_assets_all.bundle".into(),
                        original: vec![sha("original")],
                        patched: sha("patched"),
                        size: 7,
                        url: "https://example.com/win-ui-tileslayouts_assets_all.bundle".into(),
                    }],
                },
            )]),
            history: vec![],
            changelog: vec![],
        }
    }

    #[test]
    fn signature_round_trip() {
        let (private, public) = generate_keypair();
        let key = parse_private_key(&private).unwrap();
        let bytes = sample().to_json();
        let signature = sign(&bytes, &key);
        let keys = [parse_public_key(&public).unwrap()];
        assert_eq!(verify(&bytes, &signature, &keys).unwrap(), sample());
    }

    #[test]
    fn tampered_manifest_is_rejected() {
        let (private, public) = generate_keypair();
        let key = parse_private_key(&private).unwrap();
        let mut bytes = sample().to_json();
        let signature = sign(&bytes, &key);
        let index = bytes.iter().position(|b| *b == b'7').unwrap();
        bytes[index] = b'8';
        let keys = [parse_public_key(&public).unwrap()];
        assert!(matches!(verify(&bytes, &signature, &keys), Err(Error::Signature(_))));
    }

    #[test]
    fn other_key_is_rejected() {
        let (private, _) = generate_keypair();
        let (_, other_public) = generate_keypair();
        let bytes = sample().to_json();
        let signature = sign(&bytes, &parse_private_key(&private).unwrap());
        let keys = [parse_public_key(&other_public).unwrap()];
        assert!(matches!(verify(&bytes, &signature, &keys), Err(Error::Signature(_))));
    }

    #[test]
    fn rejects_path_like_bundle_names() {
        for name in ["../evil.bundle", "a/b.bundle", "a\\b.bundle", ".bundle", "fm.exe", "C:x.bundle"] {
            assert!(!is_bundle_name(name), "{name} should be rejected");
        }
        assert!(is_bundle_name("ui-backgrounds_assets_.bundle"));

        let mut manifest = sample();
        manifest.platforms.get_mut("win").unwrap().bundles[0].name = "..\\fm.bundle".into();
        assert!(matches!(manifest.validate(), Err(Error::Manifest(_))));
    }

    #[test]
    fn rejects_plain_http() {
        let mut manifest = sample();
        manifest.skin.folder.url = "http://example.com/skin.zip".into();
        assert!(matches!(manifest.validate(), Err(Error::Manifest(_))));
    }

    #[test]
    fn empty_platform_counts_as_not_released() {
        let mut manifest = sample();
        manifest.platforms.insert("mac".into(), PlatformRelease::default());
        assert!(manifest.validate().is_ok());
        assert!(manifest.platform(Platform::Mac).is_none());
        assert!(manifest.platform(Platform::Win).is_some());
    }

    #[test]
    fn built_in_key_parses() {
        assert_eq!(trusted_keys().len(), TRUSTED_KEYS.len());
    }
}
