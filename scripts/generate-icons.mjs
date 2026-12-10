import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const buildDir = path.resolve('build');
fs.mkdirSync(buildDir, { recursive: true });

function crc32(buf) {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc ^= buf[i];
    for (let j = 0; j < 8; j++) {
      crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function makeChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function createStudioPng(size) {
  const raw = Buffer.alloc(size * (1 + size * 4));
  const cx = size / 2;
  const cy = size / 2;
  const rOuter = size * 0.42;
  const rInner = size * 0.25;

  for (let y = 0; y < size; y++) {
    const rowStart = y * (1 + size * 4);
    raw[rowStart] = 0;
    for (let x = 0; x < size; x++) {
      const idx = rowStart + 1 + x * 4;
      const dx = x - cx;
      const dy = y - cy;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const angle = Math.atan2(dy, dx);

      // Dark obsidian rounded chassis
      let r = 10, g = 13, b = 20, a = 255;

      // Subtle radial studio glow
      if (dist < rOuter * 1.15) {
        const t = Math.max(0, 1 - dist / (rOuter * 1.15));
        r += Math.round(t * 12);
        g += Math.round(t * 28);
        b += Math.round(t * 48);
      }

      // Neon cyan/indigo outer ring (waveform knob)
      if (Math.abs(dist - rOuter) < size * 0.045) {
        const mix = (Math.sin(angle * 2) + 1) * 0.5;
        r = Math.round(6 + mix * 93);
        g = Math.round(182 - mix * 80);
        b = Math.round(212 + mix * 29);
      }

      // Center equalizer bars
      if (dist < rInner) {
        const barW = size * 0.04;
        const relX = Math.abs(dx);
        const barIdx = Math.round(dx / (barW * 2.1));
        const inBar = Math.abs(dx - barIdx * barW * 2.1) < barW * 0.72;
        const barH = (barIdx % 2 === 0 ? 0.72 : 0.44) * rInner;
        if (inBar && Math.abs(dy) < barH && Math.abs(barIdx) <= 2) {
          r = 34;
          g = 211;
          b = 238;
        }
      }

      raw[idx] = Math.min(255, r);
      raw[idx + 1] = Math.min(255, g);
      raw[idx + 2] = Math.min(255, b);
      raw[idx + 3] = a;
    }
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  const compressed = zlib.deflateSync(raw, { level: 9 });

  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', compressed),
    makeChunk('IEND', Buffer.alloc(0)),
  ]);
}

function createIcoFromPngs(pngEntries) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0); // reserved
  header.writeUInt16LE(1, 2); // ICO
  header.writeUInt16LE(pngEntries.length, 4);

  const dirEntries = [];
  let offset = 6 + pngEntries.length * 16;

  for (const { size, data } of pngEntries) {
    const entry = Buffer.alloc(16);
    entry[0] = size >= 256 ? 0 : size;
    entry[1] = size >= 256 ? 0 : size;
    entry[2] = 0;
    entry[3] = 0;
    entry.writeUInt16LE(1, 4); // planes
    entry.writeUInt16LE(32, 6); // bpp
    entry.writeUInt32LE(data.length, 8);
    entry.writeUInt32LE(offset, 12);
    dirEntries.push(entry);
    offset += data.length;
  }

  return Buffer.concat([header, ...dirEntries, ...pngEntries.map((e) => e.data)]);
}

const png512 = createStudioPng(512);
const png256 = createStudioPng(256);
const png64 = createStudioPng(64);
const png32 = createStudioPng(32);

fs.writeFileSync(path.join(buildDir, 'icon.png'), png512);
fs.writeFileSync(
  path.join(buildDir, 'icon.ico'),
  createIcoFromPngs([
    { size: 256, data: png256 },
    { size: 64, data: png64 },
    { size: 32, data: png32 },
  ])
);
console.log('Generated build/icon.png and build/icon.ico');
