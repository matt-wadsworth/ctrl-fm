import type { ReactNode } from "react";
import { Button, Card, FolderIcon } from "../components/ui";
import { formatBytes, plural, storeName } from "../lib/format";
import type { AppUpdate, FolderKind, Snapshot } from "../lib/types";

interface SettingsProps {
  snapshot: Snapshot | null;
  appUpdate: AppUpdate | null;
  checkingAppUpdate: boolean;
  appUpdateNote: string | null;
  onChangeGame: () => void;
  onChangeUser: () => void;
  onOpenFolder: (which: FolderKind) => void;
  onRestore: () => void;
  onVerify: () => void;
  onUninstall: () => void;
  onCheckAppUpdate: () => void;
  onAppUpdate: () => void;
}

export function Settings(props: SettingsProps) {
  const { snapshot } = props;
  const hasCtrlFiles =
    !!snapshot && (snapshot.installedVersion !== null || snapshot.bundles.some((b) => b.status.kind === "installed" || b.status.kind === "olderCtrl"));
  const busyGame = snapshot?.gameRunning ?? false;

  return (
    <div className="scroll-area min-h-0 flex-1 px-10 py-8">
      <div className="mx-auto max-w-[720px]">
        <h1 className="title">Settings</h1>

        <div className="mt-6 space-y-3">
          <Card>
            <h2 className="label">Folders</h2>
            <Row
              title="Game folder"
              detail={
                snapshot?.game
                  ? `${storeName(snapshot.game.store)}${snapshot.gameVersion ? `, version ${snapshot.gameVersion}` : ""}`
                  : undefined
              }
              value={snapshot?.game?.root ?? "Not found"}
              actions={
                <>
                  {snapshot?.game && <OpenButton label="Open the game folder" onClick={() => props.onOpenFolder("game")} />}
                  <Button size="sm" onClick={props.onChangeGame}>
                    Change
                  </Button>
                </>
              }
            />
            <Row
              title="User folder"
              detail="CTRL 27 goes in its skins folder"
              value={snapshot?.userDir ?? "Not found"}
              actions={
                <>
                  {snapshot?.userDir && <OpenButton label="Open the user folder" onClick={() => props.onOpenFolder("user")} />}
                  <Button size="sm" onClick={props.onChangeUser}>
                    Change
                  </Button>
                </>
              }
            />
          </Card>

          <Card>
            <h2 className="label">Backups</h2>
            <Row
              title="Original bundles"
              detail={
                snapshot && snapshot.backup.files > 0
                  ? `${plural(snapshot.backup.files, "file")}, ${formatBytes(snapshot.backup.bytes)}`
                  : "Nothing backed up yet"
              }
              value={snapshot?.backup.path ?? ""}
              actions={<OpenButton label="Open the backup folder" onClick={() => props.onOpenFolder("backups")} />}
            />
            <Action
              title="Restore original bundles"
              body="Puts the game's own bundles back and keeps the skin folder. A file the game has already replaced is left alone."
              button={
                <Button size="sm" disabled={!hasCtrlFiles || busyGame} onClick={props.onRestore}>
                  Restore
                </Button>
              }
            />
            {snapshot?.game?.steamAppId && (
              <Action
                title="Verify game files with Steam"
                body="Steam replaces any game file that is missing or changed, CTRL 27 bundles included. Use it when the game will not load or files are reported as changed."
                button={
                  <Button size="sm" disabled={busyGame} onClick={props.onVerify}>
                    Verify
                  </Button>
                }
              />
            )}
            <Action
              title="Uninstall CTRL 27"
              body="Restores the original bundles and removes the skin files this app installed. Nothing else is removed."
              button={
                <Button size="sm" variant="danger" disabled={!hasCtrlFiles || busyGame} onClick={props.onUninstall}>
                  Uninstall
                </Button>
              }
            />
            {busyGame && <p className="mt-3 text-[13px] text-warning">Close Football Manager 27 to restore or uninstall.</p>}
          </Card>

          <Card>
            <h2 className="label">App</h2>
            <Action
              title={`CTRL Companion ${snapshot?.appVersion ?? ""}`}
              body={
                props.appUpdate
                  ? `Version ${props.appUpdate.version} is available.`
                  : (props.appUpdateNote ?? "The app checks for a new version each time it opens. Nothing installs without you pressing a button.")
              }
              button={
                props.appUpdate ? (
                  <Button size="sm" variant="primary" onClick={props.onAppUpdate}>
                    Update the app
                  </Button>
                ) : (
                  <Button size="sm" disabled={props.checkingAppUpdate} onClick={props.onCheckAppUpdate}>
                    {props.checkingAppUpdate ? "Checking" : "Check for updates"}
                  </Button>
                )
              }
            />
            <Action
              title="Logs"
              body="A plain text record of what the app did. Attach it when you report a problem. It holds file paths and nothing else about you."
              button={
                <Button size="sm" onClick={() => props.onOpenFolder("logs")}>
                  Open log folder
                </Button>
              }
            />
            <p className="mt-4 border-t border-line pt-3 text-[12px] text-text-faint">
              CTRL Companion only connects to GitHub, to read the release list and download files. It sends no data about you. Fonts: Big
              Shoulders and Inter, under the SIL Open Font License.
            </p>
          </Card>
        </div>
      </div>
    </div>
  );
}

function Row({ title, detail, value, actions }: { title: string; detail?: string; value: string; actions: ReactNode }) {
  return (
    <div className="mt-3 flex items-center gap-4 border-t border-line pt-3 first-of-type:border-t-0 first-of-type:pt-0">
      <div className="min-w-0 flex-1">
        <p className="font-medium text-text">
          {title}
          {detail && <span className="ml-2 text-[13px] font-normal text-text-faint">{detail}</span>}
        </p>
        <p className="selectable mt-0.5 truncate font-mono text-[12px] text-text-soft" title={value}>
          {value}
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-2">{actions}</div>
    </div>
  );
}

function Action({ title, body, button }: { title: string; body: string; button: ReactNode }) {
  return (
    <div className="mt-3 flex items-center gap-4 border-t border-line pt-3">
      <div className="min-w-0 flex-1">
        <p className="font-medium text-text">{title}</p>
        <p className="mt-0.5 text-[13px] text-text-soft">{body}</p>
      </div>
      {button}
    </div>
  );
}

function OpenButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <Button size="sm" variant="ghost" className="w-9 px-0" aria-label={label} title={label} onClick={onClick}>
      <FolderIcon />
    </Button>
  );
}
