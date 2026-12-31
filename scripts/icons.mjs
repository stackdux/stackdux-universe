import { readFile, writeFile } from "node:fs/promises";
import sharp from "sharp";

const svg = await readFile("public/icon.svg");
function raster(size) {
  return sharp(svg, { density: 900 }).resize(size, size);
}

await raster(96).png().toFile("public/favicon-96x96.png");
for (const size of [180, 192, 512]) {
  // Keep the full mark within the circular mask used by adaptive launchers.
  const pad = Math.ceil(size * (size === 180 ? 0.09 : 0.16));
  const file = size === 180 ? "apple-touch-icon" : `icon-${size}`;
  await raster(size - pad * 2)
    .flatten({ background: "#040610" })
    .extend({
      top: pad,
      bottom: pad,
      left: pad,
      right: pad,
      background: "#040610",
    })
    .png()
    .toFile(`public/${file}.png`);
}

// ICO directory entries point to independent 32-bit PNG frames.
const sizes = [16, 32, 48];
const frames = await Promise.all(sizes.map((n) => raster(n).png().toBuffer()));
const header = Buffer.alloc(6 + 16 * sizes.length);
header.writeUInt16LE(1, 2);
header.writeUInt16LE(sizes.length, 4);
let offset = header.length;
frames.forEach((frame, i) => {
  const start = 6 + i * 16;
  header[start] = header[start + 1] = sizes[i];
  header.writeUInt16LE(1, start + 4);
  header.writeUInt16LE(32, start + 6);
  header.writeUInt32LE(frame.length, start + 8);
  header.writeUInt32LE(offset, start + 12);
  offset += frame.length;
});
await writeFile("public/favicon.ico", Buffer.concat([header, ...frames]));
