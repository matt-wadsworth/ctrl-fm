# CTRL Companion

A small desktop app for Windows and macOS that installs, updates, repairs and removes CTRL 27. Built with Tauri 2: a Rust core for file work and a React window.

## Layout

| Path | What it is |
| --- | --- |
| `core/` | `ctrl-core`, the install engine. Discovery, manifest fetch and verification, download, hashing, backup, staged swap, restore, trophy pack setup, state file and log. No UI code. |
| `cli/` | `ctrl-cli`, a command line front end for the engine, plus the release tooling (`keygen`, `sign`, `verify`, `baseline`, `build-manifest`). |
| `src-tauri/` | The desktop shell. It passes commands to the core and forwards progress to the window. |
| `src/` | The window: React with Tailwind v4. |
| `scripts/` | `sync-theme.mjs` copies colour tokens from the skin's `theme.uss`. `optimise-art.mjs` converts the Home artwork to WebP. |
| `licenses/` | Licence texts for the bundled fonts. |

## How an install works

1. Refuse to start while the game is running.
2. Hash each bundle on disk and compare it with the manifest (see the table below).
3. Probe that the bundle folder and the skins folder are writable.
4. Download to a staging folder and check every file's size and SHA-256.
5. Back up each original bundle, named by its hash, unless that backup exists.
6. Write each new file beside its target as `<name>.ctrl-new`. Cancel is safe up to here.
7. Write a journal, then swap by rename: the current file becomes `<name>.ctrl-old` and the new file takes its place. The skin folder is swapped the same way.
8. Write the state file, mark the journal committed, and delete the `.ctrl-old` files.

If the app or the machine stops during step 7, the journal is still uncommitted on next launch and every `.ctrl-old` is put back.

| File on disk matches | Meaning | Action |
| --- | --- | --- |
| An `original` hash in the manifest | Clean game file for a supported build | Back up, then replace |
| The `patched` hash of the target release | Already installed | Skip |
| A hash in the manifest's `history` | Earlier CTRL install | Replace. The backup already exists. |
| Anything else | The game updated, or another mod changed it | Stop and explain. "Install anyway" sits behind a warning. |

A `ctrl-27` skin folder that contains `.git` is treated as a working copy of the skin source and is never touched.

## Extras

The Extras tab holds optional additions to the skin. Each one is a card on `src/screens/Extras.tsx` with its engine code in a module of its own.

### Trophies

`core/src/trophies.rs`. The skin looks a trophy up as `graphics/pictures/comp/trophy<id>/logo`, where `<id>` is the competition ID. Setting a folder up means:

1. Work out each PNG's competition: from the pack's own `config.xml` when it lists the image (`.../comp/<id>/trophy`), and from a numeric file name otherwise.
2. Write `ctrl-27-trophies.json` in the folder, recording every rename, and copy the original config to `config.xml.ctrl-27-backup`.
3. Rename each image to `<id>_trophy.png` and write a `config.xml` that maps it to the skin's key. Mappings for images that match no competition are carried over.

Running it again changes nothing, and Undo reverses it from the record. Installing a pack (a ZIP or a folder) copies its PNGs and configs to a staging folder beside `graphics/trophy` first, so cancelling or a pack with no trophies leaves the folder as it was. A newer pack installed over an old one replaces the images it has and keeps the rest.

`ctrl-cli trophies` shows the folders, and `ctrl-cli trophies install|setup|undo <path>` runs the same operations.

## Where things are kept

| Item | Windows | macOS |
| --- | --- | --- |
| State, backups, logs | `%LOCALAPPDATA%\CTRL Companion` | `~/Library/Application Support/CTRL Companion` |

`CTRL_COMPANION_HOME` moves that folder, and `CTRL_MANIFEST_URL` points the app at another manifest (a URL or a local file). Both exist for testing. The manifest signature is checked either way.

## Trust

- `channels/stable.json` is signed with Ed25519. The public key is built in from `core/keys/manifest.pub`. The signature is checked over the exact bytes before the file is parsed.
- Every download is checked against the size and SHA-256 in the signed manifest.
- App updates use Tauri's updater, with its own key (`plugins.updater.pubkey` in `src-tauri/tauri.conf.json`).
- Private keys are never in this repo. `.gitignore` blocks `*.key`.

## Theme

The window uses the skin's own colour tokens. `src/styles/tokens.css` is generated from the skin's `styles/theme.uss`:

```sh
pnpm sync-theme                # reads the skin from its default folder, or CTRL_SKIN_SOURCE
pnpm sync-theme --check        # fails if tokens.css is out of date
```

The CTRL 27 wordmark on Home uses Big Shoulders in uppercase, and everything else uses Geist. Both are bundled through Fontsource, so the first screen is styled offline. Dark text on the yellow primary button has a contrast ratio of about 12.6 to 1.

## Languages

The window is in English, Spanish, French, German, Italian, Portuguese and Turkish, the same languages as the website. Every string is in `src/i18n/`: `en.ts` is the source, and each other language is a copy of it with the values translated. Text that holds numbers or names is a function, so each language handles its own word order and plurals. TypeScript fails the build when a language is missing a string.

The app follows the system language on first launch, and the choice in Settings is remembered after that. To add a language, copy `en.ts`, translate it and list it in `src/i18n/index.tsx`.

The engine writes its errors in English. `src/i18n/index.tsx` matches the ones it knows against the templates in `core/src/error.rs` and shows them translated, so keep the two in step when a message changes. Anything it does not recognise, such as a file system error, is shown as the engine wrote it. Release notes and the log stay in English.

## Home artwork

The source layers (`bg.png`, `players.png`, `logo.png`) are not kept in this repo. Put them in `../assets`, which git ignores, or set `CTRL_ART_SOURCE` to their folder. After changing them:

```sh
pnpm art    # writes src/assets/home/*.webp
```

## App icons

The icons in `src-tauri/icons` are built from two SVGs: `src-tauri/icon-macos.svg` for the Mac (`icon.icns`, on Apple's icon grid with margin and shadow) and `src-tauri/icon-windows.svg` for everything else. After changing either:

```sh
pnpm icons
```

## Tests

```sh
cargo test -p ctrl-core
```

`core/tests/flow.rs` runs whole installs against temporary folders: fresh install, update, repair, a game update, "Install anyway", restore, uninstall, a corrupted download, cancelling at each step, and recovery from an interrupted swap.

## Releasing the app

1. Set the new version in `src-tauri/tauri.conf.json`, `package.json` and the workspace `Cargo.toml`.
2. Commit, then tag `app-v<version>` and push the tag.
3. The `App release` workflow builds the Windows installer, a portable EXE and a universal macOS DMG, attaches `SHA256SUMS.txt`, and commits `channels/app.json`, which is what offers the update to users.

The workflow needs the `TAURI_SIGNING_PRIVATE_KEY` secret (the contents of the updater key) and, if the key has one, `TAURI_SIGNING_PRIVATE_KEY_PASSWORD`.
