#!/usr/bin/env node
"use strict";

const fs = require("node:fs/promises");
const path = require("node:path");
const sharp = require("sharp");

const root = path.resolve(__dirname, "..");
const source = process.argv[2];

async function build() {
  if (!source) {
    throw new Error("Usage: node scripts/build_guanyu_avatar.cjs <sprite-sheet.png|manifest.json> [asset-name]");
  }
  const isManifest = path.extname(source).toLowerCase() === ".json";
  const base = isManifest ? path.dirname(path.resolve(source)) : process.cwd();
  const config = isManifest
    ? JSON.parse(await fs.readFile(source, "utf8"))
    : {
        width: 336,
        height: 504,
        posterFrame: 6,
        delay: [700, 160, 120, 110, 100, 160, 550, 220, 300],
        segments: [{ file: path.resolve(source), columns: 3, rows: 3 }],
      };
  const outputName = process.argv[3] || config.assetName || "huanyu_guanyu_tennis";
  const { width, height } = config;
  if (!/^[a-z0-9_-]+$/.test(outputName)) {
    throw new Error("The asset name must use lowercase letters, numbers, underscores or hyphens.");
  }
  if (![width, height].every((value) => Number.isInteger(value) && value > 0)) {
    throw new Error("Output dimensions must be positive integers.");
  }

  const frames = [];
  for (const segment of config.segments) {
    const filename = path.resolve(base, segment.file);
    const { columns, rows } = segment;
    if (![columns, rows].every((value) => Number.isInteger(value) && value > 0)) {
      throw new Error("Sprite grid dimensions must be positive integers.");
    }
    const metadata = await sharp(filename).metadata();
    if (!metadata.width || !metadata.height) {
      throw new Error("The sprite sheet has no image dimensions.");
    }
    const indices = segment.frames || Array.from({ length: columns * rows }, (_, index) => index);
    for (const index of indices) {
      if (!Number.isInteger(index) || index < 0 || index >= columns * rows) {
        throw new Error(`Invalid sprite index: ${index}`);
      }
      const column = index % columns;
      const row = Math.floor(index / columns);
      // Trim panel seams; only generated artwork supplies the motion poses.
      const left = Math.round((column * metadata.width) / columns) + 2;
      const top = Math.round((row * metadata.height) / rows) + 2;
      const right = Math.round(((column + 1) * metadata.width) / columns) - 2;
      const bottom = Math.round(((row + 1) * metadata.height) / rows) - 2;
      frames.push(
        await sharp(filename)
          .extract({ left, top, width: right - left, height: bottom - top })
          .resize(width, height, { fit: "cover" })
          .png()
          .toBuffer()
      );
    }
  }
  const delay = config.delay || frames.map((_, index) => config.holds?.[index] ?? config.frameDuration);
  if (delay.length !== frames.length || !delay.every((ms) => Number.isInteger(ms) && ms >= 20 && ms % 10 === 0)) {
    throw new Error("Each frame needs a delay of at least 20 ms, in multiples of 10 ms.");
  }
  if (!frames[config.posterFrame]) {
    throw new Error("The poster frame is outside the animation sequence.");
  }

  const prefix = path.join(root, "assets", outputName);
  await sharp(frames, { join: { animated: true } })
    .webp({ quality: 86, effort: 6, loop: 0, delay })
    .toFile(`${prefix}_animated.webp`);
  await sharp(frames, { join: { animated: true } })
    .gif({ effort: 7, colours: 256, dither: 0.7, loop: 0, delay })
    .toFile(`${prefix}_animated.gif`);
  await sharp(frames[config.posterFrame])
    .webp({ quality: 92, effort: 6 })
    .toFile(`${prefix}_still.webp`);

  for (const suffix of ["animated.webp", "animated.gif", "still.webp"]) {
    const filename = `${prefix}_${suffix}`;
    const { size } = await fs.stat(filename);
    console.log(`${path.relative(root, filename)}: ${(size / 1024).toFixed(0)} KB`);
  }
  console.log(`${frames.length} frames, ${width} x ${height}, ${delay.reduce((sum, ms) => sum + ms, 0)} ms loop`);
}

build().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
