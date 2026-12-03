import type { ReactNode } from "react";
import { Badge, Button, Card, Notice, OpenButton, Row } from "../components/ui";
import { plural } from "../lib/format";
import type { Snapshot, TrophyFolder, TrophyStatus } from "../lib/types";

export const TROPHY_PACK_URL = "https://sortitoutsi.net/graphics/style/32/trophies-megapack";

interface ExtrasProps {
  snapshot: Snapshot | null;
  trophies: TrophyStatus | null;
  onOpenLink: (url: string) => void;
  onInstallTrophies: () => void;
  onChooseTrophyFolder: () => void;
  onSetUpTrophies: (folder: TrophyFolder) => void;
  onUndoTrophies: (folder: TrophyFolder) => void;
  onOpenTrophyFolder: (path: string) => void;
}

/** Optional additions to the skin. Each one gets a card of its own: what it is, what you have, and how to add it. */
export function Extras(props: ExtrasProps) {
  const { snapshot, trophies } = props;
  const noUserDir = !!snapshot && !snapshot.userDir;
  const folders = trophies?.folders ?? [];
  const installed = folders.some((folder) => folder.isDefault && folder.trophies > 0);

  return (
    <div className="scroll-area min-h-0 flex-1 px-10 py-8">
      <div className="mx-auto max-w-[720px]">
        <h1 className="title">Extras</h1>

        <div className="mt-6 space-y-3">
          <Card>
            <h2 className="card-title">Trophies</h2>
            <p className="mt-1 text-text-soft">
              CTRL 27 shows each competition's own trophy when you have a trophy pack. Without one, it shows a built-in trophy.
            </p>

            {noUserDir && (
              <Notice tone="warning" title="The user folder is not known yet" className="mt-4">
                Trophies go in its graphics folder. Choose the user folder in Settings first.
              </Notice>
            )}

            <h3 className="label mt-6">Your trophy pack</h3>
            <div className="mt-2 rounded-button bg-surface-raised p-4 [&>:first-child]:mt-0">
              {folders.length > 0 ? (
                folders.map((folder) => (
                  <Row
                    key={folder.path}
                    title={folderName(folder.path)}
                    status={<StatusBadge folder={folder} />}
                    detail={describe(folder)}
                    value={folder.path}
                    actions={
                      <>
                        {folder.state !== "missing" && (
                          <OpenButton label="Open the trophy folder" onClick={() => props.onOpenTrophyFolder(folder.path)} />
                        )}
                        {folder.canUndo && folder.state === "ready" && (
                          <Button size="sm" onClick={() => props.onUndoTrophies(folder)}>
                            Undo
                          </Button>
                        )}
                        {folder.state === "needsSetup" && (
                          <Button size="sm" variant="primary" onClick={() => props.onSetUpTrophies(folder)}>
                            Set up
                          </Button>
                        )}
                      </>
                    }
                  />
                ))
              ) : (
                <p className="text-[13px] text-text-soft">No trophy pack yet. Follow the steps below to add one.</p>
              )}
            </div>

            {folders.some((folder) => folder.badName) && (
              <Notice tone="warning" title="A folder named trophies does not work in the game" className="mt-3">
                Football Manager 27 does not show trophies from a folder with that name. Close the game, then rename the folder to trophy,
                or install the pack again below and remove the old folder.
              </Notice>
            )}

            <h3 className="label mt-6">{installed ? "Update or replace the pack" : "Add a pack"}</h3>
            <ol className="mt-2">
              <Step
                number={1}
                title={
                  <>
                    Download the sortitoutsi Trophies Megapack
                    <Badge className="bg-primary/15 text-primary">Recommended</Badge>
                  </>
                }
                body="Other packs work too, when their images are named by competition ID or mapped in a config.xml."
                button={
                  <Button size="sm" onClick={() => props.onOpenLink(TROPHY_PACK_URL)}>
                    Get the pack
                  </Button>
                }
              />
              <Step
                number={2}
                title="Install the ZIP"
                body="Its images are copied to graphics/trophy, renamed and mapped for CTRL 27."
                button={
                  <Button size="sm" variant={installed ? "secondary" : "primary"} disabled={noUserDir} onClick={props.onInstallTrophies}>
                    Choose ZIP
                  </Button>
                }
              />
            </ol>

            <div className="mt-4 flex items-center gap-4 border-t border-line pt-4">
              <p className="min-w-0 flex-1 text-[13px] text-text-soft">
                Extracted a pack yourself, or already have a trophy folder in graphics?
              </p>
              <Button size="sm" variant="ghost" disabled={noUserDir} onClick={props.onChooseTrophyFolder}>
                Use a folder
              </Button>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

/** One numbered step in a short sequence, with its button. */
function Step({ number, title, body, button }: { number: number; title: ReactNode; body: string; button: ReactNode }) {
  return (
    <li className="flex items-center gap-4 py-3 first:pt-1 last:pb-1">
      <span
        className="flex size-7 shrink-0 items-center justify-center rounded-full bg-fill text-[13px] font-semibold tabular-nums text-text"
        aria-hidden
      >
        {number}
      </span>
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 font-medium text-text">{title}</p>
        <p className="mt-0.5 text-[13px] text-text-soft">{body}</p>
      </div>
      {button}
    </li>
  );
}

function folderName(path: string): string {
  return path.split(/[\\/]/).filter(Boolean).pop() ?? path;
}

const STATUS: Record<TrophyFolder["state"], { label: string; className: string }> = {
  ready: { label: "Ready", className: "bg-positive/15 text-positive" },
  needsSetup: { label: "Needs setup", className: "bg-warning/15 text-warning" },
  empty: { label: "Empty", className: "bg-fill text-text-soft" },
  missing: { label: "Not installed", className: "bg-fill text-text-soft" },
};

function StatusBadge({ folder }: { folder: TrophyFolder }) {
  const { label, className } = STATUS[folder.state];
  return (
    <Badge dot className={className}>
      {label}
    </Badge>
  );
}

/** The count beside the status badge. The badge already says the state. */
function describe(folder: TrophyFolder): string | undefined {
  switch (folder.state) {
    case "missing":
      return undefined;
    case "empty":
      return "No trophy images found";
    case "needsSetup":
    case "ready": {
      const count = plural(folder.trophies, "trophy", "trophies");
      return folder.unmatched > 0 ? `${count} · ${folder.unmatched.toLocaleString()} unmatched` : count;
    }
  }
}
