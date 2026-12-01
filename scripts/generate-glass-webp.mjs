#!/usr/bin/env node
/**
 * Deterministic generator for static 9-patch WebP Liquid Glass sprites
 * and pre-baked atmospheric backdrop WebP textures (Light & Dark themes).
 *
 * Uses Playwright's bundled Chromium Canvas2D + native libwebp encoder
 * so no extra native image dependencies are required.
 *
 * Output: packages/client/public/assets/glass/*.webp
 */
import fsSync from 'node:fs';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const OUT_DIR = path.resolve(__dirname, '../packages/client/public/assets/glass');

async function main() {
  await fs.mkdir(OUT_DIR, { recursive: true });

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
    const page = await browser.newPage({ viewport: { width: 800, height: 800 } });

    /** @type {Record<string, string>} */
    const encodedAssets = await page.evaluate(() => {
      /**
       * Deterministic PRNG (Mulberry32) so frosted micro-grain is 100% reproducible.
       * @param {number} seed
       */
      function mulberry32(seed) {
        let a = seed >>> 0;
        return () => {
          a |= 0;
          a = (a + 0x6d2b79f5) | 0;
          let t = Math.imul(a ^ (a >>> 15), 1 | a);
          t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
          return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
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
       * Trace a rounded rectangle with independent top/bottom radii.
       * @param {CanvasRenderingContext2D} ctx
       * @param {number} x
       * @param {number} y
       * @param {number} w
       * @param {number} h
       * @param {number} rt
       * @param {number} rb
       */
      function roundedPath(ctx, x, y, w, h, rt, rb) {
        const rTop = Math.min(rt, w / 2, h / 2);
        const rBot = Math.min(rb, w / 2, h / 2);
        ctx.beginPath();
        ctx.moveTo(x + rTop, y);
        ctx.lineTo(x + w - rTop, y);
        if (rTop > 0) ctx.arcTo(x + w, y, x + w, y + rTop, rTop);
        ctx.lineTo(x + w, y + h - rBot);
        if (rBot > 0) ctx.arcTo(x + w, y + h, x + w - rBot, y + h, rBot);
        ctx.lineTo(x + rBot, y + h);
        if (rBot > 0) ctx.arcTo(x, y + h, x, y + h - rBot, rBot);
        ctx.lineTo(x, y + rTop);
        if (rTop > 0) ctx.arcTo(x, y, x + rTop, y, rTop);
        ctx.closePath();
      }

      /**
       * Overlay subtle frosted-glass micro-grain clipped to the active path.
       * @param {CanvasRenderingContext2D} ctx
       * @param {number} w
       * @param {number} h
       * @param {number} alphaMax
       * @param {number} seed
       */
      function drawMicroGrain(ctx, w, h, alphaMax, seed) {
        const rand = mulberry32(seed);
        const grainCanvas = document.createElement('canvas');
        grainCanvas.width = w;
        grainCanvas.height = h;
        const gctx = grainCanvas.getContext('2d');
        if (!gctx) return;
        const img = gctx.createImageData(w, h);
        const data = img.data;
        for (let i = 0; i < data.length; i += 4) {
          const v = rand() > 0.5 ? 255 : 180;
          data[i] = v;
          data[i + 1] = v;
          data[i + 2] = 255;
          data[i + 3] = Math.floor(rand() * alphaMax);
        }
        gctx.putImageData(img, 0, 0);
        ctx.drawImage(grainCanvas, 0, 0);
      }

      /**
       * 1. Pre-baked static atmospheric light-field backdrop (replaces animated blur(72px) orbs)
       * @param {'light' | 'dark'} mode
       */
      function renderAtmosphericCanvas(mode) {
        const size = 640;
        const { c, ctx } = makeCanvas(size, size);

        // Base diagonal sky/obsidian gradient
        const base = ctx.createLinearGradient(0, 0, size * 0.35, size);
        if (mode === 'light') {
          base.addColorStop(0, '#f2f7fc');
          base.addColorStop(0.52, '#e7eff8');
          base.addColorStop(1, '#edf3fa');
        } else {
          base.addColorStop(0, '#070c18');
          base.addColorStop(0.55, '#050811');
          base.addColorStop(1, '#090e1d');
        }
        ctx.fillStyle = base;
        ctx.fillRect(0, 0, size, size);

        // Soft diffused Gaussian-like ambient orbs (multi-stop smooth falloff, zero live filter)
        const orbs =
          mode === 'light'
            ? [
                { x: 0.12, y: 0.11, r: 0.56, rgb: '56, 189, 248', peak: 0.30 },
                { x: 0.88, y: 0.24, r: 0.52, rgb: '99, 102, 241', peak: 0.20 },
                { x: 0.44, y: 0.90, r: 0.54, rgb: '45, 212, 191', peak: 0.22 },
                { x: 0.72, y: 0.72, r: 0.42, rgb: '14, 165, 233', peak: 0.12 },
              ]
            : [
                { x: 0.14, y: 0.12, r: 0.56, rgb: '14, 165, 233', peak: 0.24 },
                { x: 0.86, y: 0.24, r: 0.54, rgb: '99, 102, 241', peak: 0.22 },
                { x: 0.48, y: 0.90, r: 0.54, rgb: '20, 184, 166', peak: 0.18 },
                { x: 0.74, y: 0.68, r: 0.40, rgb: '56, 189, 248', peak: 0.10 },
              ];

        for (const orb of orbs) {
          const cx = orb.x * size;
          const cy = orb.y * size;
          const rad = orb.r * size;
          const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, rad);
          g.addColorStop(0.0, `rgba(${orb.rgb}, ${orb.peak})`);
          g.addColorStop(0.32, `rgba(${orb.rgb}, ${(orb.peak * 0.62).toFixed(3)})`);
          g.addColorStop(0.64, `rgba(${orb.rgb}, ${(orb.peak * 0.22).toFixed(3)})`);
          g.addColorStop(1.0, `rgba(${orb.rgb}, 0)`);
          ctx.fillStyle = g;
          ctx.fillRect(0, 0, size, size);
        }

        // Subtle optical dither to prevent gradient banding on 8-bit displays
        drawMicroGrain(ctx, size, size, mode === 'light' ? 5 : 4, mode === 'light' ? 101 : 202);
        return c.toDataURL('image/webp', 0.92);
      }

      /**
       * 2. Sculpted 3D Liquid Glass 9-patch panel (Cards, Controls, Sheets)
       * @param {{
       *   w: number;
       *   h: number;
       *   rTop: number;
       *   rBot: number;
       *   mode: 'light' | 'dark';
       *   fillAlpha: number;
       *   recessed?: boolean;
       *   seed: number;
       * }} opts
       */
      function renderGlass9Patch(opts) {
        const { w, h, rTop, rBot, mode, fillAlpha, recessed = false, seed } = opts;
        const { c, ctx } = makeCanvas(w, h);

        // Clip interior cleanly to exact 9-patch silhouette
        ctx.save();
        roundedPath(ctx, 1, 1, w - 2, h - 2, rTop, rBot);
        ctx.clip();

        // Frosted translucent optical base tint
        const baseGrad = ctx.createLinearGradient(0, 0, w * 0.65, h);
        if (mode === 'light') {
          if (recessed) {
            baseGrad.addColorStop(0, `rgba(232, 240, 250, ${fillAlpha})`);
            baseGrad.addColorStop(0.55, `rgba(241, 246, 253, ${(fillAlpha * 0.96).toFixed(3)})`);
            baseGrad.addColorStop(1, `rgba(248, 251, 255, ${(fillAlpha * 0.98).toFixed(3)})`);
          } else {
            baseGrad.addColorStop(0, `rgba(255, 255, 255, ${Math.min(0.96, fillAlpha + 0.14).toFixed(3)})`);
            baseGrad.addColorStop(0.42, `rgba(250, 253, 255, ${fillAlpha.toFixed(3)})`);
            baseGrad.addColorStop(0.76, `rgba(244, 250, 255, ${(fillAlpha * 0.96).toFixed(3)})`);
            baseGrad.addColorStop(1, `rgba(224, 242, 254, ${Math.min(0.94, fillAlpha + 0.04).toFixed(3)})`);
          }
        } else {
          if (recessed) {
            baseGrad.addColorStop(0, `rgba(6, 10, 20, ${fillAlpha})`);
            baseGrad.addColorStop(0.6, `rgba(10, 16, 30, ${(fillAlpha * 0.95).toFixed(3)})`);
            baseGrad.addColorStop(1, `rgba(15, 23, 42, ${(fillAlpha * 0.92).toFixed(3)})`);
          } else {
            baseGrad.addColorStop(0, `rgba(30, 44, 70, ${Math.min(0.96, fillAlpha + 0.08).toFixed(3)})`);
            baseGrad.addColorStop(0.36, `rgba(17, 26, 44, ${fillAlpha.toFixed(3)})`);
            baseGrad.addColorStop(0.72, `rgba(13, 20, 36, ${(fillAlpha * 0.98).toFixed(3)})`);
            baseGrad.addColorStop(1, `rgba(16, 32, 54, ${Math.min(0.95, fillAlpha + 0.04).toFixed(3)})`);
          }
        }
        ctx.fillStyle = baseGrad;
        ctx.fillRect(0, 0, w, h);

        if (!recessed) {
          // Top optical specular sheen band (simulates curved liquid glass top catchlight)
          const sheen = ctx.createLinearGradient(0, 0, 0, Math.min(h * 0.42, 48));
          if (mode === 'light') {
            sheen.addColorStop(0, 'rgba(255, 255, 255, 0.56)');
            sheen.addColorStop(0.55, 'rgba(255, 255, 255, 0.14)');
            sheen.addColorStop(1, 'rgba(255, 255, 255, 0)');
          } else {
            sheen.addColorStop(0, 'rgba(255, 255, 255, 0.15)');
            sheen.addColorStop(0.55, 'rgba(255, 255, 255, 0.03)');
            sheen.addColorStop(1, 'rgba(255, 255, 255, 0)');
          }
          ctx.fillStyle = sheen;
          ctx.fillRect(0, 0, w, h);

          // Bottom cyan/ice refractive internal glow
          const refract = ctx.createLinearGradient(0, h - Math.min(h * 0.28, 34), 0, h);
          if (mode === 'light') {
            refract.addColorStop(0, 'rgba(56, 189, 248, 0)');
            refract.addColorStop(1, 'rgba(56, 189, 248, 0.11)');
          } else {
            refract.addColorStop(0, 'rgba(56, 189, 248, 0)');
            refract.addColorStop(1, 'rgba(56, 189, 248, 0.10)');
          }
          ctx.fillStyle = refract;
          ctx.fillRect(0, 0, w, h);
        } else {
          // Recessed inner top depression shadow
          const dep = ctx.createLinearGradient(0, 0, 0, 22);
          dep.addColorStop(0, mode === 'light' ? 'rgba(15, 23, 42, 0.10)' : 'rgba(0, 0, 0, 0.42)');
          dep.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.fillStyle = dep;
          ctx.fillRect(0, 0, w, 24);
        }

        // Subtle frosted micro-grain texture
        drawMicroGrain(ctx, w, h, mode === 'light' ? 7 : 6, seed);

        // Inner top specular rim highlight (3D bevel lip)
        ctx.save();
        roundedPath(ctx, 2.5, 2.5, w - 5, h - 5, Math.max(0, rTop - 2), Math.max(0, rBot - 2));
        const innerRim = ctx.createLinearGradient(0, 0, 0, h);
        if (recessed) {
          innerRim.addColorStop(0, mode === 'light' ? 'rgba(15, 23, 42, 0.10)' : 'rgba(0, 0, 0, 0.38)');
          innerRim.addColorStop(0.5, 'rgba(255, 255, 255, 0)');
          innerRim.addColorStop(1, mode === 'light' ? 'rgba(255, 255, 255, 0.72)' : 'rgba(255, 255, 255, 0.14)');
        } else {
          innerRim.addColorStop(0, mode === 'light' ? 'rgba(255, 255, 255, 0.96)' : 'rgba(255, 255, 255, 0.34)');
          innerRim.addColorStop(0.32, mode === 'light' ? 'rgba(255, 255, 255, 0.42)' : 'rgba(255, 255, 255, 0.08)');
          innerRim.addColorStop(0.75, 'rgba(255, 255, 255, 0.02)');
          innerRim.addColorStop(1, mode === 'light' ? 'rgba(14, 116, 144, 0.12)' : 'rgba(56, 189, 248, 0.16)');
        }
        ctx.strokeStyle = innerRim;
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.restore();

        ctx.restore();

        // Crisp outer hairline glass rim
        roundedPath(ctx, 1, 1, w - 2, h - 2, rTop, rBot);
        const outerRim = ctx.createLinearGradient(0, 0, w * 0.4, h);
        if (mode === 'light') {
          outerRim.addColorStop(0, recessed ? 'rgba(15, 23, 42, 0.14)' : 'rgba(255, 255, 255, 0.92)');
          outerRim.addColorStop(0.5, recessed ? 'rgba(15, 23, 42, 0.09)' : 'rgba(203, 213, 225, 0.58)');
          outerRim.addColorStop(1, recessed ? 'rgba(255, 255, 255, 0.75)' : 'rgba(148, 163, 184, 0.36)');
        } else {
          outerRim.addColorStop(0, recessed ? 'rgba(255, 255, 255, 0.06)' : 'rgba(255, 255, 255, 0.24)');
          outerRim.addColorStop(0.55, 'rgba(255, 255, 255, 0.10)');
          outerRim.addColorStop(1, recessed ? 'rgba(255, 255, 255, 0.14)' : 'rgba(56, 189, 248, 0.20)');
        }
        ctx.strokeStyle = outerRim;
        ctx.lineWidth = 2;
        ctx.stroke();

        return c.toDataURL('image/webp', 0.92);
      }

      /**
       * 3. Full-bleed frosted chrome 9-patch bars (Top App Bar & Bottom Tab Bar)
       * Higher opacity (~86–90%) keeps scrolling text readable with zero live backdrop-filter.
       * @param {'top' | 'bottom'} edge
       * @param {'light' | 'dark'} mode
       */
      function renderChromeBar(edge, mode) {
        const w = 128;
        const h = edge === 'top' ? 96 : 112;
        const { c, ctx } = makeCanvas(w, h);

        const grad = ctx.createLinearGradient(0, 0, 0, h);
        if (mode === 'light') {
          if (edge === 'top') {
            grad.addColorStop(0, 'rgba(250, 253, 255, 0.92)');
            grad.addColorStop(0.65, 'rgba(242, 248, 254, 0.88)');
            grad.addColorStop(1, 'rgba(236, 245, 253, 0.86)');
          } else {
            grad.addColorStop(0, 'rgba(252, 254, 255, 0.93)');
            grad.addColorStop(0.38, 'rgba(244, 249, 254, 0.90)');
            grad.addColorStop(1, 'rgba(235, 244, 253, 0.91)');
          }
        } else {
          if (edge === 'top') {
            grad.addColorStop(0, 'rgba(15, 23, 40, 0.92)');
            grad.addColorStop(0.65, 'rgba(10, 17, 31, 0.89)');
            grad.addColorStop(1, 'rgba(9, 15, 28, 0.88)');
          } else {
            grad.addColorStop(0, 'rgba(20, 30, 50, 0.94)');
            grad.addColorStop(0.35, 'rgba(12, 19, 34, 0.91)');
            grad.addColorStop(1, 'rgba(8, 13, 25, 0.93)');
          }
        }
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);

        // Soft horizontal refractive accent highlight along chrome strip
        const tint = ctx.createLinearGradient(0, 0, w, 0);
        tint.addColorStop(0, 'rgba(56, 189, 248, 0.04)');
        tint.addColorStop(0.5, 'rgba(255, 255, 255, 0.06)');
        tint.addColorStop(1, 'rgba(99, 102, 241, 0.04)');
        ctx.fillStyle = tint;
        ctx.fillRect(0, 0, w, h);

        drawMicroGrain(ctx, w, h, mode === 'light' ? 5 : 4, edge === 'top' ? 303 : 404);

        if (edge === 'top') {
          // Top specular sheen + crisp bottom hairline separator
          ctx.fillStyle = mode === 'light' ? 'rgba(255, 255, 255, 0.85)' : 'rgba(255, 255, 255, 0.14)';
          ctx.fillRect(0, 0, w, 2);
          ctx.fillStyle = mode === 'light' ? 'rgba(15, 23, 42, 0.10)' : 'rgba(255, 255, 255, 0.14)';
          ctx.fillRect(0, h - 2, w, 2);
        } else {
          // Bright upper liquid-glass rim catching light above the bottom tab bar
          ctx.fillStyle = mode === 'light' ? 'rgba(255, 255, 255, 0.96)' : 'rgba(255, 255, 255, 0.28)';
          ctx.fillRect(0, 0, w, 2.5);
          ctx.fillStyle = mode === 'light' ? 'rgba(203, 213, 225, 0.45)' : 'rgba(56, 189, 248, 0.12)';
          ctx.fillRect(0, 2.5, w, 1.5);
        }

        return c.toDataURL('image/webp', 0.92);
      }

      /** @type {Record<string, string>} */
      const out = {
        'canvas-light.webp': renderAtmosphericCanvas('light'),
        'canvas-dark.webp': renderAtmosphericCanvas('dark'),

        // Cards: 128x128 @2x, 20px logical corner radius (40px physical), slice 48px (24px logical)
        'card-light.webp': renderGlass9Patch({
          w: 128,
          h: 128,
          rTop: 40,
          rBot: 40,
          mode: 'light',
          fillAlpha: 0.72,
          seed: 11,
        }),
        'card-dark.webp': renderGlass9Patch({
          w: 128,
          h: 128,
          rTop: 40,
          rBot: 40,
          mode: 'dark',
          fillAlpha: 0.72,
          seed: 12,
        }),

        // Top & Bottom sticky chrome bars
        'chrome-top-light.webp': renderChromeBar('top', 'light'),
        'chrome-top-dark.webp': renderChromeBar('top', 'dark'),
        'chrome-bottom-light.webp': renderChromeBar('bottom', 'light'),
        'chrome-bottom-dark.webp': renderChromeBar('bottom', 'dark'),

        // BottomSheet: 160x160 @2x, 28px logical top radius (56px physical), 0px bottom radius
        'sheet-light.webp': renderGlass9Patch({
          w: 160,
          h: 160,
          rTop: 56,
          rBot: 0,
          mode: 'light',
          fillAlpha: 0.90,
          seed: 21,
        }),
        'sheet-dark.webp': renderGlass9Patch({
          w: 160,
          h: 160,
          rTop: 56,
          rBot: 0,
          mode: 'dark',
          fillAlpha: 0.90,
          seed: 22,
        }),

        // Controls (Outline buttons, Floating Toasts, Active Segments): 96x96 @2x, 16px logical radius (32px physical)
        'control-light.webp': renderGlass9Patch({
          w: 96,
          h: 96,
          rTop: 32,
          rBot: 32,
          mode: 'light',
          fillAlpha: 0.80,
          seed: 31,
        }),
        'control-dark.webp': renderGlass9Patch({
          w: 96,
          h: 96,
          rTop: 32,
          rBot: 32,
          mode: 'dark',
          fillAlpha: 0.82,
          seed: 32,
        }),

        // Recessed Wells (Inputs, Textareas, Segmented Tab Tracks): 96x96 @2x, 16px logical radius
        'well-light.webp': renderGlass9Patch({
          w: 96,
          h: 96,
          rTop: 32,
          rBot: 32,
          mode: 'light',
          fillAlpha: 0.72,
          recessed: true,
          seed: 41,
        }),
        'well-dark.webp': renderGlass9Patch({
          w: 96,
          h: 96,
          rTop: 32,
          rBot: 32,
          mode: 'dark',
          fillAlpha: 0.72,
          recessed: true,
          seed: 42,
        }),
      };

      return out;
    });

    let totalBytes = 0;
    for (const [filename, dataUrl] of Object.entries(encodedAssets)) {
      if (!dataUrl.startsWith('data:image/webp;base64,')) {
        throw new Error(`Expected WebP data URL for ${filename}, got prefix: ${dataUrl.slice(0, 32)}`);
      }
      const buf = Buffer.from(dataUrl.slice('data:image/webp;base64,'.length), 'base64');
      await fs.writeFile(path.join(OUT_DIR, filename), buf);
      totalBytes += buf.length;
      console.log(`  generated ${filename.padEnd(26)} ${(buf.length / 1024).toFixed(2)} KB`);
    }
    console.log(`Total WebP footprint: ${(totalBytes / 1024).toFixed(2)} KB across ${Object.keys(encodedAssets).length} files.`);
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
