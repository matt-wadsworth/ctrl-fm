use std::path::PathBuf;

pub type Result<T> = std::result::Result<T, Error>;

/// Every message names the next step, so the UI can show it as written.
/// The window translates these by matching the English text, in
/// `src/i18n/index.tsx`. Change both together.
#[derive(Debug, thiserror::Error)]
pub enum Error {
    #[error("{context}: {source}")]
    Io {
        context: String,
        #[source]
        source: std::io::Error,
    },

    #[error("Could not reach the release server ({0}). Check your connection and try again.")]
    Network(String),

    #[error("The release manifest failed its signature check ({0}). Nothing was changed. Try again later.")]
    Signature(String),

    #[error("The release manifest is not valid ({0}). Nothing was changed. Try again later.")]
    Manifest(String),

    #[error("{name} did not match its expected checksum. Nothing was changed. Try again.")]
    HashMismatch {
        name: String,
        expected: String,
        actual: String,
    },

    #[error("Football Manager 27 is running. Close the game and try again.")]
    GameRunning,

    #[error("Free at least {mb} MB on the drive containing {path} and try again.")]
    InsufficientSpace { mb: u64, path: PathBuf },

    #[error("CTRL Companion cannot write to {path}. {hint}")]
    NotWritable { path: PathBuf, hint: String },

    #[error("{} game file(s) do not match a supported game build. The game has updated, or another mod has changed them.", names.len())]
    Blocked { names: Vec<String> },

    #[error("{} game file(s) are missing. In Steam, use Verify integrity of game files, then try again.", names.len())]
    MissingGameFiles { names: Vec<String> },

    #[error("Cancelled. Nothing was changed.")]
    Cancelled,

    #[error("Football Manager 27 was not found. Choose the game folder in Settings.")]
    NoGame,

    #[error("The Football Manager 27 user folder was not found. Choose it in Settings.")]
    NoUserDir,

    #[error("This release needs CTRL Companion {required} or newer. You have {running}. Update the app first.")]
    AppTooOld { required: String, running: String },

    #[error("Football Manager 27 is on {game}, and this release needs {required} or newer. Nothing was changed. Update the game, then try again.")]
    GameTooOld { game: String, required: String },

    #[error("This release has no bundles for {0} yet.")]
    PlatformNotReleased(String),

    #[error("{0}")]
    Other(String),
}

impl Error {
    /// Stable identifier for the UI and the command line.
    pub fn code(&self) -> &'static str {
        match self {
            Error::Io { .. } => "io",
            Error::Network(_) => "network",
            Error::Signature(_) => "signature",
            Error::Manifest(_) => "manifest",
            Error::HashMismatch { .. } => "hashMismatch",
            Error::GameRunning => "gameRunning",
            Error::InsufficientSpace { .. } => "insufficientSpace",
            Error::NotWritable { .. } => "notWritable",
            Error::Blocked { .. } => "blocked",
            Error::MissingGameFiles { .. } => "missingGameFiles",
            Error::Cancelled => "cancelled",
            Error::NoGame => "noGame",
            Error::NoUserDir => "noUserDir",
            Error::AppTooOld { .. } => "appTooOld",
            Error::GameTooOld { .. } => "gameTooOld",
            Error::PlatformNotReleased(_) => "platformNotReleased",
            Error::Other(_) => "other",
        }
    }

    /// File names the error is about, when there are any.
    pub fn names(&self) -> &[String] {
        match self {
            Error::Blocked { names } | Error::MissingGameFiles { names } => names,
            _ => &[],
        }
    }

    pub fn other(message: impl Into<String>) -> Self {
        Error::Other(message.into())
    }
}

pub trait IoContext<T> {
    fn ctx(self, context: impl FnOnce() -> String) -> Result<T>;
}

impl<T> IoContext<T> for std::io::Result<T> {
    fn ctx(self, context: impl FnOnce() -> String) -> Result<T> {
        self.map_err(|source| Error::Io {
            context: context(),
            source,
        })
    }
}
