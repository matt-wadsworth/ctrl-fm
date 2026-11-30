// Shapes sent by the Rust core. Keep in step with core/src/status.rs.

export type HomeState =
  | "needsFolders"
  | "noManifest"
  | "appUpdateRequired"
  | "platformNotReleased"
  | "notInstalled"
  | "upToDate"
  | "updateAvailable"
  | "repair"
  | "gameUpdated"
  | "gameTooOld";

export type Store = "steam" | "epic" | "gamePass" | "manual";

export interface GameInstall {
  root: string;
  bundleDir: string;
  store: Store;
  protected: boolean;
  /** Set when Steam manages this folder, so Steam can verify its files. */
  steamAppId: string | null;
  /** The game's own version, such as 27.1.1. Null when it cannot be read. */
  version: string | null;
}

/** How the installed game relates to the builds the latest release supports. */
export type Compatibility = "supported" | "newer" | "older" | "untested" | "unknown";

export type BundleStatus =
  | { kind: "original" }
  | { kind: "installed" }
  | { kind: "olderCtrl"; version: string }
  | { kind: "unknown" }
  | { kind: "missing" };

export interface BundlePlan {
  name: string;
  status: BundleStatus;
  size: number;
  onDisk: string | null;
}

export type SkinStatus = "notInstalled" | "current" | "outdated" | "modified" | "devCopy";

export interface ChangelogSection {
  title: string;
  items: string[];
}

export interface ChangelogEntry {
  version: string;
  date: string;
  sections: ChangelogSection[];
}

export interface Snapshot {
  appVersion: string;
  platform: "win" | "mac";
  home: HomeState;
  game: GameInstall | null;
  gameCandidates: GameInstall[];
  userDir: string | null;
  userCandidates: string[];
  gameRunning: boolean;
  installedVersion: string | null;
  latestVersion: string | null;
  releaseDate: string | null;
  notesUrl: string | null;
  gameBuilds: string[];
  gameVersion: string | null;
  compatibility: Compatibility;
  minApp: string | null;
  manifestError: string | null;
  manifestStale: boolean;
  downloadBytes: number;
  bundles: BundlePlan[];
  skin: SkinStatus | null;
  blocked: string[];
  missing: string[];
  changelog: ChangelogEntry[];
  backup: { path: string; bytes: number; files: number };
  logDir: string;
  recovered: boolean;
}

export type Step =
  | "checking"
  | "downloading"
  | "backingUp"
  | "staging"
  | "swapping"
  | "finishing"
  | "restoring";

export interface Progress {
  step: Step;
  label: string;
  detail: string;
  percent: number;
  cancellable: boolean;
}

export interface InstallReport {
  version: string;
  replaced: string[];
  skipped: string[];
  skinReplaced: boolean;
  skinDevCopy: boolean;
}

export interface RestoreReport {
  restored: string[];
  leftAlone: string[];
  missingBackup: string[];
  skinFilesRemoved: number;
  skinLeftAlone: boolean;
}

export interface EngineError {
  code:
    | "io"
    | "network"
    | "signature"
    | "manifest"
    | "hashMismatch"
    | "gameRunning"
    | "notWritable"
    | "blocked"
    | "missingGameFiles"
    | "cancelled"
    | "noGame"
    | "noUserDir"
    | "appTooOld"
    | "gameTooOld"
    | "platformNotReleased"
    | "other";
  message: string;
  names: string[];
}

export type FolderKind = "logs" | "backups" | "game" | "user" | "skin";

export interface AppUpdate {
  version: string;
  notes: string | null;
  install: (onProgress: (percent: number | null) => void) => Promise<void>;
}
