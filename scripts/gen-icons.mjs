// PWA 아이콘 PNG 생성 — 외부 의존성 없이 zlib만 사용
// p 오비탈 모양 (두 로브 + 고리) 아이콘을 픽셀 단위로 그린다.
import { deflateSync } from "node:zlib";
import { writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const outDir = join(dirname(fileURLToPath(import.meta.url)), "..", "public");
mkdirSync(outDir, { recursive: true });

function crc32(buf) {
  let table = crc32.table;
  if (!table) {
    table = crc32.table = new Int32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      table[n] = c;
    }
  }
  let c = ~0;
  for (let i = 0; i < buf.length; i++) c = table[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return ~c >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}

function encodePng(width, height, rgba) {
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  // 스캔라인마다 필터 바이트 0 추가
  const raw = Buffer.alloc(height * (1 + width * 4));
  for (let y = 0; y < height; y++) {
    raw[y * (1 + width * 4)] = 0;
    rgba.copy(raw, y * (1 + width * 4) + 1, y * width * 4, (y + 1) * width * 4);
  }
  return Buffer.concat([
    sig,
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

// ── 그리기 도우미 ──────────────────────────

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function inEllipse(x, y, cx, cy, rx, ry) {
  const dx = (x - cx) / rx;
  const dy = (y - cy) / ry;
  return dx * dx + dy * dy <= 1;
}

function ellipseRingDist(x, y, cx, cy, rx, ry) {
  const dx = (x - cx) / rx;
  const dy = (y - cy) / ry;
  return Math.abs(Math.sqrt(dx * dx + dy * dy) - 1);
}

function drawIcon(size) {
  const rgba = Buffer.alloc(size * size * 4);
  const s = size / 512; // 512 기준 좌표계
  const corner = 110 * s;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4;

      // 모서리 둥근 사각형 마스크
      let inside = true;
      const cx = Math.min(x, size - 1 - x);
      const cy = Math.min(y, size - 1 - y);
      if (cx < corner && cy < corner) {
        const ddx = corner - cx;
        const ddy = corner - cy;
        inside = ddx * ddx + ddy * ddy <= corner * corner;
      }
      if (!inside) {
        rgba[i + 3] = 0;
        continue;
      }

      // 대각선 그라디언트 배경 #4F8EF7 → #A259FF
      const t = (x / size + y / size) / 2;
      let r = lerp(0x4f, 0xa2, t);
      let g = lerp(0x8e, 0x59, t);
      let b = lerp(0xf7, 0xff, t);

      // p 오비탈 로브 2개 (흰색 반투명)
      const lobeTop = inEllipse(x, y, 256 * s, 166 * s, 62 * s, 96 * s);
      const lobeBot = inEllipse(x, y, 256 * s, 346 * s, 62 * s, 96 * s);
      if (lobeTop || lobeBot) {
        const a = 0.78;
        r = lerp(r, 255, a);
        g = lerp(g, 255, a);
        b = lerp(b, 255, a);
      }

      // 가운데 고리
      const ringDist = ellipseRingDist(x, y, 256 * s, 256 * s, 96 * s, 26 * s);
      if (ringDist < 0.16) {
        const a = 0.9 * Math.max(0, 1 - ringDist / 0.16);
        r = lerp(r, 255, a);
        g = lerp(g, 255, a);
        b = lerp(b, 255, a);
      }

      // 중심 원
      if (inEllipse(x, y, 256 * s, 256 * s, 18 * s, 18 * s)) {
        r = g = b = 255;
      }

      rgba[i] = Math.round(r);
      rgba[i + 1] = Math.round(g);
      rgba[i + 2] = Math.round(b);
      rgba[i + 3] = 255;
    }
  }
  return encodePng(size, size, rgba);
}

for (const size of [192, 512]) {
  const png = drawIcon(size);
  writeFileSync(join(outDir, `icon-${size}.png`), png);
  console.log(`icon-${size}.png generated (${png.length} bytes)`);
}
