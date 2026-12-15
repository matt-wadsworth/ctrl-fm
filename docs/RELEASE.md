# Publishing a CTRL 27 release

Staging and packaging happen in the skin source repo, as before. Two scripts in this repo take over from there.

| Script | Where | What it does |
| --- | --- | --- |
| `Prepare-Release.ps1` | Skin source repo | Stages skin, extras and empty bundle folders under `dist/<version>/` |
| `Package-Release.ps1` | Skin source repo | Builds the WIN, MAC and combined ZIPs |
| `Record-Baseline.ps1` | This repo | Hashes the clean bundles in a verified game install and saves `baselines/<game build>/<platform>.json` |
| `Publish-Release.ps1` | This repo | Hashes staged files, compares with the live manifest, writes and signs the new manifest, creates the tag and release with `gh`, uploads only changed assets, then commits `channels/stable.json` |

`Publish-Release.ps1` also writes `ctrl-27-skin-<version>.zip` (the skin folder only), so `Package-Release.ps1` needs no change.

The scripts find the skin source repo beside this one as `../ctrl-fm-skin`, then in the game's `skins/ctrl-27` folder. Pass `-SkinRoot`, or set `CTRL_SKIN_SOURCE`, if it is somewhere else.

## After every game update

Record a baseline on each platform **before** patching any bundle. Without it the app cannot recognise clean files.

1. In Steam, right-click Football Manager 27 and choose **Properties > Installed Files > Verify integrity of game files**.
2. Run:

   ```powershell
   ./scripts/Record-Baseline.ps1
   ```

   It reads the game build, such as `27.1.1`, from the game files and writes `baselines/27.1.1/win.json`. On the Mac, run the same command there. It writes `baselines/27.1.1/mac.json`.
3. Commit the baseline files.

The script refuses to record a file it recognises as a CTRL 27 bundle. A baseline is recorded once. `-Force` replaces one that was wrong.

## Publishing

1. In the skin source repo, stage and package as usual (`Prepare-Release.ps1`, add bundles, `Package-Release.ps1`). Move the Unreleased entries in `CHANGELOG.md` under the new version heading.
2. In this repo, check the result without publishing anything:

   ```powershell
   ./scripts/Publish-Release.ps1 -Version 1.2.0 -GameBuild 27.1.1 -DryRun
   ```

   It lists the assets it would upload. Unchanged bundles are not uploaded again: the manifest keeps pointing at the asset on the older release.
3. Publish:

   ```powershell
   ./scripts/Publish-Release.ps1 -Version 1.2.0 -GameBuild 27.1.1
   ```

The script uploads the release first and commits `channels/stable.json` next, so the release goes live for app users only at that step. If an upload fails, run it again.

It then updates the website. It runs `npm run sync` and `npm run build` in the site repo, then commits and pushes only `src/content/CHANGELOG.md` and `src/data/sync.json`, so other work in that repo is left alone. It then deploys the site with `npm run deploy`, which needs `npx wrangler login` to have been run once on this machine. If the site repo has uncommitted changes, the deploy is skipped with a warning, because it uploads the working tree and would put that work live: run `npm run deploy` there yourself when it is ready. With `-DryRun` the site files are updated but not committed, so you can check them with `npm run preview`. The site repo is found at `-SiteRoot`, then `CTRL_SITE_REPO`, then `../ctrl-fm-site`. Pass `-SkipSite` to leave it alone. Screenshots are still yours to replace.

It refuses to publish when:

- `styles/TESTING.uss` in the staged skin has active rules,
- a staged bundle has no baseline for a listed game build,
- a baseline holds a patched hash, which means it was recorded from an install that was not clean,
- the signed manifest does not verify against the key built into the app.

`-GameBuild` is what the app compares with each user's game, so use the build the baseline was recorded under. The app reads the game version (the first three parts, such as `27.1.1`) from `globalgamemanagers` in the game's data folder, and falls back to the `short version` entry in `globalobjects_assets_all.bundle`. To see what an install reports:

```powershell
./app/target/release/ctrl-cli game-version --game-dir 'D:\Games\Steam\steamapps\common\Football Manager 27'
```

What users are told:

| Game compared with the listed builds | Files match the release | Files do not match |
| --- | --- | --- |
| Listed | Nothing. Install, update or up to date as usual. | "Some game files do not match": another mod, verify the game files. |
| Newer | Warning that the release is not tested with their version. Install is still allowed. | "Football Manager is now on 27.1.2": wait for a CTRL update. |
| Older | "Update Football Manager to 27.1.1". Installing is refused, and Install anyway is not offered. | The same. |

Hashes still decide what the app will replace. The version only explains the result.

Each version makes two GitHub releases. `v<version>` holds the manual ZIPs and is the one people browse. `files-<version>` holds the individual bundles and the skin folder ZIP that the app downloads. Pass `-Fresh` to ignore the live manifest and upload every file again, for repairing a release.

Pass `-Platform Win` (or `Mac`) to publish one platform. The other is left out of the manifest, so its staged bundles need no baseline and the app tells those users the release does not support them yet. The manual ZIPs for both platforms are still uploaded. Publish the same version again without `-Platform` to add the other platform later.

A release supports one game build. Each patched bundle is built from that build's original, so it is only correct there. After a game update, record the new baseline, rebuild the bundles the update changed, and publish a new release for the new build.

## Publishing 1.1.0 retrospectively

1.1.0 predates this pipeline. To make it the first stable manifest:

1. Verify the game files in Steam and record the `27.1.1` baseline on Windows and on the Mac.
2. Run:

   ```powershell
   ./scripts/Publish-Release.ps1 -Version 1.1.0 -GameBuild 27.1.1 -Date 2026-11-28 -HistoryVersion 1.0.0 -DryRun
   ```

   `-HistoryVersion 1.0.0` lists the 1.0.0 bundles in the manifest history, so the app recognises a manual 1.0.0 install.
3. Run it again without `-DryRun`.

## Signing keys

The manifest is signed with an Ed25519 key. The public half is `app/core/keys/manifest.pub` and is built into the app. The private half is read from `~/.ctrl-fm/keys/manifest.key` (or `-KeyPath`) and must never be committed. Keep an offline copy: if it is lost, a new key means shipping a new app before the next skin release.

To rotate the key, generate a new pair with `ctrl-cli keygen --out <folder>`, add the new public key to `TRUSTED_KEYS` in `app/core/src/manifest.rs` beside the old one, ship an app release, and only then start signing with the new key.