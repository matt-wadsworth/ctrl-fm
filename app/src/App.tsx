import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { ProgressOverlay } from "./components/ProgressOverlay";
import { TitleBar, type Tab } from "./components/TitleBar";
import { Button, Dialog, FileList } from "./components/ui";
import { api, toEngineError } from "./lib/api";
import { plural } from "./lib/format";
import type { AppUpdate, EngineError, FolderKind, Progress, RestoreReport, Snapshot } from "./lib/types";
import { Changelog } from "./screens/Changelog";
import { FirstRun } from "./screens/FirstRun";
import { Home } from "./screens/Home";
import { Settings } from "./screens/Settings";

type TaskKind = "install" | "restore" | "uninstall" | "appUpdate";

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
