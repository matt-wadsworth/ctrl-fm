# Repository rules

## What this repo is

`ctrl-fm` is the public home of CTRL, a skin for Football Manager. It holds:

- the source of CTRL Companion, the app that installs and updates the skin (`app/`),
- the signed manifests the app reads (`channels/`),
- the release scripts and clean-file baselines (`scripts/`, `baselines/`),
- GitHub Releases: app builds, skin ZIPs and patched bundles.

It is one of three sibling repos, checked out side by side:

| Folder | Visibility | Holds |
| --- | --- | --- |
| `ctrl-fm` | Public | This repo |
| `ctrl-fm-skin` | Private | Skin source, patches and patch tooling |
| `ctrl-fm-site` | Private | The website |

## Never add skin source here

This repo is public. The skin source is not. Never add USS files, `patches/`, `_EXPORTS/`, PSDs or patch tooling from `ctrl-fm-skin`. Built skin files reach users only as release assets. The `Guard` workflow fails if skin source is committed.

Signing keys live in `~/.ctrl-fm/keys/` and must never be committed.

## Writing style

- Never use em dashes in replies, documentation, or drafted copy. Use commas, full stops, colons, or parentheses instead.

## Git workflow

- Use `main` for development and pushes.
- Commit in small, single-purpose commits.
- Use `<type>(<optional scope>): <subject>`, with a lowercase imperative subject within 50 characters and no final period. Types: `feat`, `fix`, `docs`, `style`, `refactor`, `test`, `chore`, `build`, `perf`, and `release` for the commits the release scripts make.
- Tags: `v1.2.0` is a skin release (manual ZIPs only), `files-1.2.0` holds the files the app downloads for it, `app-v0.1.0` is an app release. Tags and GitHub Releases are created by the release scripts and the `App release` workflow, not by hand.

## Releasing

See [docs/RELEASE.md](docs/RELEASE.md). Do not edit files in `channels/` by hand: a manifest that does not match its signature is refused by the app.

## App changelog

- Record every user-facing app change under Unreleased in `app/CHANGELOG.md`, in the same commit as the change. The root `CHANGELOG.md` is the skin's and is written by the publish script.
- To release the app, move Unreleased into a new version heading, bump the version, then tag `app-v<version>`. The release workflow uses that entry as the release notes and fails without one.
