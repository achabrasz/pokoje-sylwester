// Zero-dependency PNG generator for og-preview.png (1200x630) so Messenger/WhatsApp link previews look like a legit Google Sheet!
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const W = 1200;
const H = 630;
const buf = Buffer.alloc(W * H * 4);

function setPx(x, y, r, g, b, a = 255) {
  if (x < 0 || x >= W || y < 0 || y >= H) return;
  const i = (y * W + x) * 4;
  buf[i] = r;
  buf[i + 1] = g;
  buf[i + 2] = b;
  buf[i + 3] = a;
}

function fillRect(x0, y0, w, h, r, g, b) {
  const x1 = Math.min(W, Math.max(0, Math.round(x0 + w)));
  const y1 = Math.min(H, Math.max(0, Math.round(y0 + h)));
  const xs = Math.min(W, Math.max(0, Math.round(x0)));
  const ys = Math.min(H, Math.max(0, Math.round(y0)));
  for (let y = ys; y < y1; y++) {
    for (let x = xs; x < x1; x++) {
      setPx(x, y, r, g, b, 255);
    }
  }
}

function fillRoundRect(x0, y0, w, h, rad, r, g, b) {
  for (let y = Math.round(y0); y < Math.round(y0 + h); y++) {
    for (let x = Math.round(x0); x < Math.round(x0 + w); x++) {
      let dx = 0, dy = 0;
      if (x < x0 + rad) dx = x0 + rad - x;
      else if (x > x0 + w - rad - 1) dx = x - (x0 + w - rad - 1);
      if (y < y0 + rad) dy = y0 + rad - y;
      else if (y > y0 + h - rad - 1) dy = y - (y0 + h - rad - 1);
      if (dx * dx + dy * dy <= rad * rad) {
        setPx(x, y, r, g, b, 255);
      }
    }
  }
}

// Background: Google Sheets workspace gray/white
fillRect(0, 0, W, H, 249, 251, 253);
// Top toolbar strip
fillRect(0, 0, W, 68, 249, 251, 253);
fillRoundRect(24, 16, 36, 42, 6, 24, 128, 56);
// White grid lines inside green icon
fillRect(31, 32, 22, 2, 255, 255, 255);
fillRect(31, 39, 22, 2, 255, 255, 255);
fillRect(31, 46, 22, 2, 255, 255, 255);
fillRect(31, 32, 2, 16, 255, 255, 255);
fillRect(41, 32, 2, 16, 255, 255, 255);
fillRect(51, 32, 2, 16, 255, 255, 255);

// Fake title pill & menu pills
fillRoundRect(76, 18, 140, 18, 4, 60, 64, 67);
fillRoundRect(76, 44, 420, 10, 3, 180, 186, 194);
// Share blue button top right
fillRoundRect(1030, 18, 140, 36, 18, 194, 231, 255);

// Action toolbar pill
fillRoundRect(16, 72, W - 32, 36, 18, 237, 242, 250);

// Formula bar
fillRect(0, 116, W, 28, 255, 255, 255);
fillRect(0, 144, W, 1, 218, 220, 224);

// Spreadsheet grid area
fillRect(0, 145, W, H - 145, 255, 255, 255);
// Column header bar & row number bar
fillRect(0, 145, W, 26, 248, 249, 250);
fillRect(0, 145, 46, H - 145, 248, 249, 250);

const colW = 115;
const rowH = 24;

// Colored blocks mimicking the screenshot (blue left col, yellow room blocks, blue right cols)
// Col A blue cells
for (let r = 0; r < 17; r++) {
  fillRect(47, 171 + r * rowH, colW - 1, rowH - 1, 164, 194, 244);
  fillRoundRect(57, 178 + r * rowH, 68 + ((r * 19) % 30), 9, 4, 118, 152, 212);
}

// Center yellow/grey blocks (Cols D..H => index 3..7)
const blocks = [
  // Top pavilions
  [3, 1, 5, 4, [255, 229, 153], [214, 184, 98]],
  [5, 3, 1, 2, [183, 183, 183], [150, 150, 150]],
  [7, 5, 1, 3, [183, 183, 183], [150, 150, 150]],
  // Floor 1
  [3, 9, 6, 4, [255, 229, 153], [214, 184, 98]],
  [3, 13, 1, 1, [183, 183, 183], [150, 150, 150]],
  // Right blue lists
  [8, 2, 1, 7, [164, 194, 244], [118, 152, 212]],
  [9, 2, 1, 8, [164, 194, 244], [118, 152, 212]],
  // Floor 2
  [3, 16, 3, 3, [255, 229, 153], [214, 184, 98]],
];

for (const [c0, r0, cw, rh, bg, fg] of blocks) {
  for (let dr = 0; dr < rh; dr++) {
    for (let dc = 0; dc < cw; dc++) {
      const x = 47 + (c0 + dc) * colW;
      const y = 171 + (r0 + dr) * rowH;
      fillRect(x, y, colW - 1, rowH - 1, bg[0], bg[1], bg[2]);
      fillRoundRect(x + 10, y + 7, 56 + (((dr + dc) * 23) % 34), 9, 4, fg[0], fg[1], fg[2]);
    }
  }
}

// Grid lines
for (let x = 46; x < W; x += colW) {
  fillRect(x, 145, 1, H - 145, 226, 229, 233);
}
for (let y = 171; y < H; y += rowH) {
  fillRect(0, y, W, 1, 226, 229, 233);
}
// Active cell selection A1 blue border
fillRect(46, 171, colW, 2, 26, 115, 232);
fillRect(46, 171 + rowH - 2, colW, 2, 26, 115, 232);
fillRect(46, 171, 2, rowH, 26, 115, 232);
fillRect(46 + colW - 2, 171, 2, rowH, 26, 115, 232);

// Box-blur the grid interior slightly (y >= 173, x >= 48) so preview looks realistically blurred
const copy = Buffer.from(buf);
const R = 4;
for (let y = 175; y < H - 36; y++) {
  for (let x = 50; x < W - 4; x++) {
    let sr = 0, sg = 0, sb = 0, cnt = 0;
    for (let dy = -R; dy <= R; dy += 2) {
      for (let dx = -R; dx <= R; dx += 2) {
        const ny = Math.min(H - 1, Math.max(172, y + dy));
        const nx = Math.min(W - 1, Math.max(48, x + dx));
        const idx = (ny * W + nx) * 4;
        sr += copy[idx];
        sg += copy[idx + 1];
        sb += copy[idx + 2];
        cnt++;
      }
    }
    const o = (y * W + x) * 4;
    buf[o] = Math.round(sr / cnt);
    buf[o + 1] = Math.round(sg / cnt);
    buf[o + 2] = Math.round(sb / cnt);
  }
}

// Bottom tab strip
fillRect(0, H - 36, W, 36, 248, 249, 250);
fillRect(0, H - 36, W, 1, 218, 220, 224);
fillRoundRect(90, H - 31, 95, 26, 6, 232, 240, 254);

// Encode PNG
function crc32(b) {
  let c = 0xffffffff;
  for (let i = 0; i < b.length; i++) {
    c ^= b[i];
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const t = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.concat([t, data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(crcBuf), 0);
  return Buffer.concat([len, t, data, crc]);
}

const raw = Buffer.alloc(H * (1 + W * 4));
for (let y = 0; y < H; y++) {
  raw[y * (1 + W * 4)] = 0; // filter None
  buf.copy(raw, y * (1 + W * 4) + 1, y * W * 4, (y + 1) * W * 4);
}

const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(W, 0);
ihdr.writeUInt32BE(H, 4);
ihdr[8] = 8; // bit depth
ihdr[9] = 6; // RGBA
ihdr[10] = 0;
ihdr[11] = 0;
ihdr[12] = 0;

const png = Buffer.concat([
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
  chunk('IHDR', ihdr),
  chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
  chunk('IEND', Buffer.alloc(0)),
]);

const outPath = path.join(__dirname, '..', 'public', 'og-preview.png');
fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, png);
console.log('Generated', outPath, png.length, 'bytes');
