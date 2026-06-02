/**
 * generate-icon.js
 * 零依赖 PNG 图标生成器 — 纯 Node.js，为 electron-builder 生成 icon.png
 *
 * 生成 256×256 紫蓝渐变圆角图标，适合 CC-Deploy 应用
 */

const zlib = require('zlib');
const fs = require('fs');
const path = require('path');

const SIZE = 256;
const RADIUS = 48; // 圆角半径

// ── CRC32 计算（PNG 块校验必须） ──
const CRC_TABLE = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) {
    c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
  }
  CRC_TABLE[n] = c;
}

function crc32(buf) {
  let crc = 0xFFFFFFFF;
  for (let i = 0; i < buf.length; i++) {
    crc = (crc >>> 8) ^ CRC_TABLE[(crc ^ buf[i]) & 0xFF];
  }
  return (crc ^ 0xFFFFFFFF) >>> 0;
}

// ── 辅助 ──
function writeUint32BE(buf, offset, value) {
  buf.writeUInt32BE(value >>> 0, offset);
}

// ── 构建 PNG ──
function buildPNG(pixels) {
  const chunks = [];

  // PNG 签名
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  chunks.push(signature);

  // IHDR
  const ihdr = Buffer.alloc(13);
  writeUint32BE(ihdr, 0, SIZE);
  writeUint32BE(ihdr, 4, SIZE);
  ihdr[8] = 8;  // bit depth
  ihdr[9] = 6;  // color type: RGBA
  ihdr[10] = 0; // compression
  ihdr[11] = 0; // filter
  ihdr[12] = 0; // interlace
  chunks.push(buildChunk('IHDR', ihdr));

  // IDAT — 原始像素 + 每行 filter byte
  const rawSize = SIZE * (1 + SIZE * 4); // filter byte + RGBA per row
  const raw = Buffer.alloc(rawSize);
  for (let y = 0; y < SIZE; y++) {
    const rowOffset = y * (1 + SIZE * 4);
    raw[rowOffset] = 0; // filter: None
    for (let x = 0; x < SIZE; x++) {
      const px = y * SIZE + x;
      const pixelOffset = rowOffset + 1 + x * 4;
      raw[pixelOffset] = pixels[px * 4];     // R
      raw[pixelOffset + 1] = pixels[px * 4 + 1]; // G
      raw[pixelOffset + 2] = pixels[px * 4 + 2]; // B
      raw[pixelOffset + 3] = pixels[px * 4 + 3]; // A
    }
  }
  const compressed = zlib.deflateSync(raw, { level: 9 });
  chunks.push(buildChunk('IDAT', compressed));

  // IEND
  chunks.push(buildChunk('IEND', Buffer.alloc(0)));

  return Buffer.concat(chunks);
}

function buildChunk(type, data) {
  const len = Buffer.alloc(4);
  writeUint32BE(len, 0, data.length);

  const typeBuf = Buffer.from(type, 'ascii');
  const crcInput = Buffer.concat([typeBuf, data]);
  const crcBuf = Buffer.alloc(4);
  writeUint32BE(crcBuf, 0, crc32(crcInput));

  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

// ── 像素绘制 ──
function createPixels() {
  const pixels = new Uint8Array(SIZE * SIZE * 4); // RGBA

  // 渐变色定义（紫 → 蓝）
  const c1 = { r: 99, g: 102, b: 241 };  // #6366f1 indigo
  const c2 = { r: 168, g: 85, b: 247 };  // #a855f7 purple

  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const idx = (y * SIZE + x) * 4;

      // 对角线渐变
      const t = (x + y) / (SIZE * 2);
      const r = Math.round(c1.r + (c2.r - c1.r) * t);
      const g = Math.round(c1.g + (c2.g - c1.g) * t);
      const b = Math.round(c1.b + (c2.b - c1.b) * t);

      pixels[idx] = r;
      pixels[idx + 1] = g;
      pixels[idx + 2] = b;

      // 圆角 alpha 遮罩
      let alpha = 255;

      // 左上角
      if (x < RADIUS && y < RADIUS) {
        const dx = RADIUS - x;
        const dy = RADIUS - y;
        if (dx * dx + dy * dy > RADIUS * RADIUS) alpha = 0;
      }
      // 右上角
      if (x >= SIZE - RADIUS && y < RADIUS) {
        const dx = x - (SIZE - RADIUS);
        const dy = RADIUS - y;
        if (dx * dx + dy * dy > RADIUS * RADIUS) alpha = 0;
      }
      // 左下角
      if (x < RADIUS && y >= SIZE - RADIUS) {
        const dx = RADIUS - x;
        const dy = y - (SIZE - RADIUS);
        if (dx * dx + dy * dy > RADIUS * RADIUS) alpha = 0;
      }
      // 右下角
      if (x >= SIZE - RADIUS && y >= SIZE - RADIUS) {
        const dx = x - (SIZE - RADIUS);
        const dy = y - (SIZE - RADIUS);
        if (dx * dx + dy * dy > RADIUS * RADIUS) alpha = 0;
      }

      pixels[idx + 3] = alpha;
    }
  }

  return pixels;
}

// ── 主流程 ──
function main() {
  const targetPath = path.join(__dirname, '..', 'resources', 'icon.png');
  const resourcesDir = path.dirname(targetPath);

  if (!fs.existsSync(resourcesDir)) {
    fs.mkdirSync(resourcesDir, { recursive: true });
  }

  console.log('正在生成图标...');
  const pixels = createPixels();
  const png = buildPNG(pixels);
  fs.writeFileSync(targetPath, png);
  console.log(`✅ 图标已生成: ${targetPath} (${png.length} bytes)`);
}

main();
