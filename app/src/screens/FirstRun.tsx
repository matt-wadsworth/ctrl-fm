import { Button, Card, CheckIcon, Notice } from "../components/ui";
import { storeName } from "../lib/format";
import type { EngineError, Snapshot } from "../lib/types";

/**
 * Shown only when detection finds no game, finds more than one, or cannot
 * find the user folder. Everything else skips straight to Home.
 */
export function FirstRun({
  snapshot,
  error,
  onPickGame,
  onBrowseGame,
  onBrowseUser,
}: {
  snapshot: Snapshot;
  error: EngineError | null;
  onPickGame: (path: string) => void;
  onBrowseGame: () => void;
  onBrowseUser: () => void;
}) {
  const several = snapshot.gameCandidates.length > 1;
  const needsGame = !snapshot.game;
  const needsUser = !snapshot.userDir;

  return (
    <div className="scroll-area min-h-0 flex-1 px-10 py-8">
      <div className="mx-auto max-w-[620px]">
        <h1 className="title">Find your game</h1>
        <p className="mt-2 text-text-soft">
          {needsGame
            ? several
              ? "More than one Football Manager 27 install was found. Choose the one to install CTRL 27 into."
              : "Football Manager 27 was not found in the usual places. Choose the folder it is installed in."
            : "The game was found. One more folder is needed."}
        </p>

        {error && (
          <Notice tone="error" className="mt-4">
            <span className="selectable">{error.message}</span>
          </Notice>
        )}

        <Card className="mt-5">
          <h2 className="card-title">Game folder</h2>
          {snapshot.game ? (
            <p className="mt-2 flex items-center gap-2 text-positive">
              <CheckIcon />
              <span className="selectable truncate font-mono text-[12px] text-text-soft">{snapshot.game.root}</span>
            </p>
          ) : (
            <>
              {snapshot.gameCandidates.length > 0 && (
                <ul className="mt-2 space-y-2">
                  {snapshot.gameCandidates.map((game) => (
                    <li key={game.root}>
                      <button
                        type="button"
                        onClick={() => onPickGame(game.root)}
                        className="flex w-full items-center gap-3 rounded-button bg-surface-raised px-4 py-3 text-left transition-colors hover:bg-surface-hover"
                      >
                        <span className="min-w-0 flex-1">
                          <span className="block font-medium text-text">{storeName(game.store)}</span>
                          <span className="block truncate font-mono text-[12px] text-text-soft">{game.root}</span>
                        </span>
                        <span className="text-[13px] font-medium text-primary">Use this</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              <div className="mt-3 flex items-center justify-between gap-4">
                <p className="text-[13px] text-text-soft">
                  {snapshot.platform === "mac"
                    ? "Pick the Football Manager 27 app, or the folder that holds it."
                    : "Pick the folder that holds fm.exe. In Steam: Manage, then Browse local files."}
                </p>
                <Button variant={snapshot.gameCandidates.length > 0 ? "secondary" : "primary"} onClick={onBrowseGame}>
                  Choose folder
                </Button>
              </div>
            </>
          )}
        </Card>

        {(needsUser || !needsGame) && (
          <Card className="mt-3">
            <h2 className="card-title">User folder</h2>
            {snapshot.userDir ? (
              <p className="mt-2 flex items-center gap-2 text-positive">
                <CheckIcon />
                <span className="selectable truncate font-mono text-[12px] text-text-soft">{snapshot.userDir}</span>
              </p>
            ) : (
              <div className="mt-2 flex items-center justify-between gap-4">
                <p className="text-[13px] text-text-soft">
                  This is the folder that holds your saves, skins and graphics. If you have not started the game yet, start it once so the
                  folder is created.
                </p>
                <Button variant="primary" onClick={onBrowseUser}>
                  Choose folder
                </Button>
              </div>
            )}
          </Card>
        )}
      </div>
    </div>
  );
}
