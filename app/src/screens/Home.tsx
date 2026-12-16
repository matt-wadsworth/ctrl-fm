import type { ReactNode } from "react";
import plate from "../assets/home/plate.webp";
import players from "../assets/home/players.webp";
import { Button, CheckIcon, Notice, Spinner } from "../components/ui";
import { useI18n, type Strings } from "../i18n";
import { formatBytes, formatDate } from "../lib/format";
import type { AppUpdate, EngineError, Snapshot } from "../lib/types";

const MANUAL_STEPS = "https://github.com/matt-wadsworth/ctrl-fm#manual-install";
const TROUBLESHOOTING = "https://github.com/matt-wadsworth/ctrl-fm#troubleshooting";
const WINDOWS_SECURITY = "windowsdefender://ransomwareprotection";
const VERIFY_FILES = "https://help.steampowered.com/en/faqs/view/0C48-FCBD-DA71-93EB";

interface HomeProps {
  snapshot: Snapshot | null;
  loading: boolean;
  error: EngineError | null;
  appUpdate: AppUpdate | null;
  onCopyDiagnostics: () => void;
  onLaunch: () => void;
  launching: boolean;
  onInstall: () => void;
  onRefresh: () => void;
  onChangelog: () => void;
  onAppUpdate: () => void;
  onRelaunchElevated: () => void;
  onOpenLink: (url: string) => void;
  onVerify: () => void;
  onDismissError: () => void;
  /** Shows an engine message in the app's language. */
  engine: (message: string) => string;
}

interface View {
  status: string;
  tone: "positive" | "primary" | "warning" | "neutral";
  headline: string;
  body: ReactNode;
  primary: { label: string; onClick: () => void; disabled?: boolean; done?: boolean } | null;
}

function describe(snapshot: Snapshot, props: HomeProps, t: Strings, lang: string): View {
  const h = t.home;
  const latest = snapshot.latestVersion ?? "";
  const size = formatBytes(snapshot.downloadBytes, lang);
  const blockedByGame = snapshot.gameRunning;
  const install = { onClick: props.onInstall, disabled: blockedByGame };
  const builds = t.common.or(snapshot.gameBuilds);
  const gameVersion = snapshot.gameVersion ?? "";
  const launcher = snapshot.game && snapshot.game.store !== "manual" ? t.stores[snapshot.game.store] : h.yourLauncher;
  const checkAgain = { label: t.common.checkAgain, onClick: props.onRefresh };

  switch (snapshot.home) {
    case "notInstalled":
      return {
        status: h.notInstalled.status,
        tone: "neutral",
        headline: h.notInstalled.headline(latest),
        body: h.notInstalled.body(size),
        primary: { label: h.notInstalled.button, ...install },
      };
    case "updateAvailable":
      return {
        status: h.updateAvailable.status,
        tone: "primary",
        headline: h.updateAvailable.headline(latest),
        body: h.updateAvailable.body(size),
        primary: { label: h.updateAvailable.button(latest), ...install },
      };
    case "repair":
      return {
        status: h.repair.status,
        tone: "warning",
        headline: h.repair.headline,
        body: h.repair.body(
          snapshot.bundles.filter((b) => b.status.kind !== "installed").length + (snapshot.skin === "current" || snapshot.skin === "devCopy" ? 0 : 1),
          latest,
          size,
        ),
        primary: { label: h.repair.button, ...install },
      };
    case "upToDate":
      return {
        status: h.upToDate.status,
        tone: "positive",
        headline: h.upToDate.headline(latest),
        body: blockedByGame ? h.gameRunning.title : h.upToDate.body,
        primary: snapshot.game?.steamAppId && !blockedByGame
          ? { label: props.launching ? t.tools.launching : t.tools.play, onClick: props.onLaunch, disabled: props.launching }
          : { label: h.upToDate.button, onClick: () => {}, disabled: true, done: true },
      };
    case "gameUpdated":
      if (snapshot.missing.length > 0) {
        return {
          status: h.missingFiles.status,
          tone: "warning",
          headline: h.missingFiles.headline,
          body: h.missingFiles.body(
            snapshot.missing.length,
            snapshot.game?.steamAppId ? h.missingFiles.fixSteam : h.missingFiles.fixLauncher(launcher),
          ),
          primary: checkAgain,
        };
      }
      if (snapshot.compatibility === "supported") {
        return {
          status: h.filesChanged.status,
          tone: "warning",
          headline: h.filesChanged.headline,
          body: h.filesChanged.body(gameVersion, latest, snapshot.blocked.length, launcher),
          primary: checkAgain,
        };
      }
      if (snapshot.compatibility === "newer" || snapshot.compatibility === "untested") {
        return {
          status: h.waiting.status,
          tone: "warning",
          headline: h.waiting.headline(gameVersion),
          body: h.waiting.body(latest, builds, gameVersion),
          primary: checkAgain,
        };
      }
      return {
        status: h.waiting.status,
        tone: "warning",
        headline: h.waiting.headlineUnknown,
        body: h.waiting.bodyUnknown,
        primary: checkAgain,
      };
    case "gameTooOld":
      return {
        status: h.gameTooOld.status,
        tone: "warning",
        headline: h.gameTooOld.headline(builds),
        body: h.gameTooOld.body(gameVersion, latest, builds, launcher),
        primary: checkAgain,
      };
    case "noManifest":
      return {
        status: h.noManifest.status,
        tone: "neutral",
        headline: h.noManifest.headline,
        body: snapshot.manifestError ? props.engine(snapshot.manifestError) : h.noManifest.body,
        primary: { label: t.common.tryAgain, onClick: props.onRefresh },
      };
    case "appUpdateRequired":
      return {
        status: h.appUpdateRequired.status,
        tone: "primary",
        headline: h.appUpdateRequired.headline,
        body: h.appUpdateRequired.body(latest, snapshot.minApp ?? "", snapshot.appVersion),
        primary: props.appUpdate
          ? { label: h.appUpdateRequired.button(props.appUpdate.version), onClick: props.onAppUpdate }
          : checkAgain,
      };
    case "platformNotReleased":
      return {
        status: h.platformNotReleased.status,
        tone: "neutral",
        headline: snapshot.platform === "mac" ? h.platformNotReleased.headlineMac : h.platformNotReleased.headlineWin,
        body: h.platformNotReleased.body(latest),
        primary: checkAgain,
      };
    case "needsFolders":
      return { status: "", tone: "neutral", headline: "", body: null, primary: null };
  }
}

const toneClass: Record<View["tone"], string> = {
  positive: "text-positive",
  primary: "text-primary",
  warning: "text-warning",
  neutral: "text-text-soft",
};

export function Home(props: HomeProps) {
  const { t, lang } = useI18n();
  const { snapshot, loading, error } = props;
  const view = snapshot ? describe(snapshot, props, t, lang) : null;
  // Offered where the fix is clean game files, and only when Steam owns the folder.
  const filesChanged = snapshot?.home === "gameUpdated" && (snapshot.missing.length > 0 || snapshot.compatibility === "supported");
  const canVerify = !!snapshot?.game?.steamAppId && !snapshot.gameRunning;
  const canForce = snapshot?.home === "gameUpdated" && snapshot.missing.length === 0 && !snapshot.gameRunning;

  return (
    <div className="relative flex min-h-0 flex-1 overflow-hidden">
      {/* Artwork: plate, then players, then a gradient that keeps text readable. */}
      <img src={plate} alt="" aria-hidden draggable={false} className="pointer-events-none absolute inset-0 h-full w-full object-cover" />
      <img
        src={players}
        alt=""
        aria-hidden
        draggable={false}
        className="pointer-events-none absolute inset-0 h-full w-full object-cover object-right [animation:fade_500ms_ease-out]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-60"
        style={{
          background:
            "linear-gradient(90deg, var(--ctrl-background) 0%, color-mix(in srgb, var(--ctrl-background) 88%, transparent) 36%, transparent 70%), linear-gradient(0deg, var(--ctrl-background-dark) 0%, transparent 26%)",
        }}
      />

      <div className="relative z-10 flex min-h-0 w-full flex-col justify-between px-10 pb-6 pt-8">
        <div className="scroll-area my-auto min-h-0 max-w-[400px] pr-2">
          <h1 className="display text-[76px] text-white">
            CTRL <span className="text-primary">27</span>
          </h1>

          {!view && error ? (
            <Button onClick={props.onRefresh}>{t.common.tryAgain}</Button>
          ) : !view ? (
            <div className="mt-6 flex items-center gap-3 text-text-soft" role="status">
              <Spinner />
              <span>{t.home.checking}</span>
            </div>
          ) : (
            <div className="mt-5 [animation:rise_220ms_ease-out]" key={snapshot?.home}>
              <p className={`flex items-center gap-2 text-[13px] font-medium ${toneClass[view.tone]}`}>
                <span className="inline-block h-1.5 w-1.5 rounded-full bg-current" aria-hidden />
                {view.status}
              </p>
              <h2 className="mt-1 text-[20px] font-semibold leading-tight text-text">{view.headline}</h2>
              <p className="mt-2 text-text-soft [overflow-wrap:anywhere]">{view.body}</p>

              <div className="mt-5 flex flex-wrap items-center gap-2.5">
                {view.primary && (
                  <Button
                    variant="primary"
                    className="min-w-[168px]"
                    disabled={view.primary.disabled || loading}
                    onClick={view.primary.onClick}
                  >
                    {loading ? <Spinner /> : view.primary.done ? <CheckIcon /> : null}
                    {view.primary.label}
                  </Button>
                )}
                {snapshot && snapshot.changelog.length > 0 && (
                  <Button variant="secondary" onClick={props.onChangelog}>
                    {t.home.viewChangelog}
                  </Button>
                )}
                {filesChanged && canVerify && (
                  <Button variant="secondary" onClick={props.onVerify}>
                    {t.common.verifyGameFiles}
                  </Button>
                )}
                {canForce && (
                  <Button variant="ghost" disabled={loading} onClick={props.onInstall}>
                    {t.home.installAnyway}
                  </Button>
                )}
              </div>
            </div>
          )}

          <div className="mt-5 space-y-2">
            {error && (
              <Notice
                tone="error"
                title={t.home.failed}
                actions={
                  <>
                    {error.fix === "admin" && (
                      <Button size="sm" variant="primary" onClick={props.onRelaunchElevated}>
                        {t.home.restartAsAdmin}
                      </Button>
                    )}
                    {error.fix === "gamePass" && (
                      <Button size="sm" onClick={() => props.onOpenLink(MANUAL_STEPS)}>
                        {t.common.openManualSteps}
                      </Button>
                    )}
                    {error.fix === "defender" && (
                      <Button size="sm" variant="primary" onClick={() => props.onOpenLink(WINDOWS_SECURITY)}>
                        {t.home.openWindowsSecurity}
                      </Button>
                    )}
                    {(error.fix === "defender" || error.fix === "security") && (
                      <Button size="sm" onClick={() => props.onOpenLink(TROUBLESHOOTING)}>
                        {t.common.troubleshooting}
                      </Button>
                    )}
                    {error.code === "missingGameFiles" && canVerify && (
                      <Button size="sm" variant="primary" onClick={props.onVerify}>
                        {t.common.verifyGameFiles}
                      </Button>
                    )}
                    {error.code === "missingGameFiles" && !canVerify && (
                      <Button size="sm" onClick={() => props.onOpenLink(VERIFY_FILES)}>
                        {t.home.howToVerify}
                      </Button>
                    )}
                    <Button size="sm" onClick={props.onCopyDiagnostics}>{t.tools.copy}</Button>
                    <Button size="sm" variant="ghost" onClick={props.onDismissError}>
                      {t.common.dismiss}
                    </Button>
                  </>
                }
              >
                <span className="selectable">{props.engine(error.message)}</span>
              </Notice>
            )}
            {snapshot?.gameRunning && snapshot.home !== "upToDate" && (
              <Notice
                tone="warning"
                title={t.home.gameRunning.title}
                actions={
                  <Button size="sm" onClick={props.onRefresh}>
                    {t.common.checkAgain}
                  </Button>
                }
              >
                {t.home.gameRunning.body}
              </Notice>
            )}
            {snapshot && <VersionNotice snapshot={snapshot} />}
            {snapshot?.recovered && (
              <Notice tone="info" title={t.home.recovered.title}>
                {t.home.recovered.body}
              </Notice>
            )}
            {snapshot?.game?.protected && snapshot.home !== "upToDate" && (
              <Notice
                tone="warning"
                title={t.home.gamePass.title}
                actions={
                  <Button size="sm" onClick={() => props.onOpenLink(MANUAL_STEPS)}>
                    {t.common.openManualSteps}
                  </Button>
                }
              >
                {t.home.gamePass.body}
              </Notice>
            )}
            {snapshot?.skin === "devCopy" && (
              <Notice tone="info">{t.home.devCopy}</Notice>
            )}
            {snapshot?.manifestStale && snapshot.home !== "noManifest" && (
              <Notice tone="info">{t.home.stale}</Notice>
            )}
          </div>
        </div>

        {snapshot && snapshot.home !== "needsFolders" && (
          <dl className="mt-4 grid shrink-0 grid-cols-[auto_auto_auto_1fr] gap-x-8 text-[13px]">
            <Fact label={t.home.facts.installed} value={snapshot.installedVersion ?? t.common.none} />
            <Fact
              label={t.home.facts.latest}
              value={
                snapshot.latestVersion
                  ? snapshot.releaseDate
                    ? t.home.facts.latestOn(snapshot.latestVersion, formatDate(snapshot.releaseDate, lang))
                    : snapshot.latestVersion
                  : t.common.unknown
              }
            />
            <Fact label={t.home.facts.gameVersion} value={snapshot.gameVersion ?? t.common.unknown} />
            <Fact
              label={snapshot.game ? t.home.facts.gameFrom(t.stores[snapshot.game.store]) : t.home.facts.game}
              value={snapshot.game?.root ?? t.common.notFound}
              path
            />
          </dl>
        )}
      </div>
    </div>
  );
}

/**
 * Says so when the game is not on a build the release was made for, in the
 * states where the files still match and nothing else on screen mentions it.
 */
function VersionNotice({ snapshot }: { snapshot: Snapshot }) {
  const { t } = useI18n();
  const { compatibility, gameVersion, home } = snapshot;
  if (!gameVersion || compatibility === "supported" || compatibility === "unknown" || compatibility === "older") return null;
  if (!["notInstalled", "updateAvailable", "repair", "upToDate"].includes(home)) return null;
  const release = t.home.untested.release(snapshot.latestVersion ?? "", t.common.or(snapshot.gameBuilds));
  const title = t.home.untested.title(gameVersion);
  if (home === "upToDate") {
    return (
      <Notice tone="warning" title={title}>
        {release} {t.home.untested.installed}
      </Notice>
    );
  }
  return (
    <Notice tone="warning" title={title}>
      {release} {t.home.untested.notInstalled}
    </Notice>
  );
}

function Fact({ label, value, path = false }: { label: string; value: string; path?: boolean }) {
  return (
    <div className="min-w-0">
      <dt className="label truncate">{label}</dt>
      <dd className={`mt-0.5 text-text ${path ? "selectable truncate" : "whitespace-nowrap"}`} title={path ? value : undefined}>
        {value}
      </dd>
    </div>
  );
}
