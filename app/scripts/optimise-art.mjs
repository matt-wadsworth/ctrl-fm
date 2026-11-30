// Converts the Home artwork layers to WebP for the app. The source layers are
// not kept in this repo. Pass their folder, set CTRL_ART_SOURCE, or put them
// in ../assets, which git ignores.
//
//   assets/bg.png       background plate, without players
//   assets/players.png  players on transparency
//   assets/logo.png     CTRL logo on transparency
//
// The players keep their full 2880 pixel width at high quality, which covers
// a 2x display with room to spare. The plate is a blurred gradient with no
// detail to lose, so it is stored at 1920 wide. The logo is stored lossless.
// It also writes the square source the app icon set is generated from.

import { mkdirSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const appRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const source = resolve(process.argv[2] ?? process.env.CTRL_ART_SOURCE ?? join(appRoot, "..", "assets"));
const output = join(appRoot, "src", "assets", "home");
mkdirSync(output, { recursive: true });

const layers = [
  // The plate is a soft, dark gradient. Banding is the risk, so quality stays high.
  { from: "bg.png", to: "plate.webp", width: 1920, options: { quality: 92, effort: 6, smartSubsample: true } },
  { from: "players.png", to: "players.webp", options: { quality: 90, alphaQuality: 100, effort: 6, smartSubsample: true } },
  { from: "logo.png", to: "logo.webp", options: { lossless: true, effort: 6 } },
];

let total = 0;
for (const layer of layers) {
  const from = join(source, layer.from);
  const to = join(output, layer.to);
  const image = layer.width ? sharp(from).resize({ width: layer.width, kernel: "lanczos3" }) : sharp(from);
  const info = await image.webp(layer.options).toFile(to);
  total += info.size;
  const before = statSync(from).size;
  console.log(
    `${layer.from} ${info.width}x${info.height}  ${(before / 1024).toFixed(0)} KB -> ${(info.size / 1024).toFixed(0)} KB  ${layer.to}`,
  );
}
console.log(`Total ${(total / 1024).toFixed(0)} KB (target: under 1024 KB)`);

// App icon source: the logo centred on a transparent 1024 square.
const icon = join(appRoot, "src-tauri", "app-icon.png");
await sharp(join(source, "logo.png"))
  .resize(1024, 1024, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 }, kernel: "lanczos3" })
  .png()
  .toFile(icon);
console.log(`Wrote ${icon}. Run: pnpm tauri icon src-tauri/app-icon.png`);
