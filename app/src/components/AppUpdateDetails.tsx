import { useState } from "react";
import { useI18n } from "../i18n";
import { appNotes } from "../lib/appNotes";
import type { AppUpdate } from "../lib/types";

export function AppUpdateDetails({ update }: { update: AppUpdate }) {
  const { t } = useI18n();
  const [expanded, setExpanded] = useState(false);
  const notes = appNotes(update.notes);

  return (
    <>
      <p className="flex items-center gap-3 text-[17px] font-medium tabular-nums">
        {update.currentVersion}
        <span aria-hidden className="text-text-faint">→</span>
        <span className="text-primary">{update.version}</span>
      </p>
      <p>{t.update.restart}</p>
      {notes.length > 0 && (
        <div className="border-t border-line">
          <button
            type="button"
            className="group flex min-h-11 w-full items-center justify-between text-left font-medium text-text transition-colors hover:text-primary focus-visible:-outline-offset-2"
            aria-expanded={expanded}
            aria-controls={expanded ? "app-release-notes" : undefined}
            onClick={() => setExpanded(!expanded)}
          >
            {t.update.notes}
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="transition-transform duration-150 ease-out group-aria-expanded:rotate-180" aria-hidden>
              <path d="m4 6 4 4 4-4" />
            </svg>
          </button>
          {expanded && (
            <div id="app-release-notes" lang="en" tabIndex={0} className="scroll-area selectable max-h-[30vh] space-y-2 rounded-button bg-bg p-3 text-[13px] [overflow-wrap:anywhere] focus-visible:-outline-offset-2">
              {notes.map(({ text, heading, bullet }, index) => heading ? (
                <h3 key={index} className="pt-1 font-semibold text-text first:pt-0">{text}</h3>
              ) : (
                <p key={index} className="flex gap-2">{bullet && <span aria-hidden>•</span>}{text}</p>
              ))}
            </div>
          )}
        </div>
      )}
    </>
  );
}
