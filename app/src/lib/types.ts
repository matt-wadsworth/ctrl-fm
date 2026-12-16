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
  preview: {
    reviewId: string;
    newBackups: string[];
    backupBytes: number;
    bundleBytes: number;
    skinEstimate: number;
  } | null;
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
  | "restoring"
  | "copying"
  | "configuring";

export interface Progress {
  step: Step;
  label: string;
  detail: string;
  percent: number;
  cancellable: boolean;
  transfer?: { received: number; total: number };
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
    | "insufficientSpace"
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
  /** How to get past a folder the app cannot write to. From core/src/error.rs. */
  fix?: "gamePass" | "admin" | "macPermission" | "defender" | "security";
}

// Trophy packs. Keep in step with core/src/trophies.rs.

export type TrophyState = "missing" | "empty" | "needsSetup" | "ready";

export interface TrophyFolder {
  path: string;
  state: TrophyState;
  /** Images matched to a competition. */
  trophies: number;
  /** Of those, how many still have to be renamed. */
  pending: number;
  /** Images that could not be matched to a competition. */
  unmatched: number;
  /** True when this app changed the folder and can put it back. */
  canUndo: boolean;
  /** True for graphics/trophy, where packs are installed. */
  isDefault: boolean;
  /** True when the folder is inside the user's graphics folder. */
  inGraphics: boolean;
  /** True when the folder is named trophies, which the game does not show trophies from. */
  badName: boolean;
}

export interface TrophyStatus {
  /** Null until the user folder is known. */
  defaultDir: string | null;
  folders: TrophyFolder[];
}

export interface TrophyReport {
  path: string;
  copied: number;
  trophies: number;
  renamed: number;
  unmatched: number;
}

export interface TrophyUndoReport {
  path: string;
  renamed: number;
  configs: number;
}

export type FolderKind = "logs" | "backups" | "game" | "user" | "skin";

export interface AppUpdate {
  currentVersion: string;
  version: string;
  notes: string | null;
  install: (onProgress: (percent: number | null, transfer?: Progress["transfer"]) => void) => Promise<void>;
}
