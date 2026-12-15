import type { EngineError, Snapshot } from "./types";

// Build from known fields only. Logs, messages, filenames and paths can contain personal data.
export function diagnostics(snapshot: Snapshot | null, errors: EngineError["code"][]) {
  const version = (value?: string | null) => value && /^v?\d+(?:\.\d+){0,4}(?:-[a-z0-9.]+)?$/i.test(value) ? value : "unknown";
  const lines = ["CTRL Companion diagnostics"];
  if (snapshot) {
    const s = snapshot;
    lines.push(
      "Companion " + version(s.appVersion),
      "OS " + (s.platform === "mac" ? "macOS" : "Windows"),
      "FM " + version(s.gameVersion) + " (" + (s.game?.store ?? "unknown") + ")",
      "Game running " + s.gameRunning,
      "Compatibility " + s.compatibility,
      "CTRL installed " + version(s.installedVersion) + ", latest " + version(s.latestVersion),
      "Status " + s.home + ", skin " + (s.skin ?? "unknown"),
      "Manifest " + (s.manifestStale ? "cached" : s.manifestError ? "unavailable" : "current"),
      "Bundles " + s.bundles.length + ", blocked " + s.blocked.length + ", missing " + s.missing.length,
      "Backup files " + s.backup.files + ", recovered " + s.recovered,
    );
  }
  lines.push("Recent error codes " + (errors.join(", ") || "none"));
  return lines.join("\n");
}
