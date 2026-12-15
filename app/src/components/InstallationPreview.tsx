import { useState } from "react";
import { useI18n } from "../i18n";
import { formatBytes } from "../lib/format";
import type { Snapshot } from "../lib/types";
import { Button, Dialog, FolderIcon, Notice } from "./ui";

export function InstallationPreview({ snapshot, onClose, onConfirm }: {
  snapshot: Snapshot;
  onClose: () => void;
  onConfirm: () => void;
}) {
  const { t, lang } = useI18n();
  const { preview, home, skin, bundles, downloadBytes } = snapshot;
  const [expanded, setExpanded] = useState(home === "gameUpdated");
  if (!preview) return null;

  const p = t.preview;
  const warning = t.dialogs.installAnyway;
  const force = home === "gameUpdated";
  const version = snapshot.latestVersion ?? "";
  const confirm = force ? warning.confirm
    : home === "repair" ? t.home.repair.button
    : home === "updateAvailable" ? t.home.updateAvailable.button(version)
    : t.home.notInstalled.button;
  const changed = bundles
    .filter((b) => b.status.kind !== "installed" && b.status.kind !== "missing")
    .sort((a, b) => Number(b.status.kind === "unknown") - Number(a.status.kind === "unknown"));
  const backups = new Set(preview.newBackups);
  const mixed = backups.size > 0 && backups.size < changed.length;
  const space = downloadBytes + preview.backupBytes + preview.bundleBytes + preview.skinEstimate;
  const skinAction = skin === "notInstalled" ? p.installSkin : skin === "modified" ? p.repairSkin
    : skin === "outdated" ? p.updateSkin : null;

  return (
    <Dialog
      wide
      title={
        <span className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          {force ? warning.title : p.title}
          <span className="text-[13px] font-medium tabular-nums text-text-faint">CTRL 27 {version}</span>
        </span>
      }
      onClose={onClose}
      actions={
        <>
          <Button data-initial-focus onClick={onClose}>{t.common.cancel}</Button>
          <Button variant={force ? "danger" : "primary"} onClick={onConfirm}>{confirm}</Button>
        </>
      }
    >
      {force && (
        <Notice tone="warning" className="!bg-bg">
          <p>{warning.body(version)}</p>
          <p className="mt-2">{warning.risk}</p>
          <p className="mt-2 font-medium text-warning">{warning.safer}</p>
        </Notice>
      )}
      <dl className="grid grid-cols-2 divide-x divide-line rounded-button bg-bg py-3.5 text-[13px]">
        {([[p.download, downloadBytes], [p.space, space]] as const).map(([label, bytes]) => (
          <div key={label} className="flex flex-col justify-between px-4">
            <dt className="text-text-faint">{label}</dt>
            <dd className="mt-1 text-[22px] font-semibold leading-tight tabular-nums text-text">{formatBytes(bytes, lang)}</dd>
          </div>
        ))}
      </dl>

      <div className="divide-y divide-line text-[14px]">
        {skinAction && (
          <p className="flex items-center gap-3 py-3">
            <span className="text-text-faint"><FolderIcon /></span>
            {skinAction}
          </p>
        )}
        {changed.length > 0 && (
          <div className="flex items-center gap-3 py-3">
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 text-text-faint" aria-hidden>
              <path d="M9 1.75 15 4v4.5c0 3.6-2.7 6-6 7.75-3.3-1.75-6-4.15-6-7.75V4z" />
              <path d="m6.5 8.7 1.7 1.8 3.4-3.6" />
            </svg>
            {p.backups}
            <span className="ml-auto font-semibold tabular-nums text-text">{backups.size}</span>
          </div>
        )}
        {changed.length > 0 && (
          <div>
            <button
              type="button"
              className="group flex min-h-11 w-full items-center gap-3 py-2 text-left outline-offset-[-2px] transition-colors hover:text-text"
              aria-expanded={expanded}
              aria-controls="review-files"
              onClick={() => setExpanded(!expanded)}
            >
              <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 text-text-faint" aria-hidden>
                <path d="M4 2h6l4 4v10H4zM10 2v4h4M7 9h4M7 12h4" />
              </svg>
              <span>{p.replace} <span className="font-semibold tabular-nums text-text">({changed.length})</span></span>
              <span className="ml-auto flex shrink-0 items-center gap-1.5 text-[13px] font-medium text-primary group-hover:underline">
                {expanded ? p.hide : p.show}
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="transition-transform duration-150 ease-out group-aria-expanded:rotate-180" aria-hidden>
                  <path d="m3 5 4 4 4-4" />
                </svg>
              </span>
            </button>
            <ul
              id="review-files"
              aria-label={p.replace}
              hidden={!expanded}
              tabIndex={expanded ? 0 : undefined}
              className="scroll-area selectable max-h-[clamp(80px,calc(100vh-440px),224px)] divide-y divide-line rounded-button bg-bg px-3 text-[12px] focus-visible:-outline-offset-2"
            >
              {changed.map((bundle) => (
                <li key={bundle.name} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 py-2">
                  <span className="font-mono [overflow-wrap:anywhere]">{bundle.name}</span>
                  <span className="flex max-w-36 flex-col text-right font-medium">
                    {bundle.status.kind === "unknown" && <span className="text-warning">{p.unknown}</span>}
                    {mixed && backups.has(bundle.name) && <span className="text-positive">{p.backup}</span>}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </Dialog>
  );
}
