#!/usr/bin/env node
"use strict";

const fs = require("node:fs/promises");
const path = require("node:path");
const sharp = require("sharp");

const root = path.resolve(__dirname, "..");
const source = process.argv[2];
const outputName = process.argv[3] || "huanyu_guanyu_tennis";
const width = 336;
const height = 504;
const delay = [700, 160, 120, 110, 100, 160, 550, 220, 300];

async function build() {
  if (!source) {
    throw new Error("Usage: node scripts/build_guanyu_avatar.cjs <3-by-3-sprite-sheet.png> [asset-name]");
  }
  if (!/^[a-z0-9_-]+$/.test(outputName)) {
    throw new Error("The asset name must use lowercase letters, numbers, underscores or hyphens.");
  }

  const metadata = await sharp(source).metadata();
  if (!metadata.width || !metadata.height) {
    throw new Error("The sprite sheet has no image dimensions.");
  }

  const frames = [];
  for (let index = 0; index < delay.length; index += 1) {
    const column = index % 3;
    const row = Math.floor(index / 3);
    // Trim the generated panel seams; the artwork itself is left unchanged.
    const left = Math.round((column * metadata.width) / 3) + 2;
    const top = Math.round((row * metadata.height) / 3) + 2;
    const right = Math.round(((column + 1) * metadata.width) / 3) - 2;
    const bottom = Math.round(((row + 1) * metadata.height) / 3) - 2;
    frames.push(
      await sharp(source)
        .extract({ left, top, width: right - left, height: bottom - top })
        .resize(width, height, { fit: "cover" })
        .png()
        .toBuffer()
    );
  }

  const prefix = path.join(root, "assets", outputName);
  await sharp(frames, { join: { animated: true } })
    .webp({ quality: 86, effort: 6, loop: 0, delay })
    .toFile(`${prefix}_animated.webp`);
  await sharp(frames, { join: { animated: true } })
    .gif({ effort: 7, colours: 256, dither: 0.7, loop: 0, delay })
    .toFile(`${prefix}_animated.gif`);
  await sharp(frames[6])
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
