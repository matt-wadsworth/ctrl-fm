// Builds the app icons in src-tauri/icons from two sources:
//
//   src-tauri/icon-macos.svg    icon.icns, on Apple's grid with margin and shadow
//   src-tauri/icon-windows.svg  every other icon (icon.ico, the PNGs, the Store logos)
//
// `tauri icon` writes every platform's icons, including Android and iOS, so
// each source is run into a temporary folder and only the files this app
// ships are copied across.

import { execFileSync } from "node:child_process";
import { copyFileSync, mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const appRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const tauriDir = join(appRoot, "src-tauri");
const iconsDir = join(tauriDir, "icons");
const cli = join(appRoot, "node_modules", "@tauri-apps", "cli", "tauri.js");

function generate(source, keep) {
  const scratch = mkdtempSync(join(tmpdir(), "ctrl-icons-"));
  try {
    execFileSync(process.execPath, [cli, "icon", join(tauriDir, source), "--output", scratch], {
      cwd: appRoot,
      stdio: "ignore",
    });
    for (const name of readdirSync(scratch, { withFileTypes: true })) {
      if (name.isFile() && keep(name.name)) {
        copyFileSync(join(scratch, name.name), join(iconsDir, name.name));
        console.log(`${source} -> icons/${name.name}`);
      }
    }
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
}

generate("icon-windows.svg", (name) => name !== "icon.icns");
generate("icon-macos.svg", (name) => name === "icon.icns");
