import type { ReactNode } from "react";
import { Badge, Button, Card, Notice, OpenButton, Row } from "../components/ui";
import { useI18n, type Strings } from "../i18n";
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
  const { t } = useI18n();
  const { snapshot, trophies } = props;
  const noUserDir = !!snapshot && !snapshot.userDir;
  const folders = trophies?.folders ?? [];
  const installed = folders.some((folder) => folder.isDefault && folder.trophies > 0);

  return (
    <div className="scroll-area min-h-0 flex-1 px-10 py-8">
      <div className="mx-auto max-w-[720px]">
        <h1 className="title">{t.extras.title}</h1>

        <div className="mt-6 space-y-3">
          <Card>
            <h2 className="card-title">{t.extras.trophies}</h2>
            <p className="mt-1 text-text-soft">
              {t.extras.intro}
            </p>

            {noUserDir && (
              <Notice tone="warning" title={t.extras.noUserDirTitle} className="mt-4">
                {t.extras.noUserDirBody}
              </Notice>
            )}

            <h3 className="label mt-6">{t.extras.yourPack}</h3>
            <div className="mt-2 rounded-button bg-surface-raised p-4 [&>:first-child]:mt-0">
              {folders.length > 0 ? (
                folders.map((folder) => (
                  <Row
                    key={folder.path}
                    title={folderName(folder.path)}
                    status={<StatusBadge folder={folder} t={t} />}
                    detail={describe(folder, t)}
                    value={folder.path}
                    actions={
                      <>
                        {folder.state !== "missing" && (
                          <OpenButton label={t.extras.openFolder} onClick={() => props.onOpenTrophyFolder(folder.path)} />
                        )}
                        {folder.canUndo && folder.state === "ready" && (
                          <Button size="sm" onClick={() => props.onUndoTrophies(folder)}>
                            {t.extras.undo}
                          </Button>
                        )}
                        {folder.state === "needsSetup" && (
                          <Button size="sm" variant="primary" onClick={() => props.onSetUpTrophies(folder)}>
                            {t.extras.setUp}
                          </Button>
                        )}
                      </>
                    }
                  />
                ))
              ) : (
                <p className="text-[13px] text-text-soft">{t.extras.noPack}</p>
              )}
            </div>

            {folders.some((folder) => folder.badName) && (
              <Notice tone="warning" title={t.extras.badNameTitle} className="mt-3">
                {t.extras.badNameBody}
              </Notice>
            )}

            <h3 className="label mt-6">{installed ? t.extras.updatePack : t.extras.addPack}</h3>
            <ol className="mt-2">
              <Step
                number={1}
                title={
                  <>
                    {t.extras.downloadPack}
                    <Badge className="bg-primary/15 text-primary">{t.extras.recommended}</Badge>
                  </>
                }
                body={t.extras.otherPacks}
                button={
                  <Button size="sm" onClick={() => props.onOpenLink(TROPHY_PACK_URL)}>
                    {t.extras.getPack}
                  </Button>
                }
              />
              <Step
                number={2}
                title={t.extras.installZip}
                body={t.extras.installZipBody}
                button={
                  <Button size="sm" variant={installed ? "secondary" : "primary"} disabled={noUserDir} onClick={props.onInstallTrophies}>
                    {t.extras.chooseZip}
                  </Button>
                }
              />
            </ol>

            <div className="mt-4 flex items-center gap-4 border-t border-line pt-4">
              <p className="min-w-0 flex-1 text-[13px] text-text-soft">
                {t.extras.ownFolder}
              </p>
              <Button size="sm" variant="ghost" disabled={noUserDir} onClick={props.onChooseTrophyFolder}>
                {t.extras.useFolder}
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

const STATUS_CLASS: Record<TrophyFolder["state"], string> = {
  ready: "bg-positive/15 text-positive",
  needsSetup: "bg-warning/15 text-warning",
  empty: "bg-fill text-text-soft",
  missing: "bg-fill text-text-soft",
};

function StatusBadge({ folder, t }: { folder: TrophyFolder; t: Strings }) {
  return (
    <Badge dot className={STATUS_CLASS[folder.state]}>
      {t.extras.states[folder.state]}
    </Badge>
  );
}

/** The count beside the status badge. The badge already says the state. */
function describe(folder: TrophyFolder, t: Strings): string | undefined {
  switch (folder.state) {
    case "missing":
      return undefined;
    case "empty":
      return t.extras.noImages;
    case "needsSetup":
    case "ready": {
      const count = t.extras.trophyCount(folder.trophies);
      return folder.unmatched > 0 ? `${count} · ${t.extras.unmatched(folder.unmatched)}` : count;
    }
  }
}
