# CTRL Companion changelog

Notable changes to the app. The skin has its own changelog in the
[repository root](../CHANGELOG.md). The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

The entry for a version becomes its release notes, so the release workflow
fails when the version being tagged has no entry here.

## [Unreleased]

### Changed

- The first game file scan checks up to three bundles at once. Cancelling during a scan now stops partway through large files.
- Update checks reuse connections, skip rewriting unchanged release information and move on to the fallback sooner when a request stalls.
- Companion skips a second read of verified game bundles when refreshing after an install or restore.
- Skin files are hashed as they unpack, and you can cancel during extraction.

## [0.2.2] - 10 December 2026

### Changed

- The app now checks for updates at ctrlfm.app, the new home of CTRL.

## [0.2.1] - 8 December 2026

### Changed

- A new version of the app is offered by a small button in the title bar, instead of a notice on Home.
- A new app icon: the yellow bolt on a dark blue rounded tile. On the Mac it is sized to match other apps in the Dock.

### Fixed

- The Change buttons in Settings were still in English in other languages.
- The title bar no longer wraps onto two lines in longer languages when the window is narrow.

## [0.2.0] - 3 December 2026

### Added

- The app is now available in Spanish, French, German, Italian, Portuguese and Turkish, the same languages as the website. It follows your system language, and you can change it in Settings.

## [0.1.0] - 3 December 2026

First release.

### Added

- Install, update and repair CTRL 27 in one click. The app finds Football Manager 27 and your user data folder for you.
- Updates download only the files that changed since the version you have.
- An existing manual install of CTRL 27 is recognised and can be updated from the app.
- The original game files are backed up before anything is replaced, and can be restored or the skin uninstalled at any time.
- Every download is checked against a signed release list before it is installed.
- A warning when Football Manager has updated to a version the skin does not support yet.
- Extras tab: set up a trophy pack for the skin from a ZIP or an existing folder, with undo.
- Changelog tab showing what is new in each skin release.
- The app keeps itself up to date.

[Unreleased]: https://github.com/matt-wadsworth/ctrl-fm/compare/app-v0.2.1...HEAD
[0.2.1]: https://github.com/matt-wadsworth/ctrl-fm/compare/app-v0.2.0...app-v0.2.1
[0.2.0]: https://github.com/matt-wadsworth/ctrl-fm/compare/app-v0.1.0...app-v0.2.0
[0.1.0]: https://github.com/matt-wadsworth/ctrl-fm/releases/tag/app-v0.1.0
