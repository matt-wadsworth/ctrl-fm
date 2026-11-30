import { Button, Card } from "../components/ui";
import { formatDate } from "../lib/format";
import type { Snapshot } from "../lib/types";

/** Release notes for each version, read from the signed manifest. */
export function Changelog({ snapshot, onOpenLink }: { snapshot: Snapshot | null; onOpenLink: (url: string) => void }) {
  const entries = snapshot?.changelog ?? [];

  return (
    <div className="scroll-area min-h-0 flex-1 px-10 py-8">
      <div className="mx-auto max-w-[720px]">
        <div className="flex items-center justify-between gap-4">
          <h1 className="title">Changelog</h1>
          {snapshot?.notesUrl && (
            <Button variant="ghost" size="sm" onClick={() => onOpenLink(snapshot.notesUrl!)}>
              Open the release on GitHub
            </Button>
          )}
        </div>

        {entries.length === 0 ? (
          <Card className="mt-6">
            <p className="font-semibold text-text">No release notes yet</p>
            <p className="mt-1 text-text-soft">
              {snapshot?.manifestError ?? "Release notes appear here once the app has loaded the latest release information."}
            </p>
          </Card>
        ) : (
          <div className="mt-6 space-y-3">
            {entries.map((entry) => {
              const installed = entry.version === snapshot?.installedVersion;
              const latest = entry.version === snapshot?.latestVersion;
              return (
                <Card key={entry.version}>
                  <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                    <h2 className="text-[17px] font-semibold text-text">{entry.version}</h2>
                    <p className="text-[13px] text-text-faint">{formatDate(entry.date)}</p>
                    <span className="flex-1" />
                    {installed && <Badge className="bg-positive/15 text-positive">Installed</Badge>}
                    {latest && !installed && <Badge className="bg-primary/15 text-primary">Latest</Badge>}
                  </div>
                  {entry.sections.map((section) => (
                    <div key={section.title} className="mt-4">
                      <h3 className="label">{section.title}</h3>
                      <ul className="selectable mt-1.5 space-y-1.5 text-text-soft">
                        {section.items.map((item) => (
                          <li key={item} className="flex gap-2.5">
                            <span className="mt-[9px] h-1 w-1 shrink-0 rounded-full bg-text-faint" aria-hidden />
                            <span>{renderItem(item)}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

function Badge({ children, className }: { children: string; className: string }) {
  return <span className={`rounded-full px-2.5 py-0.5 text-[12px] font-medium ${className}`}>{children}</span>;
}

/**
 * Changelog lines are written as "Area - What changed". The area is shown
 * stronger. Backticks become code. Nothing else is interpreted, so the text
 * is never treated as markup.
 */
function renderItem(item: string) {
  const split = item.indexOf(" - ");
  const area = split > 0 && split < 40 ? item.slice(0, split) : null;
  const rest = area ? item.slice(split + 3) : item;
  const parts = rest.split("`");
  return (
    <>
      {area && <strong className="font-semibold text-text">{area}: </strong>}
      {parts.map((part, index) =>
        index % 2 === 1 ? (
          <code key={index} className="rounded bg-fill px-1 py-0.5 font-mono text-[12px] text-text">
            {part}
          </code>
        ) : (
          part
        ),
      )}
    </>
  );
}
