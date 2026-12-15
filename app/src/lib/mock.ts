// A stand-in for the Rust core, used only when the UI runs in a plain
// browser. Pick a state with ?state=updateAvailable (any HomeState), and add
// &mac to see the macOS title bar.

import type { Api } from "./api";
import type { BundlePlan, Compatibility, HomeState, Progress, Snapshot, TrophyFolder } from "./types";

const names = [
  "ui-backgrounds_assets_.bundle",
  "ui-backgrounds_assets_common.bundle",
  "ui-icons_assets_common.bundle",
  "ui-tileslayouts_assets_all.bundle",
  "ui-visualfunctions_assets_all.bundle",
];

function bundles(state: HomeState): BundlePlan[] {
  return names.map((name, index) => ({
    name,
    size: [174_221_839, 122_170_735, 1_255_847, 949_362, 699_497][index],
    onDisk: null,
    status:
      state === "upToDate"
        ? { kind: "installed" }
        : state === "updateAvailable"
          ? index > 2
            ? { kind: "olderCtrl", version: "1.1.0" }
            : { kind: "installed" }
          : state === "repair"
            ? index === 3
              ? { kind: "original" }
              : { kind: "installed" }
            : state === "gameUpdated"
              ? index < 2
                ? { kind: "unknown" }
                : { kind: "installed" }
              : { kind: "original" },
  }));
}

function snapshotFor(state: HomeState, mac: boolean, appVersion: string): Snapshot {
  // ?compat=newer|older|untested|unknown previews the game version warnings.
  const asked = new URLSearchParams(window.location.search).get("compat") as Compatibility | null;
  const compatibility: Compatibility = asked ?? (state === "gameUpdated" ? "newer" : state === "gameTooOld" ? "older" : "supported");
  const gameVersion = { supported: "27.1.1", newer: "27.1.2", older: "27.1.0", untested: "27.1.2", unknown: null }[compatibility];
  const game = {
    root: mac
      ? "/Users/matt/Library/Application Support/Steam/steamapps/common/Football Manager 27/fm.app"
      : "D:\\Games\\Steam\\steamapps\\common\\Football Manager 27",
    bundleDir: "",
    store: "steam" as const,
    protected: false,
    version: gameVersion,
    steamAppId: mac ? null : "4530370",
  };
  const needsFolders = state === "needsFolders";
  const plan = needsFolders || state === "noManifest" ? [] : bundles(state);
  const changed = plan.filter((b) => b.status.kind !== "installed");
  const backups = changed.filter((b) => b.status.kind === "unknown" || (b.status.kind === "original" && state !== "repair"));
  const preview = ["notInstalled", "updateAvailable", "repair", "gameUpdated"].includes(state) ? {
    reviewId: state,
    newBackups: backups.map((b) => b.name),
    backupBytes: backups.reduce((sum, b) => sum + b.size, 0),
    bundleBytes: changed.reduce((sum, b) => sum + b.size, 0),
    skinEstimate: 1_650_000,
  } : null;
  const installed = ["upToDate", "repair"].includes(state) ? "1.2.0" : ["updateAvailable", "gameUpdated"].includes(state) ? "1.1.0" : null;
  return {
    appVersion,
    platform: mac ? "mac" : "win",
    home: state,
    game: needsFolders ? null : game,
    gameCandidates: needsFolders ? [game, { ...game, root: "E:\\Epic Games\\FootballManager27", store: "epic" }] : [game],
    userDir: mac
      ? "/Users/matt/Library/Application Support/Sports Interactive/Football Manager 27"
      : "C:\\Users\\matt\\Documents\\Sports Interactive\\Football Manager 27",
    userCandidates: [],
    gameRunning: false,
    installedVersion: installed,
    latestVersion: state === "noManifest" ? null : "1.2.0",
    releaseDate: "2026-12-05",
    notesUrl: "https://github.com/matt-wadsworth/ctrl-fm/releases/tag/v1.2.0",
    gameBuilds: compatibility === "untested" ? ["27.1.1", "27.1.3"] : ["27.1.1"],
    gameVersion,
    compatibility,
    minApp: "0.1.0",
    manifestError: state === "noManifest" ? "Could not reach the release server (dns error). Check your connection and try again." : null,
    manifestStale: false,
    preview,
    downloadBytes: preview ? preview.bundleBytes + preview.skinEstimate : 0,
    bundles: plan,
    skin: state === "upToDate" ? "current" : state === "notInstalled" ? "notInstalled" : state === "repair" ? "modified" : "outdated",
    blocked: plan.filter((b) => b.status.kind === "unknown").map((b) => b.name),
    missing: [],
    changelog: [
      {
        version: "1.2.0",
        date: "5 December 2026",
        sections: [
          { title: "Added", items: ["Scouting - Added a club colour rail to scout cards."] },
          { title: "Fixed", items: ["Player Profile - Fixed clipped names in the compact view."] },
        ],
      },
      {
        version: "1.1.0",
        date: "28 November 2026",
        sections: [
          {
            title: "Added",
            items: [
              "Competition Overview - Redesigned the league and cup Overview with Current Holders, results and fixtures.",
              "Trophies - Added support for trophy packs.",
            ],
          },
          { title: "Changed", items: ["Player Profile - Made shirt numbers easier to see."] },
        ],
      },
    ],
    backup: { path: "C:\\Users\\matt\\AppData\\Local\\CTRL Companion\\backups", bytes: installed ? 367_000_000 : 0, files: installed ? 16 : 0 },
    logDir: "C:\\Users\\matt\\AppData\\Local\\CTRL Companion\\logs",
    recovered: false,
  };
}

export function mockApi(): Api {
  const params = new URLSearchParams(window.location.search);
  let state = (params.get("state") as HomeState | null) ?? "updateAvailable";
  const mac = params.has("mac");
  let progress: ((p: Progress) => void) | null = null;
  let log: ((line: string) => void) | null = null;
  let cancelled = false;
  let appVersion = "0.2.2";
  let running = params.has("running");

  // ?trophies=ready|needsSetup previews the Extras screen with a pack in place.
  const trophyDir = mac
    ? "/Users/matt/Library/Application Support/Sports Interactive/Football Manager 27/graphics/trophy"
    : "C:\\Users\\matt\\Documents\\Sports Interactive\\Football Manager 27\\graphics\\trophy";
  const asked = params.get("trophies");
  let trophyFolder: TrophyFolder = {
    path: trophyDir,
    state: asked === "ready" ? "ready" : asked === "needsSetup" ? "needsSetup" : "missing",
    trophies: asked ? 2584 : 0,
    pending: asked === "needsSetup" ? 2584 : 0,
    unmatched: 0,
    canUndo: asked === "ready",
    isDefault: true,
    inGraphics: true,
    // ?badname previews the warning for a folder named trophies.
    badName: params.has("badname"),
  };
  const setUpTrophies = async () => {
    await run([
      ["copying", "Copying trophy images", 0, 85],
      ["configuring", "Setting up trophies", 92, 100],
    ]);
    trophyFolder = { ...trophyFolder, state: "ready", trophies: 2584, pending: 0, canUndo: true };
    return { path: trophyDir, copied: 2600, trophies: 2584, renamed: 2584, unmatched: 0 };
  };

  const run = async (steps: Array<[Progress["step"], string, number, number]>) => {
    cancelled = false;
    for (const [step, label, from, to] of steps) {
      for (let percent = from; percent <= to; percent += 1.5) {
        if (cancelled && percent < 92) throw { code: "cancelled", message: "Cancelled. Nothing was changed.", names: [] };
        const transfer = step === "downloading" ? { received: percent * 1_000_000, total: 70_000_000 } : undefined;
        progress?.({ step, label, transfer, detail: names[Math.floor(percent) % names.length], percent, cancellable: percent < 92 });
        await new Promise((resolve) => setTimeout(resolve, 40));
      }
      log?.(`${label} finished`);
    }
  };

  return {
    snapshot: async () => {
      await new Promise((resolve) => setTimeout(resolve, 400));
      return { ...snapshotFor(state, mac, appVersion), gameRunning: running };
    },
    install: async () => {
      await run([
        ["downloading", "Downloading", 0, 70],
        ["backingUp", "Backing up original bundles", 70, 80],
        ["staging", "Preparing files", 80, 92],
        ["swapping", "Installing", 92, 97],
        ["finishing", "Finishing", 97, 100],
      ]);
      state = "upToDate";
      return { version: "1.2.0", replaced: names.slice(3), skipped: names.slice(0, 3), skinReplaced: true, skinDevCopy: false };
    },
    cancel: async () => {
      cancelled = true;
    },
    restoreBundles: async () => {
      await run([["restoring", "Restoring original bundles", 0, 100]]);
      state = "repair";
      return { restored: names, leftAlone: [], missingBackup: [], skinFilesRemoved: 0, skinLeftAlone: false };
    },
    uninstall: async () => {
      await run([["restoring", "Restoring original bundles", 0, 100]]);
      state = "notInstalled";
      return { restored: names, leftAlone: [], missingBackup: [], skinFilesRemoved: 84, skinLeftAlone: false };
    },
    setGameDir: async () => {
      state = "notInstalled";
    },
    setUserDir: async () => {},
    pickFolder: async () => "D:\\Games\\Steam\\steamapps\\common\\Football Manager 27",
    pickFile: async () => "C:\\Users\\matt\\Downloads\\sortitoutsi Trophies Megapack 2026.11.zip",
    openFolder: async () => {},
    trophies: async () => ({ defaultDir: trophyDir, folders: [trophyFolder] }),
    inspectTrophies: async (path) => ({ ...trophyFolder, path, state: "needsSetup", trophies: 2584, pending: 2584, isDefault: false }),
    installTrophies: setUpTrophies,
    setupTrophies: setUpTrophies,
    undoTrophies: async () => {
      trophyFolder = { ...trophyFolder, state: "needsSetup", pending: trophyFolder.trophies, canUndo: false };
      return { path: trophyDir, renamed: 2584, configs: 1 };
    },
    openTrophyFolder: async () => {},
    openLink: async (url) => {
      window.open(url, "_blank", "noopener");
    },
    relaunchElevated: async () => {},
    gameRunning: async () => running,
    launchGame: async () => { running = true; },
    verifyGameFiles: async () => {},
    // ?appUpdate previews the title bar button for a newer app.
    checkAppUpdate: async () =>
      params.has("appUpdate") && appVersion !== "0.3.0"
        ? {
            currentVersion: appVersion,
            version: "0.3.0",
            notes: params.has("noNotes") ? null : "### Added\n\n- Review skin changes before installing.\n- Launch Football Manager from Home.",
            install: async (onProgress) => {
              for (const percent of [0, 50, 100]) {
                onProgress(percent);
                await new Promise((resolve) => setTimeout(resolve, 200));
              }
              appVersion = "0.3.0";
              if (state === "appUpdateRequired") state = "notInstalled";
            },
          }
        : null,
    onProgress: async (handler) => {
      progress = handler;
      return () => {
        progress = null;
      };
    },
    onLog: async (handler) => {
      log = handler;
      return () => {
        log = null;
      };
    },
    minimise: async () => {},
    toggleMaximise: async () => {},
    onMaximised: async () => () => {},
    close: async () => {},
  };
}
