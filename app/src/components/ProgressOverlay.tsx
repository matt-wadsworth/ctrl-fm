import { useEffect, useRef, useState } from "react";
import type { Progress } from "../lib/types";
import { useI18n } from "../i18n";
import { Button } from "./ui";

/**
 * Covers the whole window while files are being changed. Cancel is safe
 * until the swap step, and the button says so by going away at that point.
 */
export function ProgressOverlay({
  title,
  progress,
  log,
  cancelling,
  onCancel,
}: {
  title: string;
  progress: Progress | null;
  log: string[];
  cancelling: boolean;
  onCancel: () => void;
}) {
  const { t } = useI18n();
  const [details, setDetails] = useState(false);
  const logEnd = useRef<HTMLDivElement>(null);
  const percent = Math.round(progress?.percent ?? 0);
  const cancellable = progress?.cancellable ?? true;

  useEffect(() => {
    if (details) logEnd.current?.scrollIntoView({ block: "end" });
  }, [details, log.length]);

  return (
    <div
      className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-bg/95 px-10 backdrop-blur-sm [animation:fade_150ms_ease-out]"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="w-full max-w-[560px]">
        <p className="label">{title}</p>
        <div className="mt-1 flex items-end justify-between gap-6">
          <h2 className="text-[26px] font-semibold leading-tight text-text" aria-live="polite">
            {cancelling ? t.progress.cancelling : (progress?.label ?? t.progress.gettingReady)}
          </h2>
          <p className="text-[26px] font-semibold leading-tight tabular-nums text-text" aria-hidden>
            {percent}%
          </p>
        </div>

        {/* Slim 6 px bar. */}
        <div
          className="relative mt-4 h-1.5 overflow-hidden rounded-full bg-fill"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percent}
          aria-label={progress?.label ?? title}
        >
          <div
            className="h-full rounded-full bg-primary transition-[width] duration-200 ease-out"
            style={{ width: `${progress?.percent ?? 0}%` }}
          />
          {!progress && <div className="absolute inset-y-0 w-1/4 rounded-full bg-primary [animation:sweep_1.2s_ease-in-out_infinite]" />}
        </div>

        <p className="mt-3 h-5 truncate text-[13px] text-text-faint">{progress?.detail}</p>

        <div className="mt-6 flex items-center justify-between">
          <Button variant="ghost" size="sm" aria-expanded={details} onClick={() => setDetails((open) => !open)}>
            {details ? t.progress.hideDetails : t.progress.details}
          </Button>
          {cancellable ? (
            <Button variant="secondary" size="sm" disabled={cancelling} onClick={onCancel}>
              {t.common.cancel}
            </Button>
          ) : (
            <p className="text-[13px] text-text-faint">{t.progress.almostDone}</p>
          )}
        </div>

        {details && (
          <div className="scroll-area selectable mt-3 h-36 rounded-button bg-bg-dark p-3 font-mono text-[12px] leading-relaxed text-text-soft">
            {log.length === 0 ? <p className="text-text-faint">{t.progress.nothingLogged}</p> : log.map((line, index) => <p key={index}>{line}</p>)}
            <div ref={logEnd} />
          </div>
        )}
      </div>
    </div>
  );
}
