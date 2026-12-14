//! Reading manifests and downloading release assets.
//!
//! The only hosts the app talks to are the manifest address (the project's
//! own domain, with GitHub as the fallback) and the hosts named in the signed
//! manifest, which are GitHub. Nothing about the user is sent. A source that is not an `http(s)` URL is read as a local file,
//! which is how the tests and the command line tool exercise the engine.

use std::fs::{self, File};
use std::io::{Read, Write};
use std::path::{Path, PathBuf};
use std::sync::OnceLock;
use std::time::Duration;

use sha2::{Digest, Sha256};

use crate::error::{Error, IoContext, Result};
use crate::util;

const MAX_SMALL_READ: u64 = 8 * 1024 * 1024;
const CHUNK: usize = 256 * 1024;

pub fn is_remote(source: &str) -> bool {
    let lower = source.to_ascii_lowercase();
    lower.starts_with("http://") || lower.starts_with("https://")
}

fn local_path(source: &str) -> PathBuf {
    let trimmed = source
        .strip_prefix("file:///")
        .or_else(|| source.strip_prefix("file://"))
        .unwrap_or(source);
    PathBuf::from(trimmed)
}

fn agent() -> &'static ureq::Agent {
    // Keep the connection pool across the manifest, signature and asset requests.
    static AGENT: OnceLock<ureq::Agent> = OnceLock::new();
    AGENT.get_or_init(|| {
        ureq::AgentBuilder::new()
            .timeout_connect(Duration::from_secs(15))
            .timeout_read(Duration::from_secs(60))
            .user_agent(concat!("ctrl-companion/", env!("CARGO_PKG_VERSION")))
            .build()
    })
}

fn network_error(error: ureq::Error) -> Error {
    match error {
        ureq::Error::Status(code, _) => Error::Network(format!("HTTP {code}")),
        ureq::Error::Transport(transport) => Error::Network(transport.to_string()),
    }
}

/// Reads a small file, such as a manifest or its signature, into memory.
pub fn read(source: &str) -> Result<Vec<u8>> {
    if !is_remote(source) {
        let path = local_path(source);
        return fs::read(&path).ctx(|| format!("Could not read {}", path.display()));
    }
    // A stalled update check should move on to the fallback promptly.
    // Large asset downloads keep their separate idle timeout.
    let response = agent()
        .get(source)
        .timeout(Duration::from_secs(15))
        .call()
        .map_err(network_error)?;
    let mut bytes = Vec::new();
    response
        .into_reader()
        .take(MAX_SMALL_READ + 1)
        .read_to_end(&mut bytes)
        .map_err(|error| Error::Network(error.to_string()))?;
    if bytes.len() as u64 > MAX_SMALL_READ {
        return Err(Error::Network("the file is larger than expected".into()));
    }
    Ok(bytes)
}

/// Downloads `source` to `dest` and checks its size and SHA-256.
///
/// The data is written to a `.part` file first, so `dest` only ever exists
/// with verified contents. A cancelled or failed download leaves nothing
/// behind.
pub fn download(
    source: &str,
    dest: &Path,
    expected_sha256: &str,
    expected_size: u64,
    mut on_bytes: impl FnMut(u64),
    cancelled: impl Fn() -> bool,
) -> Result<()> {
    let name = util::file_name(dest);
    let part = util::with_suffix(dest, ".part");
    if let Some(parent) = dest.parent() {
        fs::create_dir_all(parent).ctx(|| format!("Could not create {}", parent.display()))?;
    }

    let mut reader: Box<dyn Read> = if is_remote(source) {
        Box::new(agent().get(source).call().map_err(network_error)?.into_reader())
    } else {
        let path = local_path(source);
        Box::new(File::open(&path).ctx(|| format!("Could not open {}", path.display()))?)
    };

    let outcome = (|| -> Result<String> {
        let mut file = File::create(&part).ctx(|| format!("Could not create {}", part.display()))?;
        let mut hasher = Sha256::new();
        let mut buffer = vec![0u8; CHUNK];
        let mut total: u64 = 0;
        loop {
            if cancelled() {
                return Err(Error::Cancelled);
            }
            let read = reader
                .read(&mut buffer)
                .map_err(|error| Error::Network(format!("{name}: {error}")))?;
            if read == 0 {
                break;
            }
            total += read as u64;
            if total > expected_size {
                return Err(Error::HashMismatch {
                    name: name.clone(),
                    expected: format!("{expected_size} bytes"),
                    actual: "more data than expected".into(),
                });
            }
            hasher.update(&buffer[..read]);
            file.write_all(&buffer[..read])
                .ctx(|| format!("Could not write {}", part.display()))?;
            on_bytes(read as u64);
        }
        file.sync_all()
            .ctx(|| format!("Could not finish writing {}", part.display()))?;
        if total != expected_size {
            return Err(Error::HashMismatch {
                name: name.clone(),
                expected: format!("{expected_size} bytes"),
                actual: format!("{total} bytes"),
            });
        }
        Ok(hex::encode(hasher.finalize()))
    })();

    match outcome {
        Ok(actual) if actual == expected_sha256 => util::rename_retry(&part, dest),
        Ok(actual) => {
            let _ = fs::remove_file(&part);
            Err(Error::HashMismatch {
                name,
                expected: expected_sha256.to_string(),
                actual,
            })
        }
        Err(error) => {
            let _ = fs::remove_file(&part);
            Err(error)
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::io::{BufRead, BufReader};
    use std::net::TcpListener;

    #[test]
    fn reads_manifest_and_signature_on_one_connection() {
        let listener = TcpListener::bind("127.0.0.1:0").unwrap();
        let url = format!("http://{}/stable.json", listener.local_addr().unwrap());
        let server = std::thread::spawn(move || {
            let (socket, _) = listener.accept().unwrap();
            drop(listener);
            socket.set_read_timeout(Some(Duration::from_secs(5))).unwrap();
            let mut reader = BufReader::new(socket);
            for body in ["json", "sign"] {
                loop {
                    let mut line = String::new();
                    assert_ne!(reader.read_line(&mut line).unwrap(), 0);
                    if line == "\r\n" {
                        break;
                    }
                }
                write!(reader.get_mut(), "HTTP/1.1 200 OK\r\nContent-Length: 4\r\n\r\n{body}").unwrap();
            }
        });
        assert_eq!(read(&url).unwrap(), b"json");
        assert_eq!(read(&format!("{url}.sig")).unwrap(), b"sign");
        server.join().unwrap();
    }
}
