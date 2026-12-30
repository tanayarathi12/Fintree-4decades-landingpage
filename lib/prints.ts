import { careers, type CareerId } from './content';
import { MARK_PATHS as MARK } from '@/lib/mark';
import { LEAN } from './world/shape';

/**
 * The four playing cards, printed on canvas. The 3D scenes wrap these around real cards and the
 * page shows the same prints flat, so a card is one card wherever it turns up. No three.js in here.
 */
export const CARD = { w: 5.2, h: 7.3, d: 0.13, r: 0.5 };
export const PX = 960, PY = Math.round((PX * CARD.h) / CARD.w);
const INK = '#0e0e0e', PAPER = '#fbfff8', YELLOW = '#ffda00', WHITE = '#f9fff6';

type Ctx = CanvasRenderingContext2D;
const canvas = () => { const c = document.createElement('canvas'); c.width = PX; c.height = PY; return [c, c.getContext('2d')!] as const; };
const round = (g: Ctx, x: number, y: number, w: number, h: number, r: number) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
/** draw with everything leaning like the slabs in the logo, from (x, y) up */
const lean = (g: Ctx, x: number, y: number, draw: () => void) => { g.save(); g.transform(1, 0, -LEAN, 1, x, y); draw(); g.restore(); };
/** a rounded slab standing on (x, y) */
const slab = (g: Ctx, x: number, y: number, w: number, h: number, fill: string, line = 0) => lean(g, x, y, () => {
  g.beginPath(); g.roundRect(0, -h, w, h, Math.min(w, h) * 0.2);
  g.fillStyle = fill; g.fill();
  if (line) { g.lineWidth = line; g.strokeStyle = INK; g.stroke(); }
});
const type = (g: Ctx, size: number, weight: number, stretch: 'normal' | 'semi-expanded' = 'normal') => {
  g.font = `${stretch === 'normal' ? '' : `${stretch} `}${weight} ${size}px Archivo, 'Helvetica Neue', Arial, sans-serif`;
  (g as Ctx & { fontStretch?: string }).fontStretch = stretch;
  (g as Ctx & { letterSpacing?: string }).letterSpacing = `${-size * 0.022}px`;
};
function wrap(g: Ctx, text: string, x: number, y: number, width: number, lead: number) {
  let line = '';
  for (const word of text.split(' ')) {
    const next = line ? `${line} ${word}` : word;
    if (g.measureText(next).width > width && line) { g.fillText(line, x, y); y += lead; line = word; } else line = next;
  }
  g.fillText(line, x, y);
  return y;
}

/** the job as a picture, in the same slabs as everything else */
const pictures: Record<CareerId, (g: Ctx, x: number, y: number, w: number, h: number) => void> = {
  research(g, x, y, w, h) {
    const bars = [0.34, 0.5, 0.42, 0.6, 0.52, 0.76, 0.98], n = bars.length, bw = (w * 0.76) / n, gap = (w * 0.1) / (n - 1);
    bars.forEach((b, i) => slab(g, x + i * (bw + gap), y + h, bw, h * b, i > 4 ? YELLOW : INK, i > 4 ? 7 : 0));
  },
  banking(g, x, y, w, h) {
    const H = h * 0.86, top = y + (h - H) / 2, sk = (px: number, py: number): [number, number] => [px + (top + H - py) * LEAN * 0.9, py];
    const poly = (pts: [number, number][], fill: string) => { g.beginPath(); pts.forEach((p, i) => { const q = sk(...p); if (i) g.lineTo(...q); else g.moveTo(...q); }); g.closePath(); g.fillStyle = fill; g.fill(); g.lineWidth = 7; g.lineJoin = 'round'; g.strokeStyle = INK; g.stroke(); };
    const a = x, m = x + w * 0.3, t = x + w * 0.54, e = x + w * 0.78, y1 = top + H * 0.32, y2 = top + H * 0.68, b = top + H;
    poly([[a, top], [m, top], [m, y1], [t, y1], [t, y2], [m, y2], [m, b], [a, b]], INK);
    const o = w * 0.055;
    poly([[m + o, top], [e + o, top], [e + o, b], [m + o, b], [m + o, y2 + o * 0.7], [t + o, y2 + o * 0.7], [t + o, y1 - o * 0.7], [m + o, y1 - o * 0.7]], WHITE);
  },
  /* what the client has saved, and an umbrella over it */
  wealth(g, x, y, w, h) {
    const rim = y + h * 0.55, rx = w * 0.455, ry = h * 0.56, dip = h * 0.13, bar = h * 0.15, long = w * 0.135, hook = w * 0.048;
    for (const [a, k] of [[0, 0], [1, 0], [0.5, 1]]) lean(g, x + w * 0.545 + a * (long + 12) + k * (bar + 9) * LEAN, y + h - k * (bar + 9), () => {
      g.beginPath(); g.roundRect(0, -bar, long, bar, bar * 0.24);
      g.fillStyle = YELLOW; g.fill(); g.lineWidth = 7; g.strokeStyle = INK; g.stroke();
    });
    /* it leans with everything else, its rim level */
    lean(g, x + rx, rim, () => {
      const foot = h * 0.45 - hook - w * 0.019;
      g.lineCap = g.lineJoin = 'round'; g.strokeStyle = INK;
      g.lineWidth = w * 0.038; g.beginPath(); g.moveTo(0, -dip / 2); g.lineTo(0, foot); g.arc(-hook, foot, hook, 0, Math.PI); g.stroke();
      g.lineWidth = w * 0.028; g.beginPath(); g.moveTo(0, -ry - h * 0.02); g.lineTo(0, -ry + 10); g.stroke();
      g.lineWidth = 7;
      [INK, WHITE, YELLOW, INK].forEach((fill, i) => {
        const a = ((i - 2) / 2) * rx, b = ((i - 1) / 2) * rx;
        g.beginPath(); g.moveTo(0, -ry);
        g.bezierCurveTo(b * 0.56, -ry, b, -ry * 0.55, b, 0); g.quadraticCurveTo((a + b) / 2, -dip, a, 0); g.bezierCurveTo(a, -ry * 0.55, a * 0.56, -ry, 0, -ry);
        g.fillStyle = fill; g.fill(); g.stroke();
      });
    });
  },
  /* a row of startups, and the one that takes off */
  venture(g, x, y, w, h) {
    const wide = w * 0.118, step = w * 0.154, high = h * 0.29;
    for (let i = 0; i < 4; i++) slab(g, x + i * step, y + h, wide, high, INK);
    /* turned, not sheared like the slabs, or its fins and window would come out crooked */
    g.save(); g.translate(x + 4 * step + wide * 0.62 + high * 0.5 * LEAN, y + h - high / 2); g.rotate(Math.atan(LEAN));
    const b = Math.min(w * 0.1, h * 0.228), low = -h * 0.24, top = -h * 0.99, fin = b * 0.92;
    g.fillStyle = WHITE;
    [[-0.66, 0.17], [0, 0.27], [0.66, 0.17]].forEach(([a, l]) => { g.beginPath(); g.roundRect(b * a - b * 0.24, low + h * 0.035, b * 0.48, h * l, b * 0.16); g.fill(); });
    g.fillStyle = INK;
    for (const side of [-1, 1]) {
      const p = [[side * b * 0.9, low - h * 0.32], [side * (b + fin), low - h * 0.13], [side * (b + fin), low + h * 0.05], [side * b * 0.9, low - h * 0.03]];
      g.beginPath(); g.moveTo((p[3][0] + p[0][0]) / 2, (p[3][1] + p[0][1]) / 2);
      p.forEach((q, i) => { const n = p[(i + 1) % 4]; g.arcTo(q[0], q[1], n[0], n[1], 10); });
      g.closePath(); g.fill();
    }
    g.beginPath(); g.moveTo(0, top);
    g.bezierCurveTo(b * 0.42, top + h * 0.05, b, top + h * 0.18, b, top + h * 0.38); g.arcTo(b, low, 0, low, 12); g.arcTo(-b, low, -b, low - h * 0.1, 12); g.lineTo(-b, top + h * 0.38);
    g.bezierCurveTo(-b, top + h * 0.18, -b * 0.42, top + h * 0.05, 0, top); g.closePath();
    g.fillStyle = YELLOW; g.fill(); g.lineWidth = 7; g.lineJoin = 'round'; g.strokeStyle = INK; g.stroke();
    g.beginPath(); g.arc(0, top + h * 0.37, b * 0.38, 0, 7); g.fillStyle = WHITE; g.fill(); g.stroke();
    g.restore();
  },
};

/**
 * `roomy` spreads the picture and the line below it over the whole card, for where nothing is printed at the foot.
 * `close` sets the line larger, for a card held up on a phone.
 */
export function face(index: number, set?: 'roomy' | 'close'): HTMLCanvasElement {
  const [c, g] = canvas(), k = careers[index], m = 40, pad = 104;
  g.fillStyle = PAPER; g.fillRect(0, 0, PX, PY);
  round(g, m, m, PX - 2 * m, PY - 2 * m, 62); g.fillStyle = k.colour; g.fill();
  g.lineWidth = 7; g.strokeStyle = INK; g.stroke();
  g.fillStyle = INK; g.textBaseline = 'alphabetic';
  /* the largest size at which all four names fit, so the four cards match */
  type(g, 190, 800, 'semi-expanded');
  const size = (190 * (PX - 2 * pad)) / Math.max(...careers.flatMap((c) => c.fit.map((t) => g.measureText(t).width)));
  type(g, size, 800, 'semi-expanded');
  k.fit.forEach((t, i) => g.fillText(t, pad - size * 0.04, pad + size * (0.88 + i * 0.93)));
  const [top, tall, line, size2, lead] = set === 'roomy' ? [520, 400, 1070, 65, 78] : set === 'close' ? [444, 236, 796, 80, 88] : [478, 318, 906, 65, 78];
  pictures[k.id](g, pad + 6, top, PX - 2 * pad - 30, tall);
  type(g, size2, 600);
  g.fillStyle = INK;
  wrap(g, k.what, pad, line, PX - 2 * pad, lead);
  return c;
}

/** the card at thumbnail size: name, picture, tick */
export function mini(index: number): HTMLCanvasElement {
  const c = document.createElement('canvas'), g = c.getContext('2d')!, k = careers[index], s = 0.55, m = 34, pad = 84;
  c.width = PX * s; c.height = PY * s; g.scale(s, s);
  g.fillStyle = PAPER; g.fillRect(0, 0, PX, PY);
  round(g, m, m, PX - 2 * m, PY - 2 * m, 66); g.fillStyle = k.colour; g.fill();
  g.lineWidth = 14; g.strokeStyle = INK; g.stroke();
  g.fillStyle = INK; g.textBaseline = 'alphabetic';
  /* one size for all four names here too */
  type(g, 200, 800);
  const size = (200 * (PX - 2 * pad)) / Math.max(...careers.flatMap((c) => c.fit.map((t) => g.measureText(t).width)));
  type(g, size, 800);
  k.fit.forEach((t, i) => g.fillText(t, pad - size * 0.04, pad + 10 + size * (0.88 + i * 0.95)));
  pictures[k.id](g, pad + 10, 540, PX - 2 * pad - 30, 390);
  slab(g, pad + 14, PY - 104, 250, 168, INK);
  g.lineWidth = 26; g.lineCap = g.lineJoin = 'round'; g.strokeStyle = YELLOW;
  g.beginPath(); g.moveTo(pad + 122, PY - 190); g.lineTo(pad + 156, PY - 154); g.lineTo(pad + 226, PY - 230); g.stroke();
  return c;
}

/* the foot of the card: where it sits on the print, and its two versions */
export const FOOT = { x: 90, y: PY - 232, w: 470, h: 160 };
export function foot(kind: 'try' | 'in'): HTMLCanvasElement {
  const c = document.createElement('canvas'), g = c.getContext('2d')!;
  c.width = FOOT.w; c.height = FOOT.h;
  const long = kind === 'in' ? 412 : 356;
  slab(g, 18, FOOT.h - 20, long, 122, INK);
  type(g, 62, 720);
  (g as Ctx & { letterSpacing?: string }).letterSpacing = '0px';
  g.fillStyle = WHITE; g.fillText(kind === 'in' ? 'Included' : 'Try it', kind === 'in' ? 68 : 76, 101);
  g.lineWidth = 9; g.lineCap = g.lineJoin = 'round'; g.strokeStyle = kind === 'in' ? YELLOW : WHITE;
  g.beginPath();
  if (kind === 'in') { g.moveTo(350, 82); g.lineTo(366, 98); g.lineTo(398, 62); } else { g.moveTo(276, 80); g.lineTo(332, 80); g.moveTo(309, 57); g.lineTo(332, 80); g.lineTo(309, 103); }
  g.stroke();
  return c;
}

/* the band across a back, and the pattern it interrupts: a slab every 124, so three rows make way and the rest stay whole */
const ROW = 124, BAND = { x: 80, y: PY / 2 - 124, h: 3 * ROW };
/** the cloth every back is cut from, woven once */
let cloth: HTMLCanvasElement | undefined;
function weave() {
  if (cloth) return cloth;
  const [c, g] = canvas(), m = 52;
  g.fillStyle = PAPER; g.fillRect(0, 0, PX, PY);
  round(g, m, m, PX - 2 * m, PY - 2 * m, 54); g.fillStyle = INK; g.fill(); g.clip();
  for (let y = BAND.y - 12 - 5 * ROW; y < PY + ROW; y += ROW) for (let x = -500; x < PX + 200; x += 96) slab(g, x + (PY - y) * LEAN, y, 72, 100, '#1b2320');
  return (cloth = c);
}

/** The back says which career it is and nothing more; what the work is like is on the other side. */
export function back(index: number): HTMLCanvasElement {
  /* it is only ever seen lying down, so a smaller print will do */
  const k = careers[index], c = document.createElement('canvas'), g = c.getContext('2d')!, s = 0.75, left = 124;
  c.width = Math.round(PX * s); c.height = Math.round(PY * s); g.scale(s, s);
  g.drawImage(weave(), 0, 0);
  /* it stops just short of the edge, so the black stays in one piece round it */
  round(g, BAND.x, BAND.y, PX - 2 * BAND.x, BAND.h, 24); g.fillStyle = k.colour; g.fill();
  g.fillStyle = INK; g.textBaseline = 'alphabetic';
  type(g, 200, 800);
  const size = (200 * (PX - 2 * left)) / Math.max(...careers.flatMap((q) => q.fit.map((t) => g.measureText(t).width)));
  type(g, size, 800);
  k.fit.forEach((t, i) => g.fillText(t, left - size * 0.05, BAND.y + BAND.h / 2 + size * (i * 0.96 - 0.14)));
  g.translate(left - 4, 180); g.scale(0.84, 0.84);
  [WHITE, YELLOW, '#9cb6ae', '#00cce8'].forEach((f, i) => { g.fillStyle = f; g.fill(new Path2D(MARK[i])); });
  return c;
}

/**
 * The faces for flat cards on the page. Each is drawn once, when the browser has a quiet moment,
 * and never two in one go, so a slow phone doesn't stumble over them while it scrolls.
 */
const kept = new Map<string, HTMLCanvasElement>(), waiting: (() => void)[] = [];
let busy = false;
const quiet = (job: () => void) => { if (typeof requestIdleCallback === 'function') requestIdleCallback(job, { timeout: 900 }); else setTimeout(job, 60); };
const next = () => { const job = waiting.shift(); if (!job) { busy = false; return; } job(); quiet(next); };
export function flat(id: (typeof careers)[number]['id'], done: (c: HTMLCanvasElement) => void) {
  waiting.push(() => {
    let c = kept.get(id);
    if (!c) { c = face(careers.findIndex((k) => k.id === id), 'roomy'); kept.set(id, c); }
    done(c);
  });
  if (!busy) { busy = true; quiet(next); }
}
