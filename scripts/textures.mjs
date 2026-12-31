// Bake reusable scalar noise fields and a distant sky. No downloaded art.
import sharp from "sharp";
import { mkdirSync } from "node:fs";
mkdirSync("public", { recursive: true });
let s = 344132;
function rand() {
  s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
  return s / 4294967296;
}
const field = Float32Array.from({ length: 1024 * 1024 }, rand);
function sample(x, y) {
  return field[(x & 1023) + ((y & 1023) << 10)];
}
function noise(x, y, mask = 1023) {
  const i = Math.floor(x),
    j = Math.floor(y);
  x -= i;
  y -= j;
  const a = x * x * (3 - 2 * x),
    b = y * y * (3 - 2 * y);
  return (
    (1 - b) * ((1 - a) * sample(i & mask, j) + a * sample((i + 1) & mask, j)) +
    b * ((1 - a) * sample(i & mask, j + 1) + a * sample((i + 1) & mask, j + 1))
  );
}
function fbm(x, y, layers, wrap = 1024, fall = 0.55) {
  let sum = 0,
    a = 0.5;
  for (let k = 0; k < layers; k++) {
    sum += noise(x, y, wrap - 1) * a;
    x = x * 2 + 23;
    y = y * 2 + 71;
    wrap *= 2;
    a *= fall;
  }
  return sum;
}
const byte = (n) => Math.max(0, Math.min(255, n));
async function surfaces() {
  const width = 2048,
    height = 1024,
    data = Buffer.alloc(width * height * 3);
  for (let i = 0; i < width * height; i++) {
    const x = (i % width) / width,
      y = Math.floor(i / width) / height;
    const w = fbm(x * 8, 4 * y, 8, 8),
      v = fbm(x * 16 + 70, 8 * y + 145, 8, 16);
    const u = x + (v - 0.5) * 0.078,
      t = y + (w - 0.5) * 0.15;
    const clouds = fbm(u * 16, t * 12, 8, 16, 0.61);
    const terrain = fbm(x * 8 + 100, y * 4 + 250, 9, 8, 0.59);
    const storms = fbm(u * 8, t * 32, 7, 8, 0.6);
    data[i * 3] = byte((terrain - 0.58) * 530 + 128);
    data[i * 3 + 1] = byte((clouds - 0.63) * 520 + 128);
    data[i * 3 + 2] = byte((storms - 0.61) * 510 + 128);
  }
  await sharp(data, { raw: { width, height, channels: 3 } })
    .webp({ quality: 96, smartSubsample: true })
    .toFile("public/fields.webp");
}
async function sky() {
  const width = 2400,
    height = 1500,
    data = new Float32Array(width * height * 3);
  const gauss = (d) => Math.exp(-d * d);
  for (let i = 0; i < width * height; i++) {
    const x = (i % width) / width,
      y = Math.floor(i / width) / height;
    const w = fbm(x * 7 + 35, y * 4 + 71, 7),
      v = fbm(x * 8, y * 5 + 77, 7);
    const f = fbm(9 * x + w * 1.7, 6 * y + v * 1.6, 10, 1024, 0.65);
    const diff = y - 0.51 + (x - 0.76) * 1.47 + 0.33 * (w - 0.5);
    const d = gauss(diff * 3.6),
      e = gauss((diff + 0.09) * 8);
    const reach = 0.12 + 0.88 * gauss((x - 0.77) * 2.9);
    const dust = fbm(x * 24 + 3 * f, y * 15 + v, 8, 1024, 0.58);
    const a = (0.25 + 1.6 * d + 0.36 * e) * reach;
    const l =
      a *
      (Math.pow(Math.max(0.03, f - 0.22), 2.65) * 1.85 + 0.028) *
      (0.21 + dust);
    const purple = gauss((x - 0.92) * 7) + 0.56 * gauss((x - 0.43) * 8);
    const grain = (rand() - 0.5) * (2 + 9 * l);
    data[i * 3] = 3 + grain + l * (24 + purple * 51) + a * 3;
    data[i * 3 + 1] = 5 + grain + l * (55 - purple * 22) + a * 6;
    data[i * 3 + 2] = 13 + grain + l * (117 + purple * 24) + a * 14;
  }
  function light(x, y, r, p, col, spikes = false) {
    const n = Math.ceil(r * 3);
    for (let j = -n; j <= n; j++)
      for (let k = -n; k <= n; k++) {
        if (x + k < 0 || x + k >= width || y + j < 0 || y + j >= height)
          continue;
        const m = ((y + j) * width + x + k) * 3;
        const v =
          (spikes
            ? gauss(k / r) * gauss(j * 1.4) + gauss(k * 1.4) * gauss(j / r)
            : Math.exp(-(j * j + k * k) / (r * r))) * p;
        for (let c = 0; c < 3; c++) data[m + c] += col[c] * v;
      }
  }
  for (let i = 0; i < 11800; i++) {
    const x = Math.floor(rand() * width),
      y = Math.floor(rand() * height);
    const scale = Math.pow(rand(), 6),
      col =
        rand() < 0.12
          ? [1, 0.81, 0.69]
          : rand() < 0.5
            ? [0.64, 0.78, 1]
            : [0.91, 0.94, 1];
    const power =
      (35 + rand() * 155 + 65 * scale) * (0.52 + (0.48 * x) / width);
    light(x, y, 0.38 + scale * 0.91, power, col);
    if (scale > 0.7) light(x, y, scale * 3, power * 0.14, col);
    if (scale > 0.976 && rand() < 0.35) {
      light(x, y, 9, power * 0.15, [0.36, 0.55, 1]);
      light(x, y, 5 + rand() * 6, power * 0.52, col, true);
      light(x, y, 1.6, 242, col);
    }
  }
  await sharp(Buffer.from(data.map(byte)), {
    raw: { width, height, channels: 3 },
  })
    .webp({ quality: 95 })
    .toFile("public/sky.webp");
}
await Promise.all([surfaces(), sky()]);
