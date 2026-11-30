# Channels

The files CTRL Companion reads. It fetches them as plain files from this folder, so the GitHub API and its rate limit are never involved.

| File | Written by | Purpose |
| --- | --- | --- |
| `stable.json` | `scripts/Publish-Release.ps1` | The current skin release: every bundle's original and patched SHA-256, sizes and download URLs, plus release notes. |
| `stable.json.sig` | `scripts/Publish-Release.ps1` | Ed25519 signature over the exact bytes of `stable.json`. |
| `app.json` | The `App release` workflow | Update feed for the app itself, in Tauri's updater format. |

Do not edit these by hand. A manifest that does not match its signature is refused by the app, and nothing is installed.

There is one channel, stable. A release is uploaded first and switched on by the commit that changes `stable.json`.
