#!/usr/bin/env node
/**
 * High-resolution, dithered, artifact-free generator for static 9-patch WebP
 * Liquid Glass sprites (@3x HiDPI) and pre-baked atmospheric backdrop WebP
 * textures (1280x1280 Float64 gradient math + 8x8 Bayer ordered dithering).
 *
 * Outputs:
 *   - packages/client/public/assets/glass/*.webp         ("Glassmorphism 3D" — classic top-down, full depth)
 *   - packages/client/public/assets/glass-flat/*.webp    ("Glassmorphism" — classic top-down, half highlight/shadow)
 *   - packages/client/public/assets/glass-135-3d/*.webp  ("Glassmorphism 135Deg 3D" — 135deg diagonal, full depth)
 *   - packages/client/public/assets/glass-135/*.webp     ("Glassmorphism 135Deg" — 135deg diagonal, half highlight/shadow)
 */
import fsSync from 'node:fs';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PUBLIC_ASSETS_DIR = path.resolve(__dirname, '../packages/client/public/assets');

async function main() {
  for (const dir of ['glass', 'glass-flat', 'glass-135-3d', 'glass-135']) {
    await fs.mkdir(path.join(PUBLIC_ASSETS_DIR, dir), { recursive: true });
  }

  const fallbackChromium = '/ms-playwright/chrome-headless-shell-linux64/chrome-headless-shell';
  const executablePath = fsSync.existsSync(chromium.executablePath())
    ? undefined
    : fsSync.existsSync(fallbackChromium)
      ? fallbackChromium
      : undefined;

  const browser = await chromium.launch({
    headless: true,
    ...(executablePath ? { executablePath } : {}),
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
  });
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 1280 } });

    /** @type {Record<string, string>} */
    const encodedAssets = await page.evaluate(() => {
      // Standard 8x8 Bayer ordered dithering matrix (values 0..63) for silky-smooth
      // Float64 -> Uint8 gradient quantization with zero banding.
      const BAYER_8X8 = [
        [0, 32, 8, 40, 2, 34, 10, 42],
        [48, 16, 56, 24, 50, 18, 58, 26],
        [12, 44, 4, 36, 14, 46, 6, 38],
        [60, 28, 52, 20, 62, 30, 54, 22],
        [3, 35, 11, 43, 1, 33, 9, 41],
        [51, 19, 59, 27, 49, 17, 57, 25],
        [15, 47, 7, 39, 13, 45, 5, 37],
        [63, 31, 55, 23, 61, 29, 53, 21],
      ];

      /**
       * Clamp and quantize a float channel (0..255) using 8x8 Bayer ordered dithering.
       * @param {number} val
       * @param {number} ditherOffset Centered in [-0.5, +0.5]
       */
      function quantizeDither(val, ditherOffset) {
        const q = Math.round(val + ditherOffset);
        return q < 0 ? 0 : q > 255 ? 255 : q;
      }

      /**
       * Smoothly interpolate RGB stops in Float64 space.
       * @param {Array<[number, [number, number, number]]>} stops
       * @param {number} t
       * @returns {[number, number, number]}
       */
      function sampleStopsRGB(stops, t) {
        if (t <= stops[0][0]) return stops[0][1];
        const last = stops[stops.length - 1];
        if (t >= last[0]) return last[1];
        for (let i = 0; i < stops.length - 1; i++) {
          const [t0, c0] = stops[i];
          const [t1, c1] = stops[i + 1];
          if (t >= t0 && t <= t1) {
            const u = (t - t0) / (t1 - t0);
            return [
              c0[0] + (c1[0] - c0[0]) * u,
              c0[1] + (c1[1] - c0[1]) * u,
              c0[2] + (c1[2] - c0[2]) * u,
            ];
          }
        }
        return last[1];
      }

      /**
       * Smoothly interpolate RGBA stops in Float64 space.
       * @param {Array<[number, [number, number, number, number]]>} stops
       * @param {number} t
       * @returns {[number, number, number, number]}
       */
      function sampleStopsRGBA(stops, t) {
        if (t <= stops[0][0]) return stops[0][1];
        const last = stops[stops.length - 1];
        if (t >= last[0]) return last[1];
        for (let i = 0; i < stops.length - 1; i++) {
          const [t0, c0] = stops[i];
          const [t1, c1] = stops[i + 1];
          if (t >= t0 && t <= t1) {
            const u = (t - t0) / (t1 - t0);
            return [
              c0[0] + (c1[0] - c0[0]) * u,
              c0[1] + (c1[1] - c0[1]) * u,
              c0[2] + (c1[2] - c0[2]) * u,
              c0[3] + (c1[3] - c0[3]) * u,
            ];
          }
        }
        return last[1];
      }

      /**
       * @param {number} w
       * @param {number} h
       */
      function makeCanvas(w, h) {
        const c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        const ctx = c.getContext('2d');
        if (!ctx) throw new Error('Canvas2D context unavailable');
        return { c, ctx };
      }

      /**
       * Signed distance function (in pixels) for a rounded rectangle with independent top/bottom radii.
       * @param {number} px
       * @param {number} py
       * @param {number} x
       * @param {number} y
       * @param {number} w
       * @param {number} h
       * @param {number} rTop
       * @param {number} rBot
       */
      function sdRoundedRect(px, py, x, y, w, h, rTop, rBot) {
        const cx = x + w * 0.5;
        const cy = y + h * 0.5;
        const hx = w * 0.5;
        const hy = h * 0.5;
        const rx = px - cx;
        const ry = py - cy;
        const r = ry < 0 ? rTop : rBot;
        const qx = Math.abs(rx) - (hx - r);
        const qy = Math.abs(ry) - (hy - r);
        const outDist = Math.hypot(Math.max(qx, 0), Math.max(qy, 0));
        const inDist = Math.min(Math.max(qx, qy), 0);
        return outDist + inDist - r;
      }

      /**
       * Porter-Duff source-over composite in Float64 straight-alpha RGBA.
       * @param {number} dstR
       * @param {number} dstG
       * @param {number} dstB
       * @param {number} dstA
       * @param {number} srcR
       * @param {number} srcG
       * @param {number} srcB
       * @param {number} srcA
       * @returns {[number, number, number, number]}
       */
      function overRGBA(dstR, dstG, dstB, dstA, srcR, srcG, srcB, srcA) {
        const outA = srcA + dstA * (1 - srcA);
        if (outA <= 1e-6) return [0, 0, 0, 0];
        const inv = 1 / outA;
        return [
          (srcR * srcA + dstR * dstA * (1 - srcA)) * inv,
          (srcG * srcA + dstG * dstA * (1 - srcA)) * inv,
          (srcB * srcA + dstB * dstA * (1 - srcA)) * inv,
          outA,
        ];
      }

      /**
       * 1. High-resolution (1280x1280) Float64-evaluated, 8x8 Bayer-dithered,
       * lossless WebP atmospheric light field (shared across glass themes).
       * @param {'light' | 'dark'} mode
       */
      function renderAtmosphericCanvas(mode) {
        const size = 1280;
        const { c, ctx } = makeCanvas(size, size);
        const img = ctx.createImageData(size, size);
        const data = img.data;

        /** @type {Array<[number, [number, number, number]]>} */
        const baseStops =
          mode === 'light'
            ? [
                [0.0, [242, 247, 252]],
                [0.52, [231, 239, 248]],
                [1.0, [237, 243, 250]],
              ]
            : [
                [0.0, [7, 12, 24]],
                [0.55, [5, 8, 17]],
                [1.0, [9, 14, 29]],
              ];

        const orbs =
          mode === 'light'
            ? [
                { x: 0.12, y: 0.11, r: 0.58, rgb: [56, 189, 248], peak: 0.28 },
                { x: 0.88, y: 0.24, r: 0.54, rgb: [99, 102, 241], peak: 0.19 },
                { x: 0.44, y: 0.90, r: 0.56, rgb: [45, 212, 191], peak: 0.21 },
                { x: 0.72, y: 0.72, r: 0.44, rgb: [14, 165, 233], peak: 0.11 },
              ]
            : [
                { x: 0.14, y: 0.12, r: 0.58, rgb: [14, 165, 233], peak: 0.23 },
                { x: 0.86, y: 0.24, r: 0.56, rgb: [99, 102, 241], peak: 0.21 },
                { x: 0.48, y: 0.90, r: 0.56, rgb: [20, 184, 166], peak: 0.17 },
                { x: 0.74, y: 0.68, r: 0.42, rgb: [56, 189, 248], peak: 0.09 },
              ];

        const invSize = 1 / size;
        const gx = 0.258819;
        const gy = 0.965926;

        let idx = 0;
        for (let y = 0; y < size; y++) {
          const ny = y * invSize;
          const bayerRow = BAYER_8X8[y & 7];
          for (let x = 0; x < size; x++) {
            const nx = x * invSize;
            const proj = Math.max(0, Math.min(1, (nx * gx + ny * gy) / (gx + gy)));
            let [r, g, b] = sampleStopsRGB(baseStops, proj);

            for (let k = 0; k < orbs.length; k++) {
              const orb = orbs[k];
              const dx = nx - orb.x;
              const dy = ny - orb.y;
              const distNorm = Math.hypot(dx, dy) / orb.r;
              if (distNorm < 1.0) {
                const falloff = Math.pow(1 - distNorm * distNorm, 2.2);
                const a = orb.peak * falloff;
                r = r + (orb.rgb[0] - r) * a;
                g = g + (orb.rgb[1] - g) * a;
                b = b + (orb.rgb[2] - b) * a;
              }
            }

            const dither = (bayerRow[x & 7] + 0.5) / 64.0 - 0.5;
            data[idx++] = quantizeDither(r, dither);
            data[idx++] = quantizeDither(g, dither);
            data[idx++] = quantizeDither(b, dither);
            data[idx++] = 255;
          }
        }

        ctx.putImageData(img, 0, 0);
        return c.toDataURL('image/webp', 1.0);
      }

      /**
       * 2. @3x HiDPI Float64-evaluated, Bayer-dithered, lossless WebP 9-patch glass panel
       * - `angle = 'top-down'`: classic top-to-bottom lighting
       * - `angle = '135deg'`: 135-degree diagonal top-left -> bottom-right directional lighting
       *   using exact SDF outward normals so top+left edges and top-left corners catch specular
       *   highlights while bottom+right edges and bottom-right corners carry cool refraction/depth,
       *   remaining 100% seamless under CSS 9-patch border-image stretching.
       * - `depthScale = 1.0` -> full 3D highlight/shadow depth
       * - `depthScale = 0.5` -> flatter look (half highlight/shadow spread & depth)
       * @param {{
       *   w: number;
       *   h: number;
       *   rTop: number;
       *   rBot: number;
       *   mode: 'light' | 'dark';
       *   fillAlpha: number;
       *   recessed?: boolean;
       *   depthScale?: number;
       *   angle?: 'top-down' | '135deg';
       * }} opts
       */
      function renderGlass9Patch(opts) {
        const {
          w,
          h,
          rTop,
          rBot,
          mode,
          fillAlpha,
          recessed = false,
          depthScale = 1.0,
          angle = 'top-down',
        } = opts;
        const { c, ctx } = makeCanvas(w, h);
        const img = ctx.createImageData(w, h);
        const data = img.data;

        const glazeLift = 0.14 * depthScale;
        const darkGlazeLift = 0.08 * depthScale;

        /** @type {Array<[number, [number, number, number, number]]>} */
        const baseStops =
          mode === 'light'
            ? recessed
              ? [
                  [0.0, [231, 239, 250, fillAlpha]],
                  [0.55, [241, 246, 253, fillAlpha * (1 - 0.04 * depthScale)]],
                  [1.0, [248, 251, 255, fillAlpha * (1 - 0.02 * depthScale)]],
                ]
              : [
                  [0.0, [255, 255, 255, Math.min(0.96, fillAlpha + glazeLift)]],
                  [0.42, [250, 253, 255, fillAlpha]],
                  [0.76, [244, 250, 255, fillAlpha * (1 - 0.04 * depthScale)]],
                  [1.0, [226, 243, 254, Math.min(0.94, fillAlpha + 0.04 * depthScale)]],
                ]
            : recessed
              ? [
                  [0.0, [6, 10, 20, fillAlpha]],
                  [0.6, [10, 16, 30, fillAlpha * (1 - 0.05 * depthScale)]],
                  [1.0, [15, 23, 42, fillAlpha * (1 - 0.08 * depthScale)]],
                ]
              : [
                  [0.0, [30, 44, 70, Math.min(0.96, fillAlpha + darkGlazeLift)]],
                  [0.36, [17, 26, 44, fillAlpha]],
                  [0.72, [13, 20, 36, fillAlpha * (1 - 0.02 * depthScale)]],
                  [1.0, [16, 32, 54, Math.min(0.95, fillAlpha + 0.04 * depthScale)]],
                ];

        const inset = 1.5;
        const boxW = w - inset * 2;
        const boxH = h - inset * 2;

        // Highlight & depression spread scales directly with depthScale (1.0 vs 0.5)
        const sheenH = Math.min(h * 0.42, 72) * depthScale;
        const refH = Math.min(h * 0.28, 52) * depthScale;
        const depH = 34 * depthScale;
        const innerBevelCenter = 2.6 + 1.9 * depthScale;
        const innerBevelHalfWidth = 2.2 * depthScale;

        // 135-degree diagonal projections (top-left = 0, bottom-right = maxDiag)
        const INV_SQRT2 = 0.7071067811865475;
        const maxDiag = (w + h) * INV_SQRT2;
        const sheenDiagLen = Math.min(maxDiag * 0.46, 120) * depthScale;
        const refDiagLen = Math.min(maxDiag * 0.34, 88) * depthScale;
        const depDiagLen = 52 * depthScale;

        let idx = 0;
        for (let y = 0; y < h; y++) {
          const py = y + 0.5;
          const ny = py / h;
          const bayerRow = BAYER_8X8[y & 7];
          for (let x = 0; x < w; x++) {
            const px = x + 0.5;
            const nx = px / w;

            const dist = sdRoundedRect(px, py, inset, inset, boxW, boxH, rTop, rBot);
            const coverage = Math.max(0, Math.min(1, 0.5 - dist / 1.25));
            if (coverage <= 0) {
              data[idx++] = 0;
              data[idx++] = 0;
              data[idx++] = 0;
              data[idx++] = 0;
              continue;
            }

            if (angle === '135deg') {
              // Exact 135-degree diagonal projection (0 = top-left, 1 = bottom-right)
              const diagDist = (px + py) * INV_SQRT2;
              const diagT = Math.max(0, Math.min(1, diagDist / maxDiag));
              let [r, g, b, a] = sampleStopsRGBA(baseStops, diagT);

              // Outward unit normal of the rounded rectangle for seamless 135° directional edge lighting
              const gx =
                sdRoundedRect(px + 0.5, py, inset, inset, boxW, boxH, rTop, rBot) -
                sdRoundedRect(px - 0.5, py, inset, inset, boxW, boxH, rTop, rBot);
              const gy =
                sdRoundedRect(px, py + 0.5, inset, inset, boxW, boxH, rTop, rBot) -
                sdRoundedRect(px, py - 0.5, inset, inset, boxW, boxH, rTop, rBot);
              const gLen = Math.hypot(gx, gy) || 1;
              const nux = gx / gLen;
              const nuy = gy / gLen;
              // Light source from top-left (-0.707, -0.707):
              // +1.0 at top-left corner, +0.707 along top & left edges, -0.707 along bottom & right, -1.0 at bottom-right
              const lightDot = -(nux * INV_SQRT2 + nuy * INV_SQRT2);

              if (!recessed) {
                // Top-left 135° diagonal optical sheen wash
                if (diagDist < sheenDiagLen && sheenDiagLen > 0) {
                  const st = diagDist / sheenDiagLen;
                  const sAlpha =
                    (mode === 'light' ? 0.54 : 0.15) * depthScale * Math.pow(1 - st, 1.75);
                  [r, g, b, a] = overRGBA(r, g, b, a, 255, 255, 255, sAlpha);
                }
                // Subtle diagonal edge sheen along left and top interior edges so stretched 9-patch sides stay rich
                const edgeProximity = Math.max(0, 1 - Math.abs(dist) / (28 * depthScale + 1));
                if (lightDot > 0.25 && edgeProximity > 0) {
                  const edgeWash =
                    (mode === 'light' ? 0.22 : 0.07) *
                    depthScale *
                    ((lightDot - 0.25) / 0.75) *
                    edgeProximity *
                    edgeProximity;
                  [r, g, b, a] = overRGBA(r, g, b, a, 255, 255, 255, edgeWash);
                }
                // Bottom-right 135° diagonal refractive cyan/ice edge glow
                if (diagDist > maxDiag - refDiagLen && refDiagLen > 0) {
                  const rt = (diagDist - (maxDiag - refDiagLen)) / refDiagLen;
                  const rAlpha = 0.12 * depthScale * rt * rt;
                  [r, g, b, a] = overRGBA(r, g, b, a, 56, 189, 248, rAlpha);
                }
                // Subtle opposite-side (bottom & right) dark grounding tint for 135° 3D thickness
                if (lightDot < -0.25 && edgeProximity > 0) {
                  const shadowWash =
                    (mode === 'light' ? 0.06 : 0.16) *
                    depthScale *
                    ((-lightDot - 0.25) / 0.75) *
                    edgeProximity *
                    edgeProximity;
                  [r, g, b, a] = overRGBA(
                    r,
                    g,
                    b,
                    a,
                    mode === 'light' ? 15 : 2,
                    mode === 'light' ? 23 : 6,
                    mode === 'light' ? 42 : 16,
                    shadowWash
                  );
                }
              } else {
                // Recessed 135° depression shadow entering from top-left
                if (diagDist < depDiagLen && depDiagLen > 0) {
                  const dt = 1 - diagDist / depDiagLen;
                  const dAlpha = (mode === 'light' ? 0.10 : 0.42) * depthScale * dt * dt;
                  [r, g, b, a] = overRGBA(
                    r,
                    g,
                    b,
                    a,
                    mode === 'light' ? 15 : 0,
                    mode === 'light' ? 23 : 0,
                    mode === 'light' ? 42 : 0,
                    dAlpha
                  );
                }
              }

              // Inner 3D specular bevel lip driven seamlessly by 135° surface normal
              const innerBand = Math.max(
                0,
                1 - Math.abs(dist + innerBevelCenter) / innerBevelHalfWidth
              );
              if (innerBand > 0) {
                let ir = 255;
                let ig = 255;
                let ib = 255;
                let ia = 0;
                if (recessed) {
                  if (lightDot > 0.1) {
                    // Top-left inner lip casts recessed shadow
                    ir = mode === 'light' ? 15 : 0;
                    ig = mode === 'light' ? 23 : 0;
                    ib = mode === 'light' ? 42 : 0;
                    ia = (mode === 'light' ? 0.11 : 0.38) * depthScale * lightDot;
                  } else if (lightDot < -0.1) {
                    // Bottom-right inner lip catches diagonal light
                    ia = (mode === 'light' ? 0.74 : 0.16) * depthScale * -lightDot;
                  }
                } else {
                  if (lightDot > 0.05) {
                    // Top-left & top/left edges catch crisp white liquid specular highlight
                    ia =
                      (mode === 'light' ? 0.96 : 0.36) *
                      depthScale *
                      Math.pow(lightDot, 1.15);
                  } else if (lightDot < -0.05) {
                    // Bottom-right & bottom/right edges catch cool refractive cyan rim
                    ir = mode === 'light' ? 14 : 56;
                    ig = mode === 'light' ? 116 : 189;
                    ib = mode === 'light' ? 144 : 248;
                    ia = (mode === 'light' ? 0.14 : 0.18) * depthScale * -lightDot;
                  }
                }
                if (ia > 0.002) {
                  [r, g, b, a] = overRGBA(r, g, b, a, ir, ig, ib, ia * innerBand);
                }
              }

              // Crisp @3x outer hairline rim shaded along 135° diagonal normal
              const outerBand = Math.max(0, 1 - Math.abs(dist + 1.5) / 1.8);
              if (outerBand > 0) {
                const rimT = Math.max(0, Math.min(1, (1 - lightDot) * 0.5)); // 0 at top-left, 1 at bottom-right
                let or = 255;
                let og = 255;
                let ob = 255;
                let oa = 0;
                if (mode === 'light') {
                  if (recessed) {
                    or = 15;
                    og = 23;
                    ob = 42;
                    oa = 0.13 * (0.75 + 0.25 * depthScale) * (1 - rimT * 0.55);
                  } else {
                    or = 255 - rimT * 78;
                    og = 255 - rimT * 68;
                    ob = 255 - rimT * 46;
                    oa = (0.90 - rimT * 0.44) * (0.65 + 0.35 * depthScale);
                  }
                } else {
                  if (recessed) {
                    oa = (0.07 + rimT * 0.10) * (0.75 + 0.25 * depthScale);
                  } else {
                    or = 255 - rimT * 199 * depthScale;
                    og = 255 - rimT * 66 * depthScale;
                    ob = 255 - rimT * 7 * depthScale;
                    oa = (0.26 - rimT * 0.08) * (0.65 + 0.35 * depthScale);
                  }
                }
                [r, g, b, a] = overRGBA(r, g, b, a, or, og, ob, oa * outerBand);
              }

              const finalA = a * coverage * 255;
              const dither = (bayerRow[x & 7] + 0.5) / 64.0 - 0.5;
              data[idx++] = quantizeDither(r, dither);
              data[idx++] = quantizeDither(g, dither);
              data[idx++] = quantizeDither(b, dither);
              data[idx++] = quantizeDither(finalA, dither * 0.5);
              continue;
            }

            // Classic top-down lighting path (unchanged for Glassmorphism 3D & Glassmorphism)
            const diagT = Math.max(0, Math.min(1, nx * 0.45 + ny * 0.55));
            let [r, g, b, a] = sampleStopsRGBA(baseStops, diagT);

            if (!recessed) {
              if (py < sheenH && sheenH > 0) {
                const st = py / sheenH;
                const sAlpha =
                  (mode === 'light' ? 0.54 : 0.14) * depthScale * Math.pow(1 - st, 1.8);
                [r, g, b, a] = overRGBA(r, g, b, a, 255, 255, 255, sAlpha);
              }
              if (py > h - refH && refH > 0) {
                const rt = (py - (h - refH)) / refH;
                const rAlpha = 0.10 * depthScale * rt * rt;
                [r, g, b, a] = overRGBA(r, g, b, a, 56, 189, 248, rAlpha);
              }
            } else {
              if (py < depH && depH > 0) {
                const dt = 1 - py / depH;
                const dAlpha = (mode === 'light' ? 0.09 : 0.40) * depthScale * dt * dt;
                [r, g, b, a] = overRGBA(
                  r,
                  g,
                  b,
                  a,
                  mode === 'light' ? 15 : 0,
                  mode === 'light' ? 23 : 0,
                  mode === 'light' ? 42 : 0,
                  dAlpha
                );
              }
            }

            const innerBand = Math.max(0, 1 - Math.abs(dist + innerBevelCenter) / innerBevelHalfWidth);
            if (innerBand > 0) {
              let ir = 255;
              let ig = 255;
              let ib = 255;
              let ia = 0;
              const topCut = 0.40 * (0.5 + 0.5 * depthScale);
              const botStart = 1.0 - 0.28 * (0.5 + 0.5 * depthScale);
              if (recessed) {
                if (ny < 0.45) {
                  ir = mode === 'light' ? 15 : 0;
                  ig = mode === 'light' ? 23 : 0;
                  ib = mode === 'light' ? 42 : 0;
                  ia = (mode === 'light' ? 0.10 : 0.36) * depthScale * (1 - ny / 0.45);
                } else if (ny > 0.65) {
                  ia = (mode === 'light' ? 0.72 : 0.14) * depthScale * ((ny - 0.65) / 0.35);
                }
              } else {
                if (ny < topCut) {
                  ia = (mode === 'light' ? 0.94 : 0.34) * depthScale * Math.pow(1 - ny / topCut, 1.3);
                } else if (ny > botStart) {
                  ir = mode === 'light' ? 14 : 56;
                  ig = mode === 'light' ? 116 : 189;
                  ib = mode === 'light' ? 144 : 248;
                  ia = (mode === 'light' ? 0.12 : 0.16) * depthScale * ((ny - botStart) / (1 - botStart));
                }
              }
              if (ia > 0.002) {
                [r, g, b, a] = overRGBA(r, g, b, a, ir, ig, ib, ia * innerBand);
              }
            }

            const outerBand = Math.max(0, 1 - Math.abs(dist + 1.5) / 1.8);
            if (outerBand > 0) {
              let or = 255;
              let og = 255;
              let ob = 255;
              let oa = 0;
              if (mode === 'light') {
                if (recessed) {
                  or = 15;
                  og = 23;
                  ob = 42;
                  oa = 0.12 * (0.75 + 0.25 * depthScale) * (1 - ny * 0.5);
                } else {
                  const rimT = Math.min(1, ny);
                  or = 255 - rimT * 75;
                  og = 255 - rimT * 65;
                  ob = 255 - rimT * 45;
                  oa = (0.88 - rimT * 0.42) * (0.65 + 0.35 * depthScale);
                }
              } else {
                if (recessed) {
                  oa = (0.08 + ny * 0.08) * (0.75 + 0.25 * depthScale);
                } else {
                  or = 255 - ny * 199 * depthScale;
                  og = 255 - ny * 66 * depthScale;
                  ob = 255 - ny * 7 * depthScale;
                  oa = (0.24 - ny * 0.06) * (0.65 + 0.35 * depthScale);
                }
              }
              [r, g, b, a] = overRGBA(r, g, b, a, or, og, ob, oa * outerBand);
            }

            const finalA = a * coverage * 255;
            const dither = (bayerRow[x & 7] + 0.5) / 64.0 - 0.5;
            data[idx++] = quantizeDither(r, dither);
            data[idx++] = quantizeDither(g, dither);
            data[idx++] = quantizeDither(b, dither);
            data[idx++] = quantizeDither(finalA, dither * 0.5);
          }
        }

        ctx.putImageData(img, 0, 0);
        return c.toDataURL('image/webp', 1.0);
      }

      /**
       * 3. @3x HiDPI Float64-evaluated, Bayer-dithered, lossless WebP chrome bar
       * @param {'top' | 'bottom'} edge
       * @param {'light' | 'dark'} mode
       * @param {number} [depthScale]
       * @param {'top-down' | '135deg'} [angle]
       */
      function renderChromeBar(edge, mode, depthScale = 1.0, angle = 'top-down') {
        const w = 192;
        const h = edge === 'top' ? 144 : 168;
        const { c, ctx } = makeCanvas(w, h);
        const img = ctx.createImageData(w, h);
        const data = img.data;

        /** @type {Array<[number, [number, number, number, number]]>} */
        const stops =
          mode === 'light'
            ? edge === 'top'
              ? [
                  [0.0, [250, 253, 255, 0.92]],
                  [0.65, [242, 248, 254, 0.88]],
                  [1.0, [236, 245, 253, 0.86]],
                ]
              : [
                  [0.0, [252, 254, 255, 0.93]],
                  [0.38, [244, 249, 254, 0.90]],
                  [1.0, [235, 244, 253, 0.91]],
                ]
            : edge === 'top'
              ? [
                  [0.0, [15, 23, 40, 0.92]],
                  [0.65, [10, 17, 31, 0.89]],
                  [1.0, [9, 15, 28, 0.88]],
                ]
              : [
                  [0.0, [20, 30, 50, 0.94]],
                  [0.35, [12, 19, 34, 0.91]],
                  [1.0, [8, 13, 25, 0.93]],
                ];

        let idx = 0;
        for (let y = 0; y < h; y++) {
          const ny = y / (h - 1);
          const bayerRow = BAYER_8X8[y & 7];

          for (let x = 0; x < w; x++) {
            const nx = x / (w - 1);
            const t = angle === '135deg' ? Math.max(0, Math.min(1, nx * 0.45 + ny * 0.55)) : ny;
            let [r, g, b, a] = sampleStopsRGBA(stops, t);

            if (angle === '135deg') {
              // 135° top-left specular gleam fading gently toward bottom-right
              const diagGlow = Math.pow(Math.max(0, 1 - (nx * 0.55 + ny * 0.45)), 1.6);
              [r, g, b, a] = overRGBA(
                r,
                g,
                b,
                a,
                255,
                255,
                255,
                (mode === 'light' ? 0.14 : 0.08) * depthScale * diagGlow
              );
              const diagCool = Math.pow(Math.max(0, nx * 0.55 + ny * 0.45 - 0.35) / 0.65, 1.5);
              [r, g, b, a] = overRGBA(r, g, b, a, 56, 189, 248, 0.06 * depthScale * diagCool);
            } else {
              const midGlow = Math.sin(nx * Math.PI);
              [r, g, b, a] = overRGBA(r, g, b, a, 255, 255, 255, 0.04 * depthScale * midGlow);
            }

            const rimPx = depthScale < 0.75 ? 2 : 3;
            const edgeBias = angle === '135deg' ? 1.15 - nx * 0.45 : 1.0;
            if (edge === 'top') {
              if (y < rimPx) {
                [r, g, b, a] = overRGBA(
                  r,
                  g,
                  b,
                  a,
                  255,
                  255,
                  255,
                  Math.min(1, (mode === 'light' ? 0.85 : 0.14) * depthScale * edgeBias)
                );
              } else if (y >= h - 3) {
                [r, g, b, a] = overRGBA(
                  r,
                  g,
                  b,
                  a,
                  mode === 'light' ? 15 : 255,
                  mode === 'light' ? 23 : 255,
                  mode === 'light' ? 42 : 255,
                  mode === 'light' ? 0.11 : 0.14
                );
              }
            } else {
              if (y < rimPx) {
                [r, g, b, a] = overRGBA(
                  r,
                  g,
                  b,
                  a,
                  255,
                  255,
                  255,
                  Math.min(1, (mode === 'light' ? 0.96 : 0.28) * depthScale * edgeBias)
                );
              } else if (y < rimPx + 3) {
                [r, g, b, a] = overRGBA(
                  r,
                  g,
                  b,
                  a,
                  mode === 'light' ? 203 : 56,
                  mode === 'light' ? 213 : 189,
                  mode === 'light' ? 225 : 248,
                  (mode === 'light' ? 0.42 : 0.12) * depthScale
                );
              }
            }

            const dither = (bayerRow[x & 7] + 0.5) / 64.0 - 0.5;
            data[idx++] = quantizeDither(r, dither);
            data[idx++] = quantizeDither(g, dither);
            data[idx++] = quantizeDither(b, dither);
            data[idx++] = quantizeDither(a * 255, dither * 0.5);
          }
        }

        ctx.putImageData(img, 0, 0);
        return c.toDataURL('image/webp', 1.0);
      }

      /**
       * Generate a full 12-file 9-patch suite for a given folder, depthScale, and angle.
       * @param {string} folder
       * @param {number} depthScale
       * @param {'top-down' | '135deg'} angle
       * @returns {Record<string, string>}
       */
      function buildSuite(folder, depthScale, angle) {
        return {
          [`${folder}/card-light.webp`]: renderGlass9Patch({
            w: 192,
            h: 192,
            rTop: 60,
            rBot: 60,
            mode: 'light',
            fillAlpha: 0.72,
            depthScale,
            angle,
          }),
          [`${folder}/card-dark.webp`]: renderGlass9Patch({
            w: 192,
            h: 192,
            rTop: 60,
            rBot: 60,
            mode: 'dark',
            fillAlpha: 0.72,
            depthScale,
            angle,
          }),
          [`${folder}/chrome-top-light.webp`]: renderChromeBar('top', 'light', depthScale, angle),
          [`${folder}/chrome-top-dark.webp`]: renderChromeBar('top', 'dark', depthScale, angle),
          [`${folder}/chrome-bottom-light.webp`]: renderChromeBar('bottom', 'light', depthScale, angle),
          [`${folder}/chrome-bottom-dark.webp`]: renderChromeBar('bottom', 'dark', depthScale, angle),
          [`${folder}/sheet-light.webp`]: renderGlass9Patch({
            w: 240,
            h: 240,
            rTop: 84,
            rBot: 0,
            mode: 'light',
            fillAlpha: 0.90,
            depthScale,
            angle,
          }),
          [`${folder}/sheet-dark.webp`]: renderGlass9Patch({
            w: 240,
            h: 240,
            rTop: 84,
            rBot: 0,
            mode: 'dark',
            fillAlpha: 0.90,
            depthScale,
            angle,
          }),
          [`${folder}/control-light.webp`]: renderGlass9Patch({
            w: 144,
            h: 144,
            rTop: 48,
            rBot: 48,
            mode: 'light',
            fillAlpha: 0.80,
            depthScale,
            angle,
          }),
          [`${folder}/control-dark.webp`]: renderGlass9Patch({
            w: 144,
            h: 144,
            rTop: 48,
            rBot: 48,
            mode: 'dark',
            fillAlpha: 0.82,
            depthScale,
            angle,
          }),
          [`${folder}/well-light.webp`]: renderGlass9Patch({
            w: 144,
            h: 144,
            rTop: 48,
            rBot: 48,
            mode: 'light',
            fillAlpha: 0.72,
            recessed: true,
            depthScale,
            angle,
          }),
          [`${folder}/well-dark.webp`]: renderGlass9Patch({
            w: 144,
            h: 144,
            rTop: 48,
            rBot: 48,
            mode: 'dark',
            fillAlpha: 0.72,
            recessed: true,
            depthScale,
            angle,
          }),
        };
      }

      return {
        'glass/canvas-light.webp': renderAtmosphericCanvas('light'),
        'glass/canvas-dark.webp': renderAtmosphericCanvas('dark'),
        ...buildSuite('glass', 1.0, 'top-down'),
        ...buildSuite('glass-flat', 0.5, 'top-down'),
        ...buildSuite('glass-135-3d', 1.0, '135deg'),
        ...buildSuite('glass-135', 0.5, '135deg'),
      };
    });

    let totalBytes = 0;
    for (const [relPath, dataUrl] of Object.entries(encodedAssets)) {
      if (!dataUrl.startsWith('data:image/webp;base64,')) {
        throw new Error(`Expected WebP data URL for ${relPath}, got prefix: ${dataUrl.slice(0, 32)}`);
      }
      const buf = Buffer.from(dataUrl.slice('data:image/webp;base64,'.length), 'base64');
      const chunkTag = buf.subarray(12, 16).toString('ascii');
      await fs.writeFile(path.join(PUBLIC_ASSETS_DIR, relPath), buf);
      totalBytes += buf.length;
      console.log(
        `  generated ${relPath.padEnd(40)} [${chunkTag}] ${(buf.length / 1024).toFixed(2)} KB`
      );
    }
    console.log(
      `Total WebP footprint: ${(totalBytes / 1024).toFixed(2)} KB across ${Object.keys(encodedAssets).length} files.`
    );
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
