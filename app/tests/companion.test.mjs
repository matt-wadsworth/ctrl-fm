import { appNotes } from "../src/lib/appNotes.ts";
import assert from "node:assert/strict";
import test from "node:test";
import { diagnostics } from "../src/lib/diagnostics.ts";
import { estimate } from "../src/lib/transfer.ts";

test("download estimates handle warmup, unknown sizes and completion", () => {
  const transfer = { received: 100, total: 251 };
  assert.equal(estimate(transfer, 0), null);
  assert.deepEqual(estimate(transfer, 2), { rate: 50, seconds: 4 });
  assert.equal(estimate({ ...transfer, total: 0 }, 2).seconds, null);
  assert.equal(estimate({ ...transfer, total: 100 }, 2).seconds, null);
  assert.equal(estimate({ received: 0, total: 10 }, 2), null);
});

test("support report omits paths, raw errors and filenames", () => {
  const secret = "C:\\Users\\private\\game";
  const report = diagnostics({
    platform: "win", appVersion: "0.3.0", game: { root: secret, store: "steam" },
    gameVersion: "27.1.1", userDir: secret, logDir: secret, manifestError: secret,
    backup: { path: secret, files: 3 }, blocked: [secret], missing: [], bundles: [{ name: secret }],
    installedVersion: secret, home: "repair", skin: "modified",
  }, ["io", "network"]);
  assert.ok(!report.includes("private"));
  assert.match(report, /27\.1\.1 \(steam\)/);
  assert.match(report, /io, network/);
  assert.match(diagnostics(null, ["io"]), /io/);
});

test("in-app notes keep changelog content and omit manual installation instructions", () => {
  const footer = "**Windows:** download the installer. **macOS:** download the disk image.";
  const body = "### Changed\r\n\r\n- Improved **downloads**.\r\n- Read [details](https://example.org).\r\n\r\n" + footer;
  assert.deepEqual(appNotes(body), [
    { heading: true, bullet: false, text: "Changed" },
    { heading: false, bullet: true, text: "Improved downloads." },
    { heading: false, bullet: true, text: "Read details." },
  ]);
  for (const empty of [null, " \n", footer]) assert.deepEqual(appNotes(empty), []);
});
