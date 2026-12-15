import { readFile, writeFile } from 'node:fs/promises';

import { PNG } from 'pngjs';

const SOURCE = 'assets/images/android-icon-monochrome.png';
const TARGET = 'assets/images/notification-icon.png';
const SIZE = 96;
const MARGIN = 0.06;

const ALPHA_CUTOFF = 32;

const source = PNG.sync.read(await readFile(SOURCE));

let minX = source.width;
let minY = source.height;
let maxX = -1;
let maxY = -1;

for (let y = 0; y < source.height; y += 1) {
  for (let x = 0; x < source.width; x += 1) {
    if (source.data[(y * source.width + x) * 4 + 3] > ALPHA_CUTOFF) {
      if (x < minX) minX = x;
      if (y < minY) minY = y;
      if (x > maxX) maxX = x;
      if (y > maxY) maxY = y;
    }
  }
}

if (maxX < 0) {
  throw new Error(`${SOURCE} is empty after the alpha cutoff`);
}

const boxW = maxX - minX + 1;
const boxH = maxY - minY + 1;
const inner = Math.round(SIZE * (1 - 2 * MARGIN));
const scale = inner / Math.max(boxW, boxH);
const drawW = Math.max(1, Math.round(boxW * scale));
const drawH = Math.max(1, Math.round(boxH * scale));
const offsetX = Math.floor((SIZE - drawW) / 2);
const offsetY = Math.floor((SIZE - drawH) / 2);

const output = new PNG({ width: SIZE, height: SIZE });
output.data.fill(0);

for (let y = 0; y < drawH; y += 1) {
  for (let x = 0; x < drawW; x += 1) {
    const sx = minX + Math.min(boxW - 1, Math.floor(x / scale || 0));
    const sy = minY + Math.min(boxH - 1, Math.floor(y / scale || 0));
    const srcAlpha = source.data[(sy * source.width + sx) * 4 + 3];
    const target = ((offsetY + y) * SIZE + offsetX + x) * 4;

    output.data[target] = 255;
    output.data[target + 1] = 255;
    output.data[target + 2] = 255;
    output.data[target + 3] = srcAlpha;
  }
}

await writeFile(TARGET, PNG.sync.write(output));

console.log(`Wrote ${TARGET} (${SIZE}x${SIZE}). Shape box ${boxW}x${boxH} at ${minX},${minY}.`);
