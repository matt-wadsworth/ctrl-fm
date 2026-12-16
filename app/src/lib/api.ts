// The only file that talks to the Rust core. Outside Tauri (plain `pnpm dev`
// in a browser) a mock stands in, so the screens can be worked on without
// building the app.

import type {
  AppUpdate,
  EngineError,
  FolderKind,
  InstallReport,
  Progress,
  RestoreReport,
  Snapshot,
  TrophyFolder,
  TrophyReport,
  TrophyStatus,
  TrophyUndoReport,
} from "./types";

export interface Api {
  snapshot(refresh: boolean): Promise<Snapshot>;
  install(force: boolean, reviewId: string): Promise<InstallReport>;
  cancel(): Promise<void>;
  restoreBundles(): Promise<RestoreReport>;
  uninstall(): Promise<RestoreReport>;
  setGameDir(path: string): Promise<void>;
  setUserDir(path: string): Promise<void>;
  pickFolder(title: string, startAt?: string | null): Promise<string | null>;
  pickFile(title: string, extensions: string[], startAt?: string | null): Promise<string | null>;
  openFolder(which: FolderKind): Promise<void>;
  /** The trophy folders the app knows about. Reads only. */
  trophies(): Promise<TrophyStatus>;
  /** Looks at a folder before anything is changed in it. */
  inspectTrophies(path: string): Promise<TrophyFolder>;
  /** Copies a pack (a ZIP file or a folder) into graphics/trophy and sets it up. */
  installTrophies(source: string): Promise<TrophyReport>;
  /** Sets up a folder that is already inside the graphics folder. */
  setupTrophies(path: string): Promise<TrophyReport>;
  undoTrophies(path: string): Promise<TrophyUndoReport>;
  openTrophyFolder(path: string): Promise<void>;
  openLink(url: string): Promise<void>;
  relaunchElevated(): Promise<void>;
  /** Asks Steam to verify the game files. Steam shows its own progress. */
  gameRunning(): Promise<boolean>;
  launchGame(): Promise<void>;
  verifyGameFiles(): Promise<void>;
  checkAppUpdate(): Promise<AppUpdate | null>;
  onProgress(handler: (progress: Progress) => void): Promise<() => void>;
  onLog(handler: (line: string) => void): Promise<() => void>;
  minimise(): Promise<void>;
  toggleMaximise(): Promise<void>;
  /** Calls back now, and again whenever the window is maximised or restored. */
  onMaximised(handler: (maximised: boolean) => void): Promise<() => void>;
  close(): Promise<void>;
}

export const inTauri = typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;

/** Turns whatever a command threw into the error shape the screens use. */
export function toEngineError(error: unknown): EngineError {
  if (error && typeof error === "object" && "code" in error && "message" in error) {
    const known = error as Partial<EngineError>;
    return {
      code: known.code ?? "other",
      message: String(known.message),
      names: Array.isArray(known.names) ? known.names : [],
      fix: known.fix ?? undefined,
    };
  }
  return { code: "other", message: error instanceof Error ? error.message : String(error), names: [] };
}

async function tauriApi(): Promise<Api> {
  const [{ invoke }, { listen }, { getCurrentWindow }, dialog] = await Promise.all([
    import("@tauri-apps/api/core"),
    import("@tauri-apps/api/event"),
    import("@tauri-apps/api/window"),
    import("@tauri-apps/plugin-dialog"),
  ]);
  const appWindow = getCurrentWindow();

  return {
    snapshot: (refresh) => invoke<Snapshot>("snapshot", { refresh }),
    install: (force, reviewId) => invoke<InstallReport>("install", { force, reviewId }),
    cancel: () => invoke("cancel"),
    restoreBundles: () => invoke<RestoreReport>("restore_bundles"),
    uninstall: () => invoke<RestoreReport>("uninstall"),
    setGameDir: (path) => invoke("set_game_dir", { path }),
    setUserDir: (path) => invoke("set_user_dir", { path }),
    pickFolder: async (title, startAt) => {
      const picked = await dialog.open({ directory: true, multiple: false, title, defaultPath: startAt ?? undefined });
      return typeof picked === "string" ? picked : null;
    },
    pickFile: async (title, extensions, startAt) => {
      const picked = await dialog.open({
        directory: false,
        multiple: false,
        title,
        defaultPath: startAt ?? undefined,
        filters: [{ name: extensions.map((extension) => extension.toUpperCase()).join(", "), extensions }],
      });
      return typeof picked === "string" ? picked : null;
    },
    openFolder: (which) => invoke("open_folder", { which }),
    trophies: () => invoke<TrophyStatus>("trophies"),
    inspectTrophies: (path) => invoke<TrophyFolder>("inspect_trophies", { path }),
    installTrophies: (source) => invoke<TrophyReport>("install_trophies", { source }),
    setupTrophies: (path) => invoke<TrophyReport>("setup_trophies", { path }),
    undoTrophies: (path) => invoke<TrophyUndoReport>("undo_trophies", { path }),
    openTrophyFolder: (path) => invoke("open_trophy_folder", { path }),
    openLink: (url) => invoke("open_link", { url }),
    relaunchElevated: () => invoke("relaunch_elevated"),
    gameRunning: () => invoke<boolean>("game_running"),
    launchGame: () => invoke("launch_game"),
    verifyGameFiles: () => invoke("verify_game_files"),
    checkAppUpdate: async () => {
      const [{ check }, { relaunch }] = await Promise.all([
        import("@tauri-apps/plugin-updater"),
        import("@tauri-apps/plugin-process"),
      ]);
      const update = await check();
      if (!update) return null;
      return {
        currentVersion: update.currentVersion,
        version: update.version,
        notes: update.body ?? null,
        install: async (onProgress) => {
          let total = 0;
          let done = 0;
          await invoke("updating_app", { active: true });
          try {
            await update.downloadAndInstall((event) => {
              if (event.event === "Started") {
                total = event.data.contentLength ?? 0;
                onProgress(total > 0 ? 0 : null);
              } else if (event.event === "Progress") {
                done += event.data.chunkLength;
                onProgress(total > 0 ? Math.min(100, (done / total) * 100) : null, { received: done, total });
              } else {
                onProgress(100);
              }
            });
            await relaunch();
          } finally {
            await invoke("updating_app", { active: false });
          }
        },
      };
    },
    onProgress: (handler) => listen<Progress>("engine://progress", (event) => handler(event.payload)),
    onLog: (handler) => listen<string>("engine://log", (event) => handler(event.payload)),
    minimise: () => appWindow.minimize(),
    toggleMaximise: () => appWindow.toggleMaximize(),
    onMaximised: async (handler) => {
      const report = () => void appWindow.isMaximized().then(handler, () => {});
      report();
      return appWindow.onResized(report);
    },
    close: () => appWindow.close(),
  };
}

let instance: Promise<Api> | null = null;

export function api(): Promise<Api> {
  if (!instance) {
    instance = inTauri ? tauriApi() : import("./mock").then((module) => module.mockApi());
  }
  return instance;
}
