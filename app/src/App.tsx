import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { ProgressOverlay } from "./components/ProgressOverlay";
import { TitleBar, type Tab } from "./components/TitleBar";
import { Button, Dialog, FileList, Notice } from "./components/ui";
import { api, toEngineError, type Api } from "./lib/api";
import { plural } from "./lib/format";
import type {
  AppUpdate,
  EngineError,
  FolderKind,
  Progress,
  RestoreReport,
  Snapshot,
  TrophyFolder,
  TrophyReport,
  TrophyStatus,
} from "./lib/types";
import { Changelog } from "./screens/Changelog";
import { Extras } from "./screens/Extras";
import { FirstRun } from "./screens/FirstRun";
import { Home } from "./screens/Home";
import { Settings } from "./screens/Settings";

type TaskKind = "install" | "restore" | "uninstall" | "appUpdate" | "trophies" | "trophyUndo";

interface Task {
  kind: TaskKind;
  title: string;
  progress: Progress | null;
  log: string[];
  cancelling: boolean;
}

interface Prompt {
  title: string;
  body: ReactNode;
  confirm?: { label: string; danger?: boolean; run: () => void };
}

const taskTitle: Record<TaskKind, string> = {
  install: "Installing CTRL 27",
  restore: "Restoring original bundles",
  uninstall: "Uninstalling CTRL 27",
  appUpdate: "Updating CTRL Companion",
  trophies: "Setting up trophies",
  trophyUndo: "Undoing trophy setup",
};

export function App() {
  const [tab, setTab] = useState<Tab>("home");
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<EngineError | null>(null);
  const [task, setTask] = useState<Task | null>(null);
  const [prompt, setPrompt] = useState<Prompt | null>(null);
  const [appUpdate, setAppUpdate] = useState<AppUpdate | null>(null);
  const [checkingAppUpdate, setCheckingAppUpdate] = useState(false);
  const [appUpdateNote, setAppUpdateNote] = useState<string | null>(null);
  const [maximised, setMaximised] = useState(false);
  const [trophies, setTrophies] = useState<TrophyStatus | null>(null);
  const requests = useRef(0);

  const refresh = useCallback(async (fetchManifest: boolean) => {
    const request = ++requests.current;
    setLoading(true);
    try {
      const next = await (await api()).snapshot(fetchManifest);
      if (request === requests.current) setSnapshot(next);
    } catch (failure) {
      if (request === requests.current) setError(toEngineError(failure));
    } finally {
      if (request === requests.current) setLoading(false);
    }
  }, []);

  const checkAppUpdate = useCallback(async (announce: boolean) => {
    setCheckingAppUpdate(true);
    try {
      const update = await (await api()).checkAppUpdate();
      setAppUpdate(update);
      if (announce) setAppUpdateNote(update ? null : "You have the latest version.");
    } catch {
      // A failed check is not worth interrupting anyone for at launch.
      if (announce) setAppUpdateNote("Could not check for an app update. Check your connection and try again.");
    } finally {
      setCheckingAppUpdate(false);
    }
  }, []);

  const refreshTrophies = useCallback(async () => {
    try {
      setTrophies(await (await api()).trophies());
    } catch {
      // The Extras screen still offers its actions, and they report their own errors.
    }
  }, []);

  // Trophy folders are read when Extras opens, and again if the user folder changes.
  const userDir = snapshot?.userDir;
  useEffect(() => {
    if (tab === "extras") void refreshTrophies();
  }, [tab, userDir, refreshTrophies]);

  // On launch: read the manifest and check for an app update. Neither installs anything.
  useEffect(() => {
    void refresh(true);
    void checkAppUpdate(false);
  }, [refresh, checkAppUpdate]);

  // Engine progress and log lines feed the overlay. The title bar follows the window state.
  useEffect(() => {
    let stop: Array<() => void> = [];
    let cancelled = false;
    void (async () => {
      const client = await api();
      const off = await Promise.all([
        client.onProgress((progress) => setTask((current) => (current ? { ...current, progress } : current))),
        client.onLog((line) => setTask((current) => (current ? { ...current, log: [...current.log.slice(-400), line] } : current))),
        client.onMaximised(setMaximised),
      ]);
      if (cancelled) off.forEach((unlisten) => unlisten());
      else stop = off;
    })();
    return () => {
      cancelled = true;
      stop.forEach((unlisten) => unlisten());
    };
  }, []);

  const begin = (kind: TaskKind) => {
    setError(null);
    setPrompt(null);
    setTask({ kind, title: taskTitle[kind], progress: null, log: [], cancelling: false });
  };

  const finish = async () => {
    setTask(null);
    await refresh(false);
  };

  const runInstall = async (force: boolean) => {
    begin("install");
    try {
      const report = await (await api()).install(force);
      await finish();
      setPrompt({
        title: `CTRL 27 ${report.version} is installed`,
        body: (
          <>
            <p>
              {report.replaced.length > 0 ? `${plural(report.replaced.length, "bundle")} replaced` : "No bundles needed replacing"}
              {report.skinReplaced ? ", and the skin folder is up to date." : "."}
            </p>
            <p>Open Football Manager 27, go to Preferences and choose CTRL 27 as your skin.</p>
            {report.skinDevCopy && <p>The skin folder is a git working copy, so it was left alone.</p>}
          </>
        ),
      });
    } catch (failure) {
      const engineError = toEngineError(failure);
      await finish();
      // Cancelling is the user's own choice, so it is not shown as a failure.
      if (engineError.code !== "cancelled") setError(engineError);
      setTab("home");
    }
  };

  const describeRestore = (report: RestoreReport, uninstalled: boolean): Prompt => ({
    title: uninstalled ? "CTRL 27 is removed" : "Original bundles restored",
    body: (
      <>
        <p>
          {report.restored.length > 0
            ? `${plural(report.restored.length, "bundle")} restored from backup.`
            : "No bundles needed restoring."}
          {uninstalled && report.skinFilesRemoved > 0 && ` ${plural(report.skinFilesRemoved, "skin file")} removed.`}
        </p>
        {report.leftAlone.length > 0 && (
          <p>{plural(report.leftAlone.length, "file")} had already been replaced by the game, so they were left alone.</p>
        )}
        {report.missingBackup.length > 0 && (
          <>
            <p>
              There is no backup for the files below. In Steam, right-click Football Manager 27, then choose Properties, Installed Files,
              Verify integrity of game files to restore them.
            </p>
            <FileList names={report.missingBackup} />
          </>
        )}
        {uninstalled && report.skinLeftAlone && <p>The skin folder was not installed by this app, so it was left where it is.</p>}
        {uninstalled && <p>If CTRL 27 is still selected in the game, switch to the default skin in Preferences.</p>}
      </>
    ),
  });

  const runRemove = async (kind: "restore" | "uninstall") => {
    begin(kind);
    try {
      const client = await api();
      const report = kind === "restore" ? await client.restoreBundles() : await client.uninstall();
      await finish();
      setPrompt(describeRestore(report, kind === "uninstall"));
    } catch (failure) {
      await finish();
      setError(toEngineError(failure));
      setTab("home");
    }
  };

  const runAppUpdate = async () => {
    if (!appUpdate) return;
    begin("appUpdate");
    try {
      await appUpdate.install((percent) =>
        setTask((current) =>
          current
            ? {
                ...current,
                progress: {
                  step: "downloading",
                  label: percent === 100 ? "Restarting" : "Downloading the app",
                  detail: `CTRL Companion ${appUpdate.version}`,
                  percent: percent ?? 0,
                  cancellable: false,
                },
              }
            : current,
        ),
      );
    } catch (failure) {
      setTask(null);
      setError({
        code: "other",
        message: `The app update did not install (${toEngineError(failure).message}). Try again, or download the latest version from GitHub.`,
        names: [],
      });
      setTab("home");
    }
  };

  const askInstallAnyway = () => {
    if (!snapshot) return;
    setPrompt({
      title: "Install anyway?",
      body: (
        <>
          <p>
            These game files do not match any game build CTRL 27 {snapshot.latestVersion} was made for. The game has probably updated, or
            another mod has changed them.
          </p>
          <FileList names={snapshot.blocked} />
          <p>
            Replacing them with bundles built for a different game build can stop the game from loading. Each file is backed up first, and
            Restore original bundles in Settings puts them back.
          </p>
          <p>It is safer to wait for the next CTRL 27 release.</p>
        </>
      ),
      confirm: { label: "Install anyway", danger: true, run: () => void runInstall(true) },
    });
  };

  const askRestore = () =>
    setPrompt({
      title: "Restore original bundles?",
      body: (
        <p>
          The game's own bundles are copied back from backup. The skin folder stays, but CTRL 27 will not look right without its bundles.
          You can install again at any time.
        </p>
      ),
      confirm: { label: "Restore", run: () => void runRemove("restore") },
    });

  const askUninstall = () =>
    setPrompt({
      title: "Uninstall CTRL 27?",
      body: (
        <>
          <p>The original bundles are restored and the skin files this app installed are removed. Your saves and other skins are not touched.</p>
          <p>Switch to the default skin in the game's Preferences first, if CTRL 27 is selected.</p>
        </>
      ),
      confirm: { label: "Uninstall", danger: true, run: () => void runRemove("uninstall") },
    });

  const runVerify = async () => {
    setPrompt(null);
    try {
      await (await api()).verifyGameFiles();
      setPrompt({
        title: "Steam is verifying the game files",
        body: (
          <>
            <p>Steam shows its own progress and downloads anything that is missing or changed. This can take a few minutes.</p>
            <p>When Steam says it has finished, come back here and choose Check again on Home.</p>
          </>
        ),
      });
    } catch (failure) {
      setPrompt({ title: "Steam could not be asked", body: <p className="selectable">{toEngineError(failure).message}</p> });
    }
  };

  const askVerify = () => {
    const hasCtrlBundles = snapshot?.bundles.some((b) => b.status.kind === "installed" || b.status.kind === "olderCtrl") ?? false;
    setPrompt({
      title: "Verify game files with Steam?",
      body: (
        <>
          <p>Steam checks every Football Manager 27 file and downloads fresh copies of any that are missing or changed.</p>
          <p>
            {hasCtrlBundles
              ? "That includes the CTRL 27 bundles, which Steam swaps back for the game's originals. Install CTRL 27 again here afterwards."
              : "Changes other mods made to the game's own files are undone as well."}{" "}
            Your saves, skins folder and backups are not touched.
          </p>
        </>
      ),
      confirm: { label: "Verify with Steam", run: () => void runVerify() },
    });
  };

  const chooseFolder = async (kind: "game" | "user", path?: string) => {
    try {
      const client = await api();
      const picked =
        path ??
        (await client.pickFolder(
          kind === "game" ? "Choose the Football Manager 27 folder" : "Choose the Football Manager 27 user folder",
          kind === "game" ? snapshot?.game?.root : snapshot?.userDir,
        ));
      if (!picked) return;
      setError(null);
      if (kind === "game") await client.setGameDir(picked);
      else await client.setUserDir(picked);
      await refresh(false);
    } catch (failure) {
      setPrompt({ title: "That folder will not work", body: <p className="selectable">{toEngineError(failure).message}</p> });
    }
  };

  const openFolder = async (which: FolderKind) => {
    try {
      await (await api()).openFolder(which);
    } catch (failure) {
      setPrompt({ title: "Could not open the folder", body: <p>{toEngineError(failure).message}</p> });
    }
  };

  /** Runs one trophy operation behind the progress overlay, then says how it went. */
  const runTrophies = async (kind: "trophies" | "trophyUndo", work: (client: Api) => Promise<Prompt>) => {
    begin(kind);
    try {
      const done = await work(await api());
      setTask(null);
      await refreshTrophies();
      setPrompt(done);
    } catch (failure) {
      const engineError = toEngineError(failure);
      setTask(null);
      await refreshTrophies();
      // Cancelling is the user's own choice, so it is not shown as a failure.
      if (engineError.code !== "cancelled") {
        setPrompt({
          title: kind === "trophies" ? "The trophies were not set up" : "The trophy setup was not undone",
          body: <p className="selectable">{engineError.message}</p>,
        });
      }
    }
  };

  const describeTrophies = (report: TrophyReport): Prompt => ({
    title: `${plural(report.trophies, "trophy is", "trophies are")} set up`,
    body: (
      <>
        <p>
          {report.renamed > 0
            ? `${plural(report.renamed, "image")} renamed to <id>_trophy.png, and config.xml maps them for CTRL 27.`
            : "The images already had the right names. config.xml maps them for CTRL 27."}
        </p>
        {report.unmatched > 0 && (
          <p>
            {plural(report.unmatched, "image")} could not be matched to a competition, so{" "}
            {report.unmatched === 1 ? "it was" : "they were"} left alone.
          </p>
        )}
        <FileList names={[report.path]} />
        <p>If Football Manager 27 is open, use Reload Skin or restart the game to see them.</p>
      </>
    ),
  });

  const askInstallTrophies = (source: string, found?: TrophyFolder) =>
    setPrompt({
      title: "Install this trophy pack?",
      body: (
        <>
          <FileList names={[source]} />
          <p>
            {found ? `${plural(found.trophies, "trophy", "trophies")} found. The` : "Its"} images are copied to graphics/trophy in your user
            folder, renamed to &lt;id&gt;_trophy.png and mapped in config.xml for CTRL 27.
          </p>
          <p>Images already there are kept, unless the pack has a newer one for the same competition.</p>
        </>
      ),
      confirm: {
        label: "Install",
        run: () => void runTrophies("trophies", async (client) => describeTrophies(await client.installTrophies(source))),
      },
    });

  const askSetUpTrophies = (folder: TrophyFolder) =>
    setPrompt({
      title: "Set up this folder?",
      body: (
        <>
          <FileList names={[folder.path]} />
          <p>
            {plural(folder.trophies, "trophy", "trophies")} found.{" "}
            {folder.pending > 0
              ? `${plural(folder.pending, "image is", "images are")} renamed to <id>_trophy.png where ${folder.pending === 1 ? "it is" : "they are"}, and config.xml is rewritten to map them for CTRL 27.`
              : "config.xml is rewritten to map them for CTRL 27."}
          </p>
          <p>The original config.xml is kept beside the new one, and Undo puts the folder back as it was.</p>
          {folder.badName && (
            <Notice tone="warning" title="A folder named trophies does not work in the game">
              Football Manager 27 does not show trophies from a folder with that name. Rename it to trophy first, then choose it again.
            </Notice>
          )}
        </>
      ),
      confirm: {
        label: "Set up",
        run: () => void runTrophies("trophies", async (client) => describeTrophies(await client.setupTrophies(folder.path))),
      },
    });

  const askUndoTrophies = (folder: TrophyFolder) =>
    setPrompt({
      title: "Undo the trophy setup?",
      body: (
        <>
          <FileList names={[folder.path]} />
          <p>
            The images get their original names back and the original config.xml is restored. No images are removed. CTRL 27 shows its
            built-in trophy until the folder is set up again.
          </p>
        </>
      ),
      confirm: {
        label: "Undo",
        run: () =>
          void runTrophies("trophyUndo", async (client) => {
            const report = await client.undoTrophies(folder.path);
            return {
              title: "The trophy folder is back as it was",
              body: (
                <p>
                  {plural(report.renamed, "image")} renamed back
                  {report.configs > 0 ? ", and the original config.xml restored." : "."}
                </p>
              ),
            };
          }),
      },
    });

  const chooseTrophyPack = async () => {
    try {
      const picked = await (await api()).pickFile("Choose a trophy pack", ["zip"]);
      if (picked) askInstallTrophies(picked);
    } catch (failure) {
      setPrompt({ title: "That file will not work", body: <p className="selectable">{toEngineError(failure).message}</p> });
    }
  };

  // A folder inside graphics is set up where it is. Any other folder is a pack to copy in.
  const chooseTrophyFolder = async () => {
    try {
      const client = await api();
      const picked = await client.pickFolder("Choose a trophy folder", trophies?.defaultDir ?? snapshot?.userDir);
      if (!picked) return;
      const folder = await client.inspectTrophies(picked);
      if (folder.trophies === 0) {
        setPrompt({
          title: "No trophies were found there",
          body: (
            <>
              <FileList names={[picked]} />
              <p>A trophy pack has PNG images named by competition ID, such as 11.png, or a config.xml that maps them to competitions.</p>
            </>
          ),
        });
      } else if (!folder.inGraphics) {
        askInstallTrophies(picked, folder);
      } else if (folder.state === "ready") {
        await refreshTrophies();
        setPrompt({
          title: "That folder is already set up",
          body: (
            <>
              <p>{plural(folder.trophies, "trophy is", "trophies are")} named and mapped for CTRL 27. There is nothing to do.</p>
              {folder.badName && (
                <Notice tone="warning" title="A folder named trophies does not work in the game">
                  Football Manager 27 does not show trophies from a folder with that name. Close the game, then rename it to trophy.
                </Notice>
              )}
            </>
          ),
        });
      } else {
        askSetUpTrophies(folder);
      }
    } catch (failure) {
      setPrompt({ title: "That folder will not work", body: <p className="selectable">{toEngineError(failure).message}</p> });
    }
  };

  const openTrophyFolder = async (path: string) => {
    try {
      await (await api()).openTrophyFolder(path);
    } catch (failure) {
      setPrompt({ title: "Could not open the folder", body: <p>{toEngineError(failure).message}</p> });
    }
  };

  const openLink = (url: string) => void api().then((client) => client.openLink(url).catch(() => {}));

  const cancelTask = async () => {
    setTask((current) => (current ? { ...current, cancelling: true } : current));
    await (await api()).cancel();
  };

  const firstRun = snapshot?.home === "needsFolders";
  const mac = snapshot ? snapshot.platform === "mac" : /Mac/i.test(navigator.userAgent);

  return (
    <div className="relative flex h-full flex-col overflow-hidden bg-bg">
      <TitleBar
        tab={tab}
        onTab={setTab}
        mac={mac}
        tabsDisabled={task !== null}
        maximised={maximised}
        onMinimise={() => void api().then((client) => client.minimise())}
        onToggleMaximise={() => void api().then((client) => client.toggleMaximise())}
        onClose={() => void api().then((client) => client.close())}
      />

      <main className="relative flex min-h-0 flex-1 flex-col">
        {tab === "home" &&
          (firstRun && snapshot ? (
            <FirstRun
              snapshot={snapshot}
              error={error}
              onPickGame={(path) => void chooseFolder("game", path)}
              onBrowseGame={() => void chooseFolder("game")}
              onBrowseUser={() => void chooseFolder("user")}
            />
          ) : (
            <Home
              snapshot={snapshot}
              loading={loading}
              error={error}
              appUpdate={appUpdate}
              onInstall={() => void runInstall(false)}
              onInstallAnyway={askInstallAnyway}
              onRefresh={() => {
                setError(null);
                void refresh(true);
              }}
              onChangelog={() => setTab("changelog")}
              onAppUpdate={() => void runAppUpdate()}
              onRelaunchElevated={() => void api().then((client) => client.relaunchElevated())}
              onOpenLink={openLink}
              onVerify={askVerify}
              onDismissError={() => setError(null)}
            />
          ))}
        {tab === "changelog" && <Changelog snapshot={snapshot} onOpenLink={openLink} />}
        {tab === "extras" && (
          <Extras
            snapshot={snapshot}
            trophies={trophies}
            onOpenLink={openLink}
            onInstallTrophies={() => void chooseTrophyPack()}
            onChooseTrophyFolder={() => void chooseTrophyFolder()}
            onSetUpTrophies={askSetUpTrophies}
            onUndoTrophies={askUndoTrophies}
            onOpenTrophyFolder={(path) => void openTrophyFolder(path)}
          />
        )}
        {tab === "settings" && (
          <Settings
            snapshot={snapshot}
            appUpdate={appUpdate}
            checkingAppUpdate={checkingAppUpdate}
            appUpdateNote={appUpdateNote}
            onChangeGame={() => void chooseFolder("game")}
            onChangeUser={() => void chooseFolder("user")}
            onOpenFolder={(which) => void openFolder(which)}
            onRestore={askRestore}
            onVerify={askVerify}
            onUninstall={askUninstall}
            onCheckAppUpdate={() => void checkAppUpdate(true)}
            onAppUpdate={() => void runAppUpdate()}
          />
        )}

        {task && (
          <ProgressOverlay
            title={task.title}
            progress={task.progress}
            log={task.log}
            cancelling={task.cancelling}
            onCancel={() => void cancelTask()}
          />
        )}
      </main>

      {prompt && !task && (
        <Dialog
          title={prompt.title}
          onClose={() => setPrompt(null)}
          actions={
            prompt.confirm ? (
              <>
                <Button onClick={() => setPrompt(null)}>Cancel</Button>
                <Button variant={prompt.confirm.danger ? "danger" : "primary"} onClick={prompt.confirm.run}>
                  {prompt.confirm.label}
                </Button>
              </>
            ) : (
              <Button variant="primary" onClick={() => setPrompt(null)}>
                Done
              </Button>
            )
          }
        >
          {prompt.body}
        </Dialog>
      )}
    </div>
  );
}
