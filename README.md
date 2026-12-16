# CTRL 27

CTRL 27 is a skin for Football Manager 27. This repository holds its releases, and the source of CTRL Companion, a small app that installs, updates, repairs and removes the skin for you.

The skin's own source lives in a separate repository.

## Install via CTRL Companion

1. Download the latest CTRL Companion from the [releases page](https://github.com/matt-wadsworth/ctrl-fm/releases). Pick the `setup.exe` for Windows or the `.dmg` for macOS.
2. Open it. See [First run](#first-run) below, because the app is not code signed.
3. Close Football Manager 27, then press **Install**.
4. Open Football Manager 27, go to **Preferences**, choose **CTRL 27** as your skin and confirm.

When a new release is out, the app shows **Update**. It downloads only the files that changed.

### What the app does

- Finds your game (Steam, Epic Games or Game Pass) and your user data folder. If it cannot, it asks you to choose them.
- Checks every game bundle by SHA-256 before touching it. A bundle is replaced only when it is the exact original the release was built from.
- Backs up each original bundle first. **Settings > Restore original bundles** puts them back.
- Downloads to a staging folder and verifies every file before anything in the game folder changes.
- Notices when a game update has replaced the patched bundles, and waits for a matching CTRL 27 release.
- Connects only to `ctrlfm.app` and GitHub, to read the release list and download files. It sends no data about you.

### Trophies

CTRL 27 shows each competition's own trophy when you have a trophy pack, and a built-in trophy when you do not. The **Extras** tab sets a pack up for you:

1. Download the [Trophies Megapack](https://sortitoutsi.net/graphics/style/32/trophies-megapack) from sortitoutsi. It is the pack we recommend.
2. In CTRL Companion, open **Extras**, choose **Choose ZIP** and pick the download.
3. If Football Manager 27 is open, use **Reload Skin** or restart the game.

The app copies the images to `graphics/trophy` in your user data folder, renames each one to `<id>_trophy.png` and writes a `config.xml` that maps them for the skin. The suffix stops the images clashing with other graphics packs that name files by ID alone.

If you already have a trophy folder in `graphics`, choose **Choose folder** and the app sets it up where it is. The game does not show trophies from a folder named `trophies`, so the app warns you if yours is: rename it to `trophy`. The original `config.xml` is kept beside the new one, and **Undo** puts the folder back as it was.

Other packs work when their images are named by competition ID (such as `11.png`) or mapped to competitions in a `config.xml`. RAR and 7z archives need extracting first: choose the extracted folder.

### First run

CTRL Companion is not code signed, so Windows and macOS warn you the first time. Each release lists SHA-256 checksums in `SHA256SUMS.txt` if you want to check your download.

**Windows**

1. Windows shows "Windows protected your PC". Choose **More info**.
2. Choose **Run anyway**.

**macOS**

1. Open the `.dmg` and drag CTRL Companion to Applications.
2. Open it. macOS says it cannot be opened. Choose **Done**.
3. Open **System Settings > Privacy & Security**, scroll to Security, and choose **Open Anyway** beside CTRL Companion.
4. The first time it changes game files, macOS may ask for **App Management** permission. Allow it in **System Settings > Privacy & Security > App Management**.

If macOS says CTRL Companion "is damaged and can't be opened" and offers to move it to the Bin, choose **Cancel**. The app is not damaged: macOS flags every app it downloads, and refuses unsigned ones outright on some versions. Clear the flag by opening **Terminal** and running:

```sh
xattr -cr "/Applications/CTRL Companion.app"
```

Then open the app again. You only need to do this once per download.

### Game Pass

Game Pass keeps the game folder locked, so the app often cannot write to it. The app tells you when that happens. Use the manual steps below instead.

## Manual install

The full ZIPs stay on every release for anyone who prefers to copy files by hand.

1. Close Football Manager 27 and extract the release archive for your platform (`CTRL27-<version>-WIN.zip` or `CTRL27-<version>-MAC.zip`).
2. Back up the original game bundles you are about to replace. Copy the `.bundle` files from the archive's `bundles/` folder into the game bundle directory below, replacing the matching files.

   | Platform | Game bundle directory |
   | --- | --- |
   | Windows | In the Football Manager 27 installation folder, open `fm_Data\StreamingAssets\aa\StandaloneWindows64`. On Steam, use **Manage > Browse local files** to find the installation folder. |
   | macOS | In Finder, right-click the Football Manager 27 app and choose **Show Package Contents**, then open `Contents/Resources/Data/StreamingAssets/aa/StandaloneOSX`. |

3. Open your Football Manager 27 user data folder and create a `skins` folder if it does not already exist. Copy the entire `ctrl-27` folder from the archive's `skin/` folder into `skins/`. The resulting path inside your user data folder should be `skins/ctrl-27/skin.json`.

   | Platform | Default user data folder |
   | --- | --- |
   | Windows | `Documents\Sports Interactive\Football Manager 27` |
   | macOS | `~/Library/Application Support/Sports Interactive/Football Manager 27` |

4. Launch Football Manager 27, open **Preferences**, select **CTRL 27** as your skin and confirm the change.

If you installed by hand and later use CTRL Companion, it recognises the files and updates them. It has no backup of bundles it did not replace itself, so to go back to the originals use Steam's **Verify integrity of game files**.

## Troubleshooting

### CTRL Companion cannot write to a folder

The message names the folder. What to do depends on which one it is.

**The game folder** (it ends in `StandaloneWindows64` or `StandaloneOSX`)

- Windows: choose **Restart as administrator** in the app, then install again.
- macOS: allow CTRL Companion in **System Settings > Privacy & Security > App Management**.
- Game Pass: the folder is locked and the app cannot change it. Use the [manual install](#manual-install).

**Your user data folder** (it ends in `Football Manager 27\skins`)

Security software is almost always the cause. Running as administrator does not help, and the read-only tick box on a Windows folder has no effect, so leave both alone.

1. Open **Windows Security > Virus & threat protection > Manage ransomware protection**.
2. If **Controlled folder access** is on, choose **Allow an app through Controlled folder access > Add an allowed app > Recently blocked apps** and pick CTRL Companion.
3. Install again.

If you use another antivirus, look for CTRL Companion in its blocked or quarantined list and allow it there.

### The user data folder is inside OneDrive

If the folder in the message contains `OneDrive` and allowing the app did not help, move the game's user data out of OneDrive:

1. Close Football Manager 27. Copy the `Football Manager 27` folder from `OneDrive\Documents\Sports Interactive` to a plain folder such as `C:\FM27`.
2. In Steam, right-click the game and choose **Properties > General > Launch Options**. Enter `--user_data_location="C:\FM27"`.
3. Open CTRL Companion again. It reads the launch option and uses the new folder.

Do not change the folder only in the app's Settings. The skin would install, but the game would keep looking in the old folder.

## Uninstall

With the app: switch to the default skin in the game's Preferences, close the game, then choose **Settings > Uninstall** in CTRL Companion.

By hand:

1. Switch back to the default skin in Preferences, then close Football Manager 27.
2. In your Steam Library, right-click **Football Manager 27** and choose **Properties > Installed Files > Verify integrity of game files** to restore the original bundles. If you installed the game outside Steam, restore the bundles from your backup. [Steam Support guide](https://help.steampowered.com/en/faqs/view/0C48-FCBD-DA71-93EB).
3. Remove the `ctrl-27` folder from your user data folder's `skins/` folder.

## Repository layout

| Path | Purpose |
| --- | --- |
| `channels/stable.json` | The signed manifest the app reads. It lists the current release, every bundle's hashes and where to download each file. |
| `channels/app.json` | The update feed for the app itself. |
| `baselines/` | SHA-256 of the clean game bundles for each supported game build and platform. |
| `app/` | CTRL Companion source. `core/` is the install engine, `cli/` a command line front end, `src-tauri/` the desktop shell, `src/` the window. |
| `scripts/` | Release scripts. See [docs/RELEASE.md](docs/RELEASE.md). |

Tags: `v1.2.0` is a skin release, with the ZIPs for a manual install. `files-1.2.0` holds the files CTRL Companion downloads for that release. `app-v0.1.0` is a CTRL Companion release.

## Building the app

You need [Rust](https://rustup.rs/), Node.js 22 or newer and [pnpm](https://pnpm.io/).

```sh
cd app
pnpm install
pnpm tauri dev      # run the app
cargo test -p ctrl-core   # test the install engine
pnpm tauri build    # build an installer for this platform
```

`pnpm dev` on its own serves the window in a browser with a stand-in for the engine. Add `?state=notInstalled` (or any other state) to the address to see each screen.

The engine can be driven without the window:

```sh
cargo run -p ctrl-cli -- status
cargo run -p ctrl-cli -- install
cargo run -p ctrl-cli -- restore
```

More detail is in [app/README.md](app/README.md).

## Licence

The source code of CTRL Companion and the release scripts in this repository are released under the [MIT Licence](LICENSE).

The licence does not cover the CTRL name and logo, the artwork in the app, or the CTRL 27 skin files and patched game bundles published as release assets. Those remain all rights reserved. Football Manager is a trademark of Sports Interactive and SEGA; CTRL is an unofficial fan project and is not affiliated with either.
