/**
 * Generates PWA icons (PNG) without any image dependencies.
 * Draws the FORGE mark: a rounded warm-gradient tile with a cut "F".
 *
 *   node scripts/generate-icons.mjs
 */
import { deflateSync } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

const crcTable = new Uint32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc32 = (buf) => {
  let c = 0xffffffff;
  for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
const chunk = (type, data) => {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
};

function encodePNG(width, height, rgba) {
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (width * 4 + 1)] = 0;
    rgba.copy(raw, y * (width * 4 + 1) + 1, y * width * 4, (y + 1) * width * 4);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

const lerp = (a, b, t) => a + (b - a) * t;
const TOP = [242, 193, 78];
const BOTTOM = [232, 99, 43];
const INK = [26, 18, 8];
const BG = [11, 12, 16];

/** Signed distance to a rounded rectangle. */
function sdRoundRect(px, py, cx, cy, hw, hh, r) {
  const dx = Math.abs(px - cx) - hw + r;
  const dy = Math.abs(py - cy) - hh + r;
  const ox = Math.max(dx, 0);
  const oy = Math.max(dy, 0);
  return Math.hypot(ox, oy) + Math.min(Math.max(dx, dy), 0) - r;
}

/** The "F" glyph in the 32-unit design grid, as axis-aligned rectangles. */
const F_RECTS = [
  [10, 8, 13, 17], // stem + full width top bar region trimmed below
  [14.8, 12.5, 8.2, 3], // cut-out 1 (removed)
  [16.8, 20, 6.2, 5], // cut-out 2 (removed)
];

function insideF(x, y) {
  const [sx, sy, sw, sh] = F_RECTS[0];
  if (x < sx || x > sx + sw || y < sy || y > sy + sh) return false;
  for (let i = 1; i < F_RECTS.length; i++) {
    const [cx, cy, cw, ch] = F_RECTS[i];
    if (x >= cx && x <= cx + cw && y >= cy && y <= cy + ch) return false;
  }
  return true;
}

function render(size, { maskable }) {
  const buf = Buffer.alloc(size * size * 4);
  const SS = 4; // supersampling
  // Maskable icons need the mark inside the safe zone (80% circle): shrink the tile.
  const tileScale = maskable ? 0.72 : 30 / 32;
  const radius = (maskable ? 0.26 : 9 / 32) * size * tileScale;
  const half = (size * tileScale) / 2;
  const c = size / 2;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let r = 0,
        g = 0,
        b = 0,
        a = 0;
      for (let sy = 0; sy < SS; sy++) {
        for (let sx = 0; sx < SS; sx++) {
          const px = x + (sx + 0.5) / SS;
          const py = y + (sy + 0.5) / SS;
          const d = sdRoundRect(px, py, c, c, half, half, radius);
          let cr, cg, cb, ca;
          if (d <= 0) {
            const t =
              ((px - (c - half)) / (2 * half) +
                (py - (c - half)) / (2 * half)) /
              2;
            // design-grid coordinates (0..32) inside the tile
            const gx = ((px - (c - half)) / (2 * half)) * 32;
            const gy = ((py - (c - half)) / (2 * half)) * 32;
            if (insideF(gx, gy)) {
              [cr, cg, cb] = INK;
            } else {
              cr = lerp(TOP[0], BOTTOM[0], t);
              cg = lerp(TOP[1], BOTTOM[1], t);
              cb = lerp(TOP[2], BOTTOM[2], t);
            }
            ca = 255;
          } else if (maskable) {
            [cr, cg, cb] = BG;
            ca = 255;
          } else {
            cr = cg = cb = 0;
            ca = 0;
          }
          r += cr;
          g += cg;
          b += cb;
          a += ca;
        }
      }
      const n = SS * SS;
      const i = (y * size + x) * 4;
      buf[i] = Math.round(r / n);
      buf[i + 1] = Math.round(g / n);
      buf[i + 2] = Math.round(b / n);
      buf[i + 3] = Math.round(a / n);
    }
  }
  return encodePNG(size, size, buf);
}

mkdirSync('public/icons', { recursive: true });
writeFileSync('public/icons/icon-192.png', render(192, { maskable: false }));
writeFileSync('public/icons/icon-512.png', render(512, { maskable: false }));
writeFileSync(
  'public/icons/icon-maskable-512.png',
  render(512, { maskable: true }),
);
console.log('icons written to public/icons');
