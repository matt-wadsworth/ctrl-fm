import type { ReactNode } from "react";
import plate from "../assets/home/plate.webp";
import players from "../assets/home/players.webp";
import { Button, CheckIcon, Notice, Spinner } from "../components/ui";
import { formatBytes, formatDate, plural, storeName } from "../lib/format";
import type { AppUpdate, EngineError, Snapshot } from "../lib/types";

const MANUAL_STEPS = "https://github.com/matt-wadsworth/ctrl-fm#manual-install";
const VERIFY_FILES = "https://help.steampowered.com/en/faqs/view/0C48-FCBD-DA71-93EB";

interface HomeProps {
  snapshot: Snapshot | null;
  loading: boolean;
  error: EngineError | null;
  appUpdate: AppUpdate | null;
  onInstall: () => void;
  onInstallAnyway: () => void;
  onRefresh: () => void;
  onChangelog: () => void;
  onAppUpdate: () => void;
  onRelaunchElevated: () => void;
  onOpenLink: (url: string) => void;
  onVerify: () => void;
  onDismissError: () => void;
}

interface View {
  status: string;
  tone: "positive" | "primary" | "warning" | "neutral";
  headline: string;
  body: ReactNode;
  primary: { label: string; onClick: () => void; disabled?: boolean; done?: boolean } | null;
}

function describe(snapshot: Snapshot, props: HomeProps): View {
  const latest = snapshot.latestVersion ?? "";
  const size = formatBytes(snapshot.downloadBytes);
  const blockedByGame = snapshot.gameRunning;
  const install = { onClick: props.onInstall, disabled: blockedByGame };
  const builds = snapshot.gameBuilds.join(" or ");
  const launcher = snapshot.game && snapshot.game.store !== "manual" ? storeName(snapshot.game.store) : "your game launcher";

  switch (snapshot.home) {
    case "notInstalled":
      return {
        status: "Not installed",
        tone: "neutral",
        headline: `Install CTRL 27 ${latest}`,
        body: `Downloads ${size}. Your original game bundles are backed up first, and one click restores them.`,
        primary: { label: "Install", ...install },
      };
    case "updateAvailable":
      return {
        status: "Update available",
        tone: "primary",
        headline: `CTRL 27 ${latest} is ready`,
        body: `Downloads ${size}. Only the files that changed are replaced.`,
        primary: { label: `Update to ${latest}`, ...install },
      };
    case "repair":
      return {
        status: "Needs repair",
        tone: "warning",
        headline: "Some files have changed",
        body: `${plural(
          snapshot.bundles.filter((b) => b.status.kind !== "installed").length + (snapshot.skin === "current" || snapshot.skin === "devCopy" ? 0 : 1),
          "item",
        )} no longer match CTRL 27 ${latest}. Repair downloads ${size} and puts them right.`,
        primary: { label: "Repair", ...install },
      };
    case "upToDate":
      return {
        status: "Up to date",
        tone: "positive",
        headline: `CTRL 27 ${latest} is installed`,
        body: "Open Football Manager 27, go to Preferences and choose CTRL 27 as your skin.",
        primary: { label: "Up to date", onClick: () => {}, disabled: true, done: true },
      };
    case "gameUpdated":
      if (snapshot.missing.length > 0) {
        return {
          status: "Game files missing",
          tone: "warning",
          headline: "Some game files are missing",
          body: `${plural(snapshot.missing.length, "bundle")} could not be found in the game folder. ${snapshot.game?.steamAppId ? "Verify the game files with Steam" : `Verify or repair the game in ${launcher}`}, then check again.`,
          primary: { label: "Check again", onClick: props.onRefresh },
        };
      }
      if (snapshot.compatibility === "supported") {
        return {
          status: "Game files changed",
          tone: "warning",
          headline: "Some game files do not match",
          body: `Your game is on ${snapshot.gameVersion}, which CTRL 27 ${latest} supports, but ${plural(snapshot.blocked.length, "bundle")} ${snapshot.blocked.length === 1 ? "is" : "are"} not the game's original. Another mod may have changed ${snapshot.blocked.length === 1 ? "it" : "them"}. In ${launcher}, verify the game files, then check again.`,
          primary: { label: "Check again", onClick: props.onRefresh },
        };
      }
      if (snapshot.compatibility === "newer" || snapshot.compatibility === "untested") {
        return {
          status: "Waiting for a CTRL update",
          tone: "warning",
          headline: `Football Manager is now on ${snapshot.gameVersion}`,
          body: `CTRL 27 ${latest} was built for ${builds}, and its bundles need a new release for ${snapshot.gameVersion}. The skin folder keeps working in the meantime, and this app will offer the update when it is published.`,
          primary: { label: "Check again", onClick: props.onRefresh },
        };
      }
      return {
        status: "Waiting for a CTRL update",
        tone: "warning",
        headline: "The game has updated",
        body: "CTRL 27 bundles need a new release for this game build. The skin folder keeps working in the meantime, and this app will offer the update when it is published.",
        primary: { label: "Check again", onClick: props.onRefresh },
      };
    case "gameTooOld":
      return {
        status: "Game update needed",
        tone: "warning",
        headline: `Update Football Manager to ${builds}`,
        body: `Your game is on ${snapshot.gameVersion}. CTRL 27 ${latest} needs ${builds} and does not work on older versions, so it cannot be installed yet. Update the game in ${launcher}, then check again.`,
        primary: { label: "Check again", onClick: props.onRefresh },
      };
    case "noManifest":
      return {
        status: "Offline",
        tone: "neutral",
        headline: "Release information is unavailable",
        body: snapshot.manifestError ?? "Check your connection and try again.",
        primary: { label: "Try again", onClick: props.onRefresh },
      };
    case "appUpdateRequired":
      return {
        status: "App update needed",
        tone: "primary",
        headline: "Update CTRL Companion first",
        body: `CTRL 27 ${latest} needs CTRL Companion ${snapshot.minApp ?? ""} or newer. You have ${snapshot.appVersion}.`,
        primary: props.appUpdate
          ? { label: `Update the app to ${props.appUpdate.version}`, onClick: props.onAppUpdate }
          : { label: "Check again", onClick: props.onRefresh },
      };
    case "platformNotReleased":
      return {
        status: "Not available yet",
        tone: "neutral",
        headline: `No ${snapshot.platform === "mac" ? "macOS" : "Windows"} bundles yet`,
        body: `CTRL 27 ${latest} has not been published for this platform. Check again after the next release.`,
        primary: { label: "Check again", onClick: props.onRefresh },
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
  const { snapshot, loading, error } = props;
  const view = snapshot ? describe(snapshot, props) : null;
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

          {!view ? (
            <div className="mt-6 flex items-center gap-3 text-text-soft" role="status">
              <Spinner />
              <span>Checking your game files</span>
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
                    View changelog
                  </Button>
                )}
                {filesChanged && canVerify && (
                  <Button variant="secondary" onClick={props.onVerify}>
                    Verify game files
                  </Button>
                )}
                {canForce && (
                  <Button variant="ghost" onClick={props.onInstallAnyway}>
                    Install anyway
                  </Button>
                )}
              </div>
            </div>
          )}

          <div className="mt-5 space-y-2">
            {error && (
              <Notice
                tone="error"
                title="That did not work"
                actions={
                  <>
                    {error.code === "notWritable" && snapshot?.platform === "win" && !snapshot.game?.protected && (
                      <Button size="sm" variant="primary" onClick={props.onRelaunchElevated}>
                        Restart as administrator
                      </Button>
                    )}
                    {error.code === "notWritable" && snapshot?.game?.protected && (
                      <Button size="sm" onClick={() => props.onOpenLink(MANUAL_STEPS)}>
                        Open the manual steps
                      </Button>
                    )}
                    {error.code === "missingGameFiles" && canVerify && (
                      <Button size="sm" variant="primary" onClick={props.onVerify}>
                        Verify game files
                      </Button>
                    )}
                    {error.code === "missingGameFiles" && !canVerify && (
                      <Button size="sm" onClick={() => props.onOpenLink(VERIFY_FILES)}>
                        How to verify game files
                      </Button>
                    )}
                    <Button size="sm" variant="ghost" onClick={props.onDismissError}>
                      Dismiss
                    </Button>
                  </>
                }
              >
                <span className="selectable">{error.message}</span>
              </Notice>
            )}
            {snapshot?.gameRunning && (
              <Notice
                tone="warning"
                title="Football Manager 27 is running"
                actions={
                  <Button size="sm" onClick={props.onRefresh}>
                    Check again
                  </Button>
                }
              >
                Close the game before installing. Files cannot be replaced while it is open.
              </Notice>
            )}
            {snapshot && <VersionNotice snapshot={snapshot} />}
            {snapshot?.recovered && (
              <Notice tone="info" title="An earlier install did not finish">
                The original files were put back, so the game is as it was. You can start again.
              </Notice>
            )}
            {snapshot?.game?.protected && snapshot.home !== "upToDate" && (
              <Notice
                tone="warning"
                title="This looks like a Game Pass install"
                actions={
                  <Button size="sm" onClick={() => props.onOpenLink(MANUAL_STEPS)}>
                    Open the manual steps
                  </Button>
                }
              >
                Game Pass often keeps the game folder locked. If the install cannot write to it, use the manual steps.
              </Notice>
            )}
            {snapshot?.skin === "devCopy" && (
              <Notice tone="info">The skin folder is a git working copy, so the app leaves it alone and manages bundles only.</Notice>
            )}
            {snapshot?.manifestStale && snapshot.home !== "noManifest" && (
              <Notice tone="info">You are offline. This is the last release information the app saved.</Notice>
            )}
            {props.appUpdate && snapshot?.home !== "appUpdateRequired" && (
              <Notice
                tone="info"
                title={`CTRL Companion ${props.appUpdate.version} is available`}
                actions={
                  <Button size="sm" onClick={props.onAppUpdate}>
                    Update the app
                  </Button>
                }
              />
            )}
          </div>
        </div>

        {snapshot && snapshot.home !== "needsFolders" && (
          <dl className="mt-4 grid shrink-0 grid-cols-[auto_auto_auto_1fr] gap-x-8 text-[13px]">
            <Fact label="Installed" value={snapshot.installedVersion ?? "None"} />
            <Fact
              label="Latest"
              value={snapshot.latestVersion ? `${snapshot.latestVersion}${snapshot.releaseDate ? `, ${formatDate(snapshot.releaseDate)}` : ""}` : "Unknown"}
            />
            <Fact label="Game version" value={snapshot.gameVersion ?? "Unknown"} />
            <Fact
              label={snapshot.game ? `Game, ${storeName(snapshot.game.store)}` : "Game"}
              value={snapshot.game?.root ?? "Not found"}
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
  const { compatibility, gameVersion, home } = snapshot;
  if (!gameVersion || compatibility === "supported" || compatibility === "unknown" || compatibility === "older") return null;
  if (!["notInstalled", "updateAvailable", "repair", "upToDate"].includes(home)) return null;
  const release = `CTRL 27 ${snapshot.latestVersion ?? ""} was built for Football Manager ${snapshot.gameBuilds.join(" or ")}.`;
  const title = `Not tested with Football Manager ${gameVersion}`;
  if (home === "upToDate") {
    return (
      <Notice tone="warning" title={title}>
        {release} The installed files still match, so the skin may work as it is. If screens look wrong, restore the original files in
        Settings and wait for the next CTRL release.
      </Notice>
    );
  }
  return (
    <Notice tone="warning" title={title}>
      {release} The game files it replaces are the same on your version, so it can be installed, but it has not been tested there. One click in
      Settings restores the originals if screens look wrong.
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
