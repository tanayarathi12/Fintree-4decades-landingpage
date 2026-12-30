// npm run fit : solves every headline in scripts/headlines.json and writes lib/fits.ts
// (needs `npm i -D playwright-core` and Chrome installed)
//
// Each line gets the font-stretch at which its letters, from the first edge of ink to the last, fill the same
// measure at one font size. `inset` is the empty space its first letter carries, so the ink starts on the margin.
// In headlines.json a "|" separates pieces the page sets apart from each other, such as the letters of "fall".
import { chromium } from 'playwright-core';
import { readFileSync, writeFileSync } from 'node:fs';
const read = (f) => readFileSync(new URL(f, import.meta.url));
const sets = JSON.parse(read('./headlines.json')), bearings = JSON.parse(read('./bearings.json')), SPACING = -0.006;
const b = await chromium.launch({ channel: 'chrome', headless: true });
const p = await b.newPage();
await p.setContent(`<style>@font-face{font-family:A;src:url(data:font/woff2;base64,${read('../public/fonts/archivo-latin.woff2').toString('base64')});font-weight:100 900;font-stretch:62% 125%}
span{font:800 200px A;white-space:pre;position:absolute;left:0;top:0;letter-spacing:${SPACING}em}</style><span>x</span>`);
await p.evaluate(() => document.fonts.load('800 200px A', 'x'));
const solved = await p.evaluate(([sets, bearings, SPACING]) => {
  const s = document.querySelector('span'), known = new Map();
  /** a piece's width in ems at stretch w, with the space after its last letter */
  const wide = (t, w) => { const k = t + w; if (!known.has(k)) { s.textContent = t; s.style.fontStretch = w + '%'; known.set(k, s.getBoundingClientRect().width / 200); } return known.get(k); };
  /* a letter from another font file, such as the rupee sign, counts as having none */
  const side = (which, c, w) => { if (!bearings[which][c]) return 0; const W = bearings.widths; let i = 0; while (i < W.length - 2 && w > W[i + 1]) i++; const [a, z] = [bearings[which][c][i], bearings[which][c][i + 1]]; return a + ((z - a) * (w - W[i])) / (W[i + 1] - W[i]); };
  const plain = (l) => l.replaceAll('|', '');
  const ink = (l, w, add = 0) => l.split('|').reduce((n, t) => n + wide(t, w), 0) - SPACING + add - side('left', plain(l)[0], w) - side('right', plain(l).at(-1), w);
  const solve = (l, to, add) => { let a = 62, z = 125; for (let i = 0; i < 22; i++) { const m = (a + z) / 2; ink(l, m, add) > to ? (z = m) : (a = m); } return +((a + z) / 2).toFixed(2); };
  const out = {};
  for (const [name, { lines, also = [], parts = [], add = [] }] of Object.entries(sets)) {
    /* the biggest size at which the longest line can still squeeze in and the shortest can still reach */
    const to = Math.max(Math.max(...lines.map((l, i) => ink(l, 62, add[i]))), Math.min(...lines.map((l, i) => ink(l, 125, add[i]))));
    const w = [...lines, ...also].map((l, i) => solve(l, to, add[i]));
    out[name] = {
      size: +(100 / to).toFixed(3), fits: lines.every((l, i) => ink(l, 125, add[i]) >= to - 0.004),
      lines: [...lines, ...also].map((l, i) => [plain(l), w[i], +side('left', plain(l)[0], w[i]).toFixed(4)]),
      parts: parts.map(([n, t, i]) => [n, +wide(t, w[i]).toFixed(4)]),
    };
  }
  return out;
}, [sets, bearings, SPACING]);
await b.close();
const text = (v) => `[${v.map((x) => JSON.stringify(x)).join(', ')}]`;
writeFileSync(new URL('../lib/fits.ts', import.meta.url), `/* Made by scripts/fit.mjs from scripts/headlines.json. To change a headline, change it there and run \`npm run fit\`. */
/** the words, their font-stretch in %, and the empty space their first letter carries, in ems */
export type Line = readonly [text: string, stretch: number, inset: number];
/** \`size\` is the font size in hundredths of the headline's own width */
export interface FitSet { size: number; lines: readonly Line[] }
export const SPACING = ${SPACING};
export const fits = {
${Object.entries(solved).map(([k, v]) => `  ${k}: { size: ${v.size}, lines: [${v.lines.map(text).join(', ')}]${v.parts.length ? `, ${v.parts.map(([n, w]) => `${n}: ${w}`).join(', ')}` : ''} },`).join('\n')}
} as const satisfies Record<string, FitSet & Record<string, unknown>>;
`);
for (const [k, v] of Object.entries(solved)) console.log(k.padEnd(11), v.fits ? '   ' : 'NO ', v.size, v.lines.map((l) => `${l[1]}`).join(' '));
