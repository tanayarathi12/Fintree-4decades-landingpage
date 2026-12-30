import { Color } from 'three';
import { figure, type Figure } from './figure';
import { D, fieldX, H, LEAN, PRICES, rowZ, SHELF, STAIR, shelfSize, STEPS_INTRO, swapAt, boardSize, W, WAVE, waveAt, WEEKS, yearAt, YEARS } from './shape';

/**
 * Every arrangement of the same 2,080 slabs.
 * 40 years x 52 weeks = 2,080. Slab i is week (i % 52) of year floor(i / 52).
 */
export const N = YEARS * WEEKS;

export type FormationId =
  | 'heap' | 'shelves' | 'board' | 'field' | 'stairs'
  | 'research' | 'banking' | 'venture' | 'wealth' | 'crowd' | 'price' | 'mark';

export interface Buffers {
  pos: Float32Array;  // xyz
  quat: Float32Array; // xyzw
  scl: Float32Array;  // uniform
  col: Float32Array;  // linear rgb
  fx: Float32Array;   // sky, glow, pack
}
export interface View {
  aspect: number;
  tall: boolean;
  /** the page's right margin, in the same -1 to 1 the cameras use */
  edge: number;
  /** where the top of the heap should sit, as a fraction of the screen from the top */
  crest: number;
  /** room taken by copy, per scene: its right edge and bottom edge as fractions of the screen */
  clear: Partial<Record<FormationId | 'title', [right: number, bottom: number, floor?: number]>>;
  /** the visitor's call on each career, eased: 0 undecided, 1 the first answer, -1 the second */
  call: Record<'research' | 'banking' | 'venture' | 'wealth', number>;
  /** seconds since the current scene took over */
  since: number;
  /** seconds since the page said "now" to a scene that waits for its cue; -1 until then */
  cue: number;
  /** where the page has laid out the shelves: the first one's box and the distance to the next, in pixels */
  shelf?: { box: Rect; pitch: number; screen: [w: number, h: number] };
  /** the same for the board, and the week it is showing, eased */
  board?: { box: Rect; screen: [w: number, h: number] };
  week: number;
  /** where the page wants the lecture hall: its top and bottom as fractions of the canvas, from the top */
  hall?: [top: number, bottom: number];
  /** where the page has laid out the price: the number, the four cards and the screen, in pixels */
  figure?: { number: Rect; cards: Rect[]; screen: [w: number, h: number] };
}
export type Rect = [x: number, y: number, w: number, h: number];
export interface Cam { p: [number, number, number]; t: [number, number, number]; fov: number; shift: [number, number]; /** no drifting with the pointer */ fixed?: boolean }
export interface Look {
  /** strength of the main light, the room, and the shadow on the floor */
  key: number; room: number; floor: number;
  /** centre and half-size of the shadowed area */
  box: [number, number, number, number];
  /** how tightly slabs follow their targets */
  grip: number;
  /** strength of the yellow light coming off the three lit weeks */
  lamp: number;
  /** how far to one side the main light stands, and how high */
  side?: number;
  rise?: number;
  /** strength of the shadow on the page behind, and how far behind it is */
  wall?: [strength: number, back: number];
}
export interface Formation {
  id: FormationId;
  live?: boolean;
  write(o: Buffers, p: number, time: number, v: View): void;
  camera(p: number, v: View): Cam;
  look(p: number, v: View): Look;
}

export function makeBuffers(): Buffers {
  return {
    pos: new Float32Array(N * 3), quat: new Float32Array(N * 4),
    scl: new Float32Array(N).fill(1), col: new Float32Array(N * 3), fx: new Float32Array(N * 3),
  };
}

/* ---------- small maths ---------- */
export const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const span = (v: number, a: number, b: number) => clamp((v - a) / (b - a));
export const smooth = (t: number) => t * t * (3 - 2 * t);
export const smoother = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const TAU = Math.PI * 2;

/** repeatable noise per slab */
export function hash(i: number, k: number) {
  let h = Math.imul(i + 1, 374761393) ^ Math.imul(k + 11, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
type RGB = [number, number, number];
const rgb = (hex: string): RGB => { const c = new Color(hex); return [c.r, c.g, c.b]; };
export const C = {
  ink: rgb('#17191a'), soot: rgb('#242c29'), moss: rgb('#31403a'), white: rgb('#f9fff6'), cream: rgb('#faf5ec'),
  yellow: rgb('#ffda00'), sage: rgb('#9cb6ae'), cyan: rgb('#00cce8'), deep: rgb('#1e2f2b'),
};
/** the mark's colours on a light page, where its first slab is ink, as in the real logo */
const LIGHT_MARK: RGB[] = [C.ink, C.yellow, C.sage, C.cyan];
const setCol = (o: Buffers, i: number, c: RGB, k = 1) => {
  o.col[i * 3] = c[0] * k; o.col[i * 3 + 1] = c[1] * k; o.col[i * 3 + 2] = c[2] * k;
};
const mixCol = (o: Buffers, i: number, a: RGB, b: RGB, t: number, k = 1) => {
  o.col[i * 3] = mix(a[0], b[0], t) * k; o.col[i * 3 + 1] = mix(a[1], b[1], t) * k; o.col[i * 3 + 2] = mix(a[2], b[2], t) * k;
};
const setPos = (o: Buffers, i: number, x: number, y: number, z: number) => {
  o.pos[i * 3] = x; o.pos[i * 3 + 1] = y; o.pos[i * 3 + 2] = z;
};
const setQuat = (o: Buffers, i: number, x: number, y: number, z: number, w: number) => {
  o.quat[i * 4] = x; o.quat[i * 4 + 1] = y; o.quat[i * 4 + 2] = z; o.quat[i * 4 + 3] = w;
};
const setFx = (o: Buffers, i: number, sky: number, glow = 0, pack = 0) => { o.fx[i * 3] = sky; o.fx[i * 3 + 1] = glow; o.fx[i * 3 + 2] = pack; };
/** lying flat, face up, then turned by `yaw` */
const flat = (o: Buffers, i: number, yaw = 0) => {
  const s = Math.SQRT1_2, c = Math.cos(yaw / 2), n = Math.sin(yaw / 2);
  setQuat(o, i, -s * c, s * n, s * n, s * c);
};

/** camera path through keys: keeps moving through each one, and never overshoots */
type Key = [at: number, px: number, py: number, pz: number, tx: number, ty: number, tz: number, fov: number, sx?: number, sy?: number];
export function track(keys: Key[], p: number): Cam {
  const last = keys.length - 1;
  let k = 0;
  while (k < last - 1 && p > keys[k + 1][0]) k++;
  const a = keys[k], b = keys[k + 1], h = b[0] - a[0], t = span(p, a[0], b[0]);
  const t2 = t * t, t3 = t2 * t;
  const slope = (i: number, n: number) => ((keys[i + 1][n] ?? 0) - (keys[i][n] ?? 0)) / (keys[i + 1][0] - keys[i][0]);
  const tangent = (i: number, n: number) => {
    if (i === 0 || i === last) return 0;
    const u = slope(i - 1, n), v = slope(i, n);
    return u * v <= 0 ? 0 : (2 * u * v) / (u + v);
  };
  const v = (n: number) =>
    (2 * t3 - 3 * t2 + 1) * (a[n] ?? 0) + (t3 - 2 * t2 + t) * h * tangent(k, n)
    + (-2 * t3 + 3 * t2) * (b[n] ?? 0) + (t3 - t2) * h * tangent(k + 1, n);
  return { p: [v(1), v(2), v(3)], t: [v(4), v(5), v(6)], fov: v(7), shift: [v(8), v(9)] };
}

type Box = [x0: number, y0: number, z0: number, x1: number, y1: number, z1: number];
type Region = [left: number, bottom: number, right: number, top: number]; // -1 to 1 across the screen
/** the room left beside the copy on wide screens, or below it on tall ones */
function roomFor(v: View, id: FormationId | 'title', below = false): Region {
  const [right, bottom, floor = 0.94] = v.clear[id] ?? (v.tall ? [1, 0.52] : [0.46, 0.5]);
  if (v.tall) { const low = Math.max(-0.92, 1 - 2 * floor + 0.05); return [-0.96, low, 0.96, Math.max(low + 0.2, 1 - 2 * bottom - 0.04)]; }
  /* under the copy and out to the right margin: what stands there climbs to the right, past the end of the words */
  if (below) return [-0.2, -0.86, v.edge, Math.min(0.42, 1 - 2 * bottom + 0.18)];
  return [Math.min(0.3, 2 * right - 1 + 0.05), -0.77, v.edge, 0.9];
}
/** stand back just far enough, at this angle, for the box to fill the region */
function frame(box: Box, yaw: number, pitch: number, fov: number, v: View, room: Region): Cam {
  const cx = (box[0] + box[3]) / 2, cy = (box[1] + box[4]) / 2, cz = (box[2] + box[5]) / 2;
  const sy = Math.sin(yaw), cw = Math.cos(yaw), sp = Math.sin(pitch), cp = Math.cos(pitch);
  const half = Math.tan((fov * Math.PI) / 360), wide = room[2] - room[0], high = room[3] - room[1];
  let d = 60, x0 = 0, x1 = 0, y0 = 0, y1 = 0;
  for (let n = 0; n < 7; n++) {
    x0 = y0 = 1e9; x1 = y1 = -1e9;
    for (let c = 0; c < 8; c++) {
      const x = box[c & 1 ? 3 : 0] - cx, y = box[c & 2 ? 4 : 1] - cy, z = box[c & 4 ? 5 : 2] - cz;
      const depth = Math.max(1, d - (x * sy * cp + y * sp + z * cw * cp));
      const X = (x * cw - z * sy) / (depth * half * v.aspect), Y = (-x * sy * sp + y * cp - z * cw * sp) / (depth * half);
      if (X < x0) x0 = X; if (X > x1) x1 = X; if (Y < y0) y0 = Y; if (Y > y1) y1 = Y;
    }
    d *= Math.max((x1 - x0) / wide, (y1 - y0) / high);
  }
  return {
    p: [cx + sy * cp * d, cy + sp * d, cz + cw * cp * d], t: [cx, cy, cz], fov,
    shift: [(room[0] + room[2]) / 2 - (x0 + x1) / 2, (room[1] + room[3]) / 2 - (y0 + y1) / 2],
  };
}
function between(a: Cam, b: Cam, t: number): Cam {
  const l = (x: number[], y: number[]) => x.map((n, i) => mix(n, y[i], t)) as [number, number, number];
  return { p: l(a.p, b.p), t: l(a.t, b.t), fov: mix(a.fov, b.fov, t), shift: [mix(a.shift[0], b.shift[0], t), mix(a.shift[1], b.shift[1], t)] };
}
const deg = (n: number) => (n * Math.PI) / 180;

/** where the four cards lie: centre, distance towards the viewer, spacing and size */
export const TABLE = {
  pitch: deg(29),
  wide: { middle: 1, front: 14.4, spread: 8.3, size: 1.04 },
  tall: { middle: 4.5, front: 13.6, spread: 5.3, size: 0.92 },
};

/* ---------- 1. the heap: what you fall into ---------- */
export function heap(bin: Int16Array): Formation {
  return {
    id: 'heap',
    write(o) {
      for (let i = 0; i < N; i++) {
        const b = i * 8;
        /* the few that skidded out in front are tucked back in, to keep the table clear */
        const z = bin[b + 2] / 512, stray = z > 9.4;
        setPos(o, i, bin[b] / 512, stray ? 0.4 : bin[b + 1] / 512, stray ? -1.5 : z);
        setQuat(o, i, bin[b + 3] / 32767, bin[b + 4] / 32767, bin[b + 5] / 32767, bin[b + 6] / 32767);
        const r = hash(i, 1);
        setCol(o, i, r < 0.44 ? C.ink : r < 0.66 ? C.white : r < 0.82 ? C.yellow : r < 0.92 ? C.sage : C.cyan);
        o.scl[i] = 1;
        setFx(o, i, clamp(0.05 + Math.pow(bin[b + 7] / 1000, 1.25) * 1.05, 0, 1), 0, 0.25);
      }
    },
    /* further off and from slightly above, so there is floor in front of it for the four cards */
    camera: (_p, v) => {
      const side = v.tall ? 0.97 : 1.08, room: Region = [-side, -0.97, side, clamp(1 - 2 * v.crest, -0.4, 0.62)];
      return v.tall
        ? frame([TABLE.tall.middle - 10.4, 0, -5, TABLE.tall.middle + 10.4, 4.6, TABLE.tall.front + 3.2], 0, TABLE.pitch, 26, v, room)
        : frame([-18, 0, -5, 20, 4.8, TABLE.wide.front + 4.1], 0, TABLE.pitch, 26, v, room);
    },
    look: () => ({ key: 3, room: 0.72, floor: 0.32, box: [2, 1, 4, 27], grip: 70, lamp: 0 }),
  };
}

/**
 * A view camera: it faces the page squarely and only its lens is shifted, so anything standing at z = 0
 * keeps its true shape on screen and lands exactly where the page wants it. World (0, 0) goes to `origin`,
 * one unit is `unit` pixels, and things further back shrink towards `eye`.
 */
function square(unit: number, origin: [x: number, y: number], eye: [x: number, y: number], far: number, screen: [w: number, h: number]): Cam {
  const x = (eye[0] - origin[0]) / unit, y = (origin[1] - eye[1]) / unit;
  return { p: [x, y, far], t: [x, y, 0], fov: (Math.atan(screen[1] / 2 / unit / far) * 360) / Math.PI, shift: [(2 * eye[0]) / screen[0] - 1, 1 - (2 * eye[1]) / screen[1]], fixed: true };
}
/** turned back by `a` from standing: 0 upright, a quarter turn lying on its back */
const leaned = (o: Buffers, i: number, a: number) => setQuat(o, i, -Math.sin(a / 2), 0, 0, Math.cos(a / 2));

/* ---------- 2. the shelves: other people's advice, then something better ---------- */
/* Four shelves with the old advice standing on them. One by one their slabs stand up, in a wave from the
   right, and the shelf becomes a bar in one of the mark's colours. */
const shelves: Formation = {
  id: 'shelves',
  live: true,
  write(o, p, time, v) {
    const { long } = v.tall ? SHELF.tall : SHELF.wide, unit = v.shelf ? v.shelf.box[2] / shelfSize(v.tall).w : 12, pitch = (v.shelf?.pitch ?? 115) / unit;
    const front = [0, 1, 2, 3].map((k) => waveAt(swapAt(p, k)));
    for (let i = 0; i < N; i++) {
      const k = (i / SHELF.each) | 0, n = i % SHELF.each, c = n % long, r = (n / long) | 0, u = (c + 0.5) / long;
      const up = smoother(clamp((u - front[k]) / WAVE)), a = ((1 - up) * Math.PI) / 2, s = Math.sin(a), q = Math.cos(a);
      /* along the slab and through it: the whole column turns about its front edge */
      const d = ((r % SHELF.rows) + 0.5) * H * 1.02, back = -((r / SHELF.rows) | 0) * D * 1.06;
      const stir = up * Math.sin(time * 0.9 + u * (v.tall ? 5 : 14) + k * 1.7) * 0.07;
      setPos(o, i, (c + 0.5) * W * 1.02 + d * LEAN, -k * pitch + d * q + back * s, -d * s + back * q + stir);
      leaned(o, i, a);
      mixCol(o, i, C.white, LIGHT_MARK[k], smooth(span(up, 0.25, 0.75)), 0.9 + hash(i, 4) * 0.1);
      o.scl[i] = 1;
      setFx(o, i, 1, 0, 0.85);
    }
  },
  camera(_p, v) {
    const { box: [x, y, w, h], pitch, screen } = v.shelf ?? { box: [63, 350, 1304, 80] as Rect, pitch: 115, screen: [1430, 813] as [number, number] };
    /* the eye is level with the headline, so every shelf is seen from a little above */
    return square(w / shelfSize(v.tall).w, [x, y + h], [screen[0] / 2, y - pitch * 0.55], v.tall ? 34 : 62, screen);
  },
  look(_p, v) {
    const s = shelfSize(v.tall), down = ((v.shelf?.pitch ?? 115) / ((v.shelf?.box[2] ?? 1304) / s.w)) * 1.5;
    return { key: 2.3, room: 1, floor: 0, box: [s.w / 2, -down, -2, Math.max(s.w / 2, down * 1.7) * 1.06], grip: 110, lamp: 0, side: -0.34, rise: 0.72, wall: [0.2, SHELF.rows * H * 1.02 + 0.4] };
  },
};

/* ---------- 3. the board: a year of a share price ---------- */
/* One column a week, 52 of them, 40 slabs high. The slabs up to that week's price have turned over. */
const board: Formation = {
  id: 'board',
  live: true,
  write(o, _p, time, v) {
    const now = Math.min(WEEKS, Math.round(v.week)) - 1;
    for (let i = 0; i < N; i++) {
      const c = i % WEEKS, r = (i / WEEKS) | 0, y = (r + 0.5) * H * 1.02, top = PRICES[c];
      /* each column turns over from the bottom up as its week comes round, and back again if you go back */
      const on = r <= top ? clamp((v.week - c - 0.45) * 1.7 - (r / 40) * 0.6) : 0, a = smooth(on) * TAU;
      setPos(o, i, (c + 0.5) * W * 1.02 + y * LEAN, y, Math.sin(a / 2) * 0.9 + Math.sin(time * 0.8 + c * 0.16 + r * 0.09) * 0.05);
      /* one full turn, so it leans the same way again; the colour changes while it is edge-on */
      leaned(o, i, a);
      if (on > 0.33) setCol(o, i, r === top || c === now ? C.cyan : C.white, 0.92 + hash(i, 4) * 0.08); else setCol(o, i, C.ink, 0.85 + hash(i, 3) * 0.7);
      o.scl[i] = 1;
      setFx(o, i, 1, 0, 0.7);
    }
  },
  camera(_p, v) {
    const { box: [x, y, w, h], screen } = v.board ?? { box: [740, 160, 627, 466] as Rect, screen: [1430, 813] as [number, number] };
    return square(w / boardSize().w, [x, y + h], [x + w * 0.4, y + h * 0.3], 150, screen);
  },
  look: () => { const s = boardSize(); return { key: 2.5, room: 0.95, floor: 0, box: [s.w / 2, s.h / 2, 0, 44], grip: 120, lamp: 0, side: -0.5, rise: 0.95, wall: [0.34, 2.4] }; },
};

/* ---------- 4. the field: forty years, a row each ---------- */
const DECADE: RGB[] = [C.white, C.yellow, C.sage, C.cyan];
const FAR = rowZ(YEARS - 1);

export const field: Formation = {
  id: 'field',
  live: true,
  write(o, p, time) {
    const year = yearAt(p);
    const decades = smooth(span(p, 0.4, 0.48)) * (1 - smooth(span(p, 0.61, 0.68)));
    const lit = smoother(span(p, 0.66, 0.76));
    for (let i = 0; i < N; i++) {
      const r = (i / WEEKS) | 0, c = i % WEEKS;
      const x = fieldX(c, r), z = rowZ(r);
      const passing = Math.max(0, 1 - Math.abs(r - year) / 2.4) * (1 - span(p, 0.39, 0.44));
      const swell = Math.sin(x * 0.16 + time * 0.7) * Math.cos(z * 0.13 - time * 0.45);
      let y = D / 2 + 0.16 + swell * 0.16 + passing * 0.34;
      const three = r === 0 && c < 3;
      if (three) y += lit * 1.15 + Math.sin(time * 1.1 + c * 0.8) * 0.07 * lit;
      setPos(o, i, x, y, z);
      flat(o, i);
      o.scl[i] = 1 + (three ? lit * 0.12 : 0);
      if (three) {
        mixCol(o, i, C.moss, C.yellow, Math.max(lit, smooth(span(p, 0.4, 0.48))));
        setFx(o, i, 1, lit * 0.62, 0.3);
        continue;
      }
      const base = 0.85 + hash(i, 3) * 0.35;
      const dim = mix(1, 0.42, lit);
      mixCol(o, i, C.moss, C.white, passing * 0.92, base * dim);
      if (decades > 0) {
        const d = DECADE[(r / 10) | 0], k = decades * 0.95;
        for (let n = 0; n < 3; n++) o.col[i * 3 + n] = mix(o.col[i * 3 + n], d[n] * (0.86 + hash(i, 4) * 0.14), k);
      }
      setFx(o, i, 1, 0, 0.8);
    }
  },
  camera(p, v) {
    const cx = fieldX(25.5, 19.5), cz = FAR / 2, wx = fieldX(1, 0);
    const over = v.tall ? 205 : 112 * Math.max(1, 2.1 / v.aspect);
    const cam = track([
      /* the far edge of the field stays below the headline from the first row to the last */
      [0, -9, 4.4, 13, -2, 0.4, -12, 34, 0, v.tall ? -0.3 : -0.2],
      [0.05, -5, 4.2, 9, 3, 0.4, -14, 36, 0, v.tall ? -0.28 : -0.18],
      [0.22, 8.5, 5, -24, 17.5, 0.3, -48, 38, 0, v.tall ? -0.2 : -0.13],
      [0.4, 21, 7, -52, 27, 0, -72, 38],
      v.tall
        ? [0.5, cx - 2, over, cz + 40, cx, 0, cz - 1, 38, 0, -0.3]
        : [0.5, cx - 2, over, cz + 40, cx, 0, cz - 1, 38, 0.47, 0],
      v.tall
        ? [0.64, cx - 2, over * 0.97, cz + 38, cx, 0, cz - 1, 38, 0, -0.3]
        : [0.6, cx - 2, over * 0.97, cz + 38, cx, 0, cz - 1, 38, 0.47, 0],
      /* look at the three weeks first, then come down to them, so they never leave the picture */
      v.tall
        ? [0.705, mix(cx, wx, 0.86), over * 0.34, 34, wx + 2, 0.4, -7, 36, 0, -0.3]
        : [0.67, mix(cx, wx, 0.86), over * 0.36, 30, wx + 6, 0.4, -8, 36, 0.24, -0.06],
      v.tall
        ? [0.78, wx - 0.6, 6.4, 17.5, wx + 0.35, 1.2, -1.2, 34, 0, -0.26]
        : [0.76, wx - 3.4, 4.2, 9.4, wx + 1.9, 1.2, -1.6, 32, 0.12, -0.12],
      v.tall
        ? [1, wx - 0.7, 6.3, 17.2, wx + 0.35, 1.2, -1.2, 34, 0, -0.26]
        : [1, wx - 3.5, 4.1, 9.2, wx + 1.9, 1.2, -1.6, 32, 0.12, -0.12],
    ], p);
    /* on wide screens the picture has already moved aside by the time “4 Decades” is said */
    if (!v.tall && p > 0.36 && p < 0.6) cam.shift = [0.47 * smooth(span(p, 0.36, 0.44)), cam.shift[1]];
    return cam;
  },
  look(p) {
    const wide = span(p, 0.43, 0.5) * (1 - span(p, 0.61, 0.7)), lit = span(p, 0.66, 0.76);
    return {
      key: mix(1.7, 2.6, wide) * mix(1, 0.34, lit), room: mix(0.62, 1, wide) * mix(1, 0.42, lit), floor: 0.5,
      box: [fieldX(25.5, 19.5), 0, FAR / 2, 46], grip: 120, lamp: lit,
    };
  },
};

/* ---------- 5. the stairs: five steps ---------- */
/* 5 steps x 416 slabs: 32 wide, 8 rows of tread, 5 rows of riser. The treads carry the colour and the
   risers are ink, so it reads as a staircase from anywhere. White is to come, yellow is now, sage is done. */
const SX = 32, TREAD = 8, RISE = 5;
/** hold on each step while it is being read, then climb */
const climb = (p: number) => {
  const q = clamp((p - STEPS_INTRO) / (1 - STEPS_INTRO)) * 5, k = Math.min(4, Math.floor(q));
  return k + (k < 4 ? smoother(span(q - k, 0.66, 1)) : 0);
};
/** how far the camera has come in from the whole staircase to the first step */
const near = (p: number) => smoother(span(p, STEPS_INTRO * 0.62, STEPS_INTRO * 1.12));
export const stairs: Formation = {
  id: 'stairs',
  live: true,
  write(o, p, time) {
    const at = climb(p), go = near(p);
    for (let i = 0; i < N; i++) {
      const s = (i / 416) | 0, n = i % 416, c = n % SX, r = (n / SX) | 0;
      const x0 = (c - (SX - 1) / 2) * W * 1.02, sweep = (c / SX) * 0.3;
      /* the step you are on lights up from left to right, and sinks back to done the same way */
      const on = smooth(clamp((s ? at - s + 1 : go) * 1.3 - sweep)), past = smooth(clamp((at - s) * 1.3 - sweep));
      const now = on * (1 - past), y1 = (s + 1) * STAIR.high;
      if (r < TREAD) {
        const y = y1 + now * (0.22 + Math.sin(time * 1.3 + c * 0.35 + r * 0.5) * 0.06);
        setPos(o, i, x0 + y * LEAN, y, -s * STAIR.deep - (r + 0.5) * H * 1.02);
        flat(o, i);
        const shade = 0.93 + hash(i, 4) * 0.07;
        mixCol(o, i, C.white, C.yellow, on, shade);
        if (past > 0) for (let k = 0; k < 3; k++) o.col[i * 3 + k] = mix(o.col[i * 3 + k], C.sage[k] * shade, past);
        setFx(o, i, mix(0.72, 1, clamp((TREAD - r) / 3)), 0, 0.85);
      } else {
        const y = s * STAIR.high + (r - TREAD + 0.5) * H * 1.02;
        setPos(o, i, x0 + y * LEAN, y, -s * STAIR.deep + D / 2);
        setQuat(o, i, 0, 0, 0, 1);
        setCol(o, i, C.ink, 0.8 + hash(i, 3) * 0.6);
        setFx(o, i, mix(0.6, 1, (r - TREAD) / RISE), 0, 0.85);
      }
      o.scl[i] = 1;
    }
  },
  camera(p, v) {
    /* first all five, then close to the one being read */
    const s = climb(p), y = s * STAIR.high, z = -s * STAIR.deep, lx = y * LEAN, top = 5 * STAIR.high, half = STAIR.wide / 2;
    const all = frame([-half, 0, -5 * STAIR.deep, half + top * LEAN, top, 0.4], deg(-24), deg(20), 24, v, [-0.02, -0.92, 0.95, 0.8]);
    const one: Cam = { p: [-34 + lx, y + 25, z + 50], t: [3 + lx, y + 8.5, z - 11], fov: 30, shift: [0.5, -0.02] };
    return between(all, one, near(p));
  },
  look(p) {
    const s = climb(p), go = near(p);
    return { key: 2.6, room: 0.95, floor: 0, box: [mix(8, s * STAIR.high * LEAN, go), mix(14, s * STAIR.high + 6, go), mix(-24, -s * STAIR.deep - 8, go), 40], grip: 90, lamp: 0 };
  },
};

/* ---------- 6. equity research: a price, and your view of it ---------- */
/* 16 columns, 3 slabs deep. The first 10 are the past: a year in which the price doubled. The last 6 are the
   visitor's forecast. It wavers until they say, then climbs or falls with their answer. */
const PAST = [22, 24, 23, 26, 29, 28, 33, 37, 40, 44];
const UP = [49, 55, 62, 68, 74, 79], DOWN = [40, 35, 30, 25, 20, 16], LEVEL = 44, THICK = 3, COLS = PAST.length + UP.length;
const research: Formation = (() => {
  const col = new Uint8Array(N), lvl = new Uint8Array(N), deep = new Uint8Array(N);
  let i = 0;
  [...PAST, ...UP].forEach((h, c) => { for (let k = 0; k < h; k++) for (let d = 0; d < THICK; d++) { col[i] = c; lvl[i] = k; deep[i] = d; i++; } });
  /* one slab is left over: it lies hidden inside the first column */
  const colX = (c: number) => (c - (COLS - 1) / 2) * 1.75 + (c >= PAST.length ? 0.8 : 0);
  return {
    id: 'research',
    live: true,
    write(o, p, time, v) {
      const call = v.call.research, open = 1 - Math.min(1, Math.abs(call) * 3);
      for (let n = 0; n < N; n++) {
        const c = col[n], k = lvl[n], x = colX(c) + (hash(n, 14) - 0.5) * 0.05, z = ((THICK - 1) / 2 - deep[n]) * H * 1.03;
        const drawn = smoother(span(p, (c / COLS) * 0.26, (c / COLS) * 0.26 + 0.16));
        let y = D / 2 + k * 0.29 * mix(0.45, 1, drawn), px = x, pz = z, yaw = (hash(n, 16) - 0.5) * 0.08, size = n < i ? 1 : 0;
        const f = c - PAST.length;
        if (f >= 0) {
          const late = hash(n, 18) * 0.4 + f * 0.03, up = smoother(clamp(call * 1.6 - late)), down = smoother(clamp(-call * 1.6 - late));
          /* undecided: the top few come and go, further out the more */
          const top = LEVEL + open * Math.sin(time * 1.1 + f * 0.75) * (1.2 + f * 0.75);
          if (k >= LEVEL - 6) { size = Math.max(up, clamp(top - k)); if (k >= LEVEL && up > 0) y += (1 - up) * 9; }
          if (k >= DOWN[f] && down > 0) {
            const fx = x + (hash(n, 19) - 0.3) * 7, fz = 4.5 + hash(n, 20) * 7.5, fy = D / 2 + hash(n, 17) * 0.5;
            px = mix(x, fx, down); pz = mix(z, fz, down); yaw = mix(yaw, hash(n, 24) * 6, down);
            y = mix(y, fy, down * down) + Math.sin(Math.PI * down) * 1.6;
          }
        }
        setPos(o, n, px, y, pz);
        flat(o, n, yaw);
        o.scl[n] = size;
        if (f >= 0) setCol(o, n, C.yellow, 0.95 + hash(n, 4) * 0.05);
        else setCol(o, n, C.ink, 0.75 + hash(n, 3) * 1.2);
        setFx(o, n, mix(0.45, 1, clamp(k / 14)), 0, 0.35);
      }
    },
    /* it stands under the intro until those words leave (INTRO in Careers.tsx, at 0.528 here), then turns to face its own */
    camera(p, v) {
      const top = 14 + Math.max(0, v.call.research) * 9.2, low = Math.max(0, -v.call.research) * 8;
      const box: Box = [-15, 0, -2.2, 16.6 + low * 0.55, top, 2.2 + low], turn = smooth(v.tall ? span(p, 0.525, 0.6) : span(p, 0.53, 0.645));
      const title = frame(box, deg(-20 + p * 16), deg(12), 26, v, roomFor(v, 'title', true));
      if (turn === 0) return title;
      return between(title, frame(box, deg(mix(-34, -22, p)), deg(13), 28, v, roomFor(v, 'research')), turn);
    },
    look: () => ({ key: 2.9, room: 0.85, floor: 0.3, box: [2, 7, 1, 27], grip: 80, lamp: 0 }),
  };
})();

/* ---------- 7. investment banking: two companies, one deal ---------- */
/* One block, 16 across x 5 deep x 26 courses. The buyer has a tongue, the target has the
   groove, so the two halves only fit each other. */
/** how far apart the two sides are: closing in, waiting on the visitor, then settled by their call */
const split = (p: number, v: View) => {
  const near = mix(1, 0.2, smoother(span(p, 0.02, 0.4))), c = v.call.banking;
  if (c > 0) return near * (1 - smoother(clamp(c)));
  if (c < 0) return mix(near, 0.62, smoother(clamp(-c)));
  return near * (1 - smoother(span(p, 0.86, 1)));
};
const banking: Formation = {
  id: 'banking',
  live: true,
  write(o, p, time, v) {
    /* the target lifts only once the buyer's tongue is out of its groove, or they would cut into each other */
    const apart = split(p, v), free = clamp((apart - 0.31) / 0.69), up = 3.4 * smooth(free) + (Math.sin(time * 1.3) * 0.5 + 0.5) * 0.24 * smooth(clamp(free * 4));
    for (let i = 0; i < N; i++) {
      const y = (i / 80) | 0, n = i % 80, c = n % 16, d = (n / 16) | 0;
      const buyer = c < (y > 8 && y < 18 ? 11 : 6);
      setPos(o, i,
        (c - 7.5) * W * 1.05 + (buyer ? -1 : 1) * apart * 8.6 + y * 0.29 * LEAN,
        D / 2 + y * 0.29 + (buyer ? 0 : up),
        (d - 2) * H * 1.04);
      flat(o, i);
      o.scl[i] = 1;
      setCol(o, i, buyer ? C.ink : C.white, buyer ? 0.8 + hash(i, 3) * 0.9 : 0.93 + hash(i, 4) * 0.07);
      setFx(o, i, mix(0.55, 1, clamp(y / 8)), 0, 0.4);
    }
  },
  camera(p, v) {
    const apart = split(p, v), x = 8.6 + apart * 8;
    return frame([-x, 0, -3.5, x + 2.4, 7.8 + apart * 3.4, 3.5], deg(mix(-27, 20, p)), deg(mix(17, 13, p)), 28, v, roomFor(v, 'banking'));
  },
  look: () => ({ key: 2.8, room: 0.8, floor: 0.34, box: [0, 4, 0, 24], grip: 80, lamp: 0 }),
};

/* ---------- 8. venture capital: many bets, one that runs ---------- */
/* 104 startups, 20 slabs each. Hers is yellow. Back her and the money moves to her stack;
   wait, and it goes to someone else. */
const venture: Formation = (() => {
  const NX = 13, HERS = 7, OTHER = 2 * NX + 10;
  const at = (s: number): [number, number] => { const gz = (s / NX) | 0; return [((s % NX) - 6) * 3.1 + gz * 3.1 * LEAN * 0.9, (3.5 - gz) * 3.1]; };
  const [hx, hz] = at(HERS), [ox, oz] = at(OTHER);
  const order = new Int16Array(N).fill(-1), later = new Int16Array(N).fill(-1);
  let a = 0, b = 0;
  for (let i = 0; i < N; i++) {
    const s = (i / 20) | 0, k = i % 20;
    if (s === HERS || (s !== OTHER && k >= 2 + Math.floor(hash(s, 41) ** 3 * 12))) order[i] = a++;
    if (s === OTHER || (s !== HERS && k >= 11 + Math.floor(hash(s, 42) * 8))) later[i] = b++;
  }
  const back = (v: View) => Math.max(0, v.call.venture);
  return {
    id: 'venture',
    live: true,
    write(o, _p, time, v) {
      const yes = back(v), no = Math.max(0, -v.call.venture), side = v.tall ? 5 : 3, floor = side * side, mid = (side - 1) / 2;
      for (let i = 0; i < N; i++) {
        const s = (i / 20) | 0, k = i % 20, [x, z] = at(s), hers = s === HERS;
        const rank = no > 0 ? later[i] : order[i], total = no > 0 ? b : a, go = no > 0 ? no : yes;
        const wx = no > 0 ? ox : hx, wz = no > 0 ? oz : hz;
        let t = 0, ty = 0, q = 0;
        if (rank >= 0) { q = rank % floor; ty = D / 2 + ((rank / floor) | 0) * 0.29; t = smoother(clamp(go * 1.7 - (rank / total) * 0.7)); }
        const arc = Math.sin(Math.PI * t) * (5 + hash(i, 17) * 9), lift = hers && yes < 0.05 && no < 0.05 ? 0.5 + Math.sin(time * 1.8) * 0.3 : 0;
        setPos(o, i, mix(x, wx + ((q % side) - mid) * W * 1.04, t), mix(D / 2 + k * 0.29 + lift, ty, t) + arc, mix(z, wz + (((q / side) | 0) - mid) * H * 1.04, t));
        flat(o, i, (hash(i, 16) - 0.5) * 0.16 * (1 - t));
        o.scl[i] = 1;
        if (hers) setCol(o, i, C.yellow, 0.95);
        else mixCol(o, i, C.ink, no > 0 ? C.white : C.yellow, t, t > 0.5 ? 0.94 + hash(i, 4) * 0.06 : 0.8 + hash(i, 3) * 0.8);
        setFx(o, i, mix(mix(0.45, 1, k / 19), 1, t), 0, 0.4);
      }
    },
    camera(p, v) {
      const tall = mix(6.5, v.tall ? 19 : 50, smooth(clamp(back(v)))) + Math.max(0, -v.call.venture) * (v.tall ? 3 : 17);
      return frame([-20, 0, -12, 27, tall, 12], deg(mix(-30, -14, p)), deg(mix(25, 14, clamp(tall / 50))), 30, v, roomFor(v, 'venture'));
    },
    look: () => ({ key: 2.9, room: 0.8, floor: 0.32, box: [4, 12, 0, 40], grip: 90, lamp: 0 }),
  };
})();

/* ---------- 9. private wealth: something planted, and looked after ---------- */
/* A trunk, four limbs and seven crowns of leaves. Sell everything and it drops them. */
const wealth: Formation = (() => {
  const at = new Float32Array(N * 3), turn = new Float32Array(N * 4), part = new Uint8Array(N), when = new Float32Array(N);
  const crowns = [[0, 15.2, 0, 5.4], [-6, 12.6, 1, 4], [6.2, 13.1, -0.4, 4.2], [-3, 18.4, -0.8, 3.8], [3.4, 18.6, 0.8, 3.7], [1, 12.2, 4, 3.5], [-0.6, 12.8, -4.2, 3.4]];
  const limbs = [[-6, 12.4, 1], [6.2, 12.9, -0.4], [1, 12, 3.8], [-0.6, 12.6, -4]];
  let i = 0;
  const put = (x: number, y: number, z: number, q: number[], kind: number, t: number) => { at.set([x, y, z], i * 3); turn.set(q, i * 4); part[i] = kind; when[i] = t; i++; };
  const lying = (yaw: number) => { const s = Math.SQRT1_2, c = Math.cos(yaw / 2), n = Math.sin(yaw / 2); return [-s * c, s * n, s * n, s * c]; };
  for (let l = 0; l < 34; l++) {
    const u = l / 33, r = mix(1.5, 0.62, Math.pow(u, 0.5)) + (l < 4 ? (4 - l) * 0.28 : 0);
    for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU + l * 0.21; put(Math.cos(a) * r, D / 2 + l * 0.28, Math.sin(a) * r, lying(-a), 0, u * 0.34); }
  }
  for (const [bx, by, bz] of limbs) for (let k = 0; k < 26; k++) {
    const u = k / 25, bend = Math.sin(u * Math.PI) * 0.9;
    put(bx * u, mix(7.6, by, u) - bend, bz * u, lying(Math.atan2(bx, bz) + hash(i, 25)), 0, 0.3 + u * 0.16);
  }
  const volume = crowns.reduce((n, c) => n + c[3] ** 2, 0), leaves = N - i;
  crowns.forEach(([cx, cy, cz, r], n) => {
    const count = n === crowns.length - 1 ? N - i : Math.round((leaves * r * r) / volume);
    for (let k = 0; k < count && i < N; k++) {
      const y = 1 - (2 * (k + 0.5)) / count, a = k * 2.399963, s = Math.sqrt(1 - y * y), d = r * (0.8 + hash(i, 26) * 0.24);
      const nx = Math.cos(a) * s, nz = Math.sin(a) * s;
      /* leaf faces outward, loosely */
      const jx = nx + (hash(i, 27) - 0.5) * 0.8, jy = y + (hash(i, 28) - 0.5) * 0.8, jz = nz + (hash(i, 29) - 0.5) * 0.8, jl = Math.hypot(jx, jy, jz) || 1;
      const w = 1 + jz / jl, l = Math.hypot(-jy / jl, jx / jl, 0, w) || 1;
      put(cx + nx * d, cy + y * d * 0.86, cz + nz * d, [-jy / jl / l, jx / jl / l, 0, w / l], 1, 0.3 + (Math.hypot(cx + nx * d, cy + y * d - 11) / 14) * 0.3 + hash(i, 30) * 0.08);
    }
  });
  return {
    id: 'wealth',
    live: true,
    write(o, p, time, v) {
      const sell = Math.max(0, v.call.wealth), stay = Math.max(0, -v.call.wealth);
      /* it grows on its own as soon as it is here; scrolling can only hurry it */
      const grown = 0.12 + Math.max(p * 1.25, v.since / 2.2);
      for (let n = 0; n < N; n++) {
        const x = at[n * 3], y = at[n * 3 + 1], z = at[n * 3 + 2], leaf = part[n] === 1;
        const g = smoother(span(grown, when[n], when[n] + 0.16));
        const sway = Math.sin(time * 0.9 + x * 0.22 + z * 0.2) * 0.012 * y;
        let px = mix(x * 0.2, x, g) + sway, py = mix(leaf ? 7 : D / 2, y, g), pz = mix(z * 0.2, z, g), size = (leaf ? 0.82 + hash(n, 31) * 0.34 : 0.92) * Math.min(1, g * 1.6);
        let qx = turn[n * 4], qy = turn[n * 4 + 1], qz = turn[n * 4 + 2], qw = turn[n * 4 + 3];
        const h = hash(n, 32);
        if (leaf && sell > 0 && h < 0.86) {
          const t = smoother(clamp(sell * 1.8 - hash(n, 33) * 0.8)), a = hash(n, 34) * TAU, r = 2.5 + Math.sqrt(hash(n, 35)) * 11;
          px = mix(px, Math.cos(a) * r, t) + Math.sin(t * 9 + h * 20) * 0.7 * (1 - t) * t * 4; pz = mix(pz, Math.sin(a) * r * 0.8, t); py = mix(py, D / 2 + hash(n, 36) * 0.34, t * t);
          const f = lying(hash(n, 37) * 6), s = qx * f[0] + qy * f[1] + qz * f[2] + qw * f[3] < 0 ? -1 : 1;
          qx = mix(qx, f[0] * s, t); qy = mix(qy, f[1] * s, t); qz = mix(qz, f[2] * s, t); qw = mix(qw, f[3] * s, t);
          const l = 1 / Math.hypot(qx, qy, qz, qw); qx *= l; qy *= l; qz *= l; qw *= l;
        }
        if (leaf && stay > 0) size *= 1 + 0.16 * smoother(clamp(stay * 1.5 - h * 0.5));
        setPos(o, n, px, py, pz); setQuat(o, n, qx, qy, qz, qw);
        o.scl[n] = size;
        if (!leaf) setCol(o, n, C.ink, 0.8 + hash(n, 3) * 0.9);
        else {
          const base = h < 0.4 ? C.deep : h < 0.54 ? C.ink : h < 0.86 ? C.white : C.yellow;
          mixCol(o, n, base, C.yellow, h > 0.18 && h < 0.5 ? smoother(clamp(stay * 1.7 - hash(n, 38) * 0.7)) : 0, base === C.deep ? 1.25 + hash(n, 3) * 0.5 : 0.92 + hash(n, 4) * 0.08);
        }
        setFx(o, n, leaf ? mix(0.5, 1, clamp((y - 8.5) / 11)) : mix(0.55, 0.85, y / 12), 0, 0.2);
      }
    },
    camera(p, v) {
      const g = smooth(span(Math.max(p, v.since / 3.6), 0.05, 0.5)), r = mix(5, 10.6, g) + Math.max(0, v.call.wealth) * 3.2;
      return frame([-r, 0, -r * 0.8, r, mix(9, 22.4, g), r * 0.8], deg(mix(-22, 20, p)), deg(9), 26, v, roomFor(v, 'wealth'));
    },
    look: () => ({ key: 2.9, room: 0.85, floor: 0.32, box: [0, 9, 0, 22], grip: 90, lamp: 0 }),
  };
})();

/* ---------- 10. the hall: the people FinTree has taught ---------- */
/* 24 curved rows, rising towards the back, round whoever stands at the front. 80,000 learners
   over 2,080 slabs is about 40 each, which is what the page says. */
const HALL = { rows: 24, first: 26, deep: 2.1, rise: 1.15, aisle: 2.6, spread: deg(130) };
/** the wave, in seconds after the cue */
const LAP = { first: 2, every: 7, takes: 1.9 };
const wave = (d: number) => { const x = 1 - Math.abs(d) / 0.27; return x > 0 ? smooth(x) : 0; };
/** nothing in this scene is halfway through something, so it may stop being drawn */
export const atRest = (id: FormationId, cue: number) => cue < 0 || (cue > 8 && (id !== 'crowd' || (cue - LAP.first) % LAP.every > LAP.takes + 0.8));
const crowd: Formation = (() => {
  const at = new Float32Array(N * 3), angle = new Float32Array(N), row = new Float32Array(N), last = HALL.rows - 1;
  const rings = Array.from({ length: HALL.rows }, (_, r) => HALL.first + r * HALL.deep), wide = (ring: number) => HALL.spread * ring - 2 * HALL.aisle;
  const all = rings.reduce((sum, ring) => sum + wide(ring), 0);
  let i = 0, owed = 0;
  rings.forEach((ring, r) => {
    owed += (N * wide(ring)) / all;
    const n = r === last ? N - i : Math.round(owed) - i;
    for (let k = 0; k < n; k++, i++) {
      /* three blocks of seats with an aisle either side of the middle one */
      const u = (k + 0.5) / n, a = ((u - 0.5) * wide(ring) + (Math.floor(u * 3) - 1) * HALL.aisle) / ring;
      at.set([Math.sin(a) * ring, r * HALL.rise + H / 2, -Math.cos(a) * ring], i * 3);
      angle[i] = a; row[i] = r / last;
    }
  });
  const half = HALL.spread / 2;
  return {
    id: 'crowd',
    live: true,
    write(o, _p, time, v) {
      const lap = v.cue > LAP.first ? (v.cue - LAP.first) % LAP.every : 99;
      for (let n = 0; n < N; n++) {
        const a = angle[n], u = a / half, r = row[n];
        /* they drop into their seats from the front row back, and from the middle outwards */
        const from = r * 0.75 + Math.abs(u) * 0.3 + hash(n, 81) * 0.3, t = v.cue < 0 ? 0 : clamp((v.cue - from) / 0.55);
        /* then a wave goes round the room, and again every so often */
        const w = t === 1 ? wave((lap / LAP.takes) * 2.7 - 1.35 - u) : 0;
        setPos(o, n, at[n * 3], at[n * 3 + 1] + (1 - t * t) * 44 + w * 2.4 + Math.sin(time * 1.6 + hash(n, 84) * TAU) * 0.05, at[n * 3 + 2]);
        const yaw = -a + (hash(n, 83) - 0.5) * 0.3;
        setQuat(o, n, 0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2));
        const h = hash(n, 82);
        setCol(o, n, h < 0.36 ? C.sage : h < 0.66 ? C.white : h < 0.86 ? C.yellow : C.cyan, 0.86 + hash(n, 4) * 0.14);
        o.scl[n] = 1;
        setFx(o, n, 0.72 + hash(n, 85) * 0.28, w * 0.24, 0.5);
      }
    },
    /* the eye stays put; the lens is chosen so the front row and the back row land where the page wants them */
    camera(_p, v) {
      const eye: [number, number, number] = [0, 17, 30], [top, bottom] = v.hall ?? [0.07, 0.52];
      const up = (y: number, z: number) => (y - eye[1]) / (eye[2] - z);
      const low = up(0, -Math.cos(half) * HALL.first), high = up(last * HALL.rise + H, -rings[last]);
      const k = (2 * (bottom - top)) / (high - low);
      return { p: eye, t: [0, eye[1], 0], fov: (Math.atan(1 / k) * 360) / Math.PI, shift: [0, 1 - 2 * bottom - k * low] };
    },
    look: () => ({ key: 2.3, room: 0.95, floor: 0, box: [0, 10, -34, 62], grip: 130, lamp: 0, side: 0 }),
  };
})();

/* ---------- 11. the price: the same pile, made into something you can read ---------- */
const PRICE = { height: 8, far: 72, eye: 30 };
/* four digits, four careers: each one's depth has the colour of its card */
const DEPTH: RGB[] = [C.cream, C.yellow, C.sage, C.cyan];
const made: Partial<Record<'wide' | 'narrow', Figure>> = {};
export const priceFigure = (tall: boolean) => { const k = tall ? 'narrow' : 'wide'; return (made[k] ??= figure(tall, PRICE.height, N, { w: W, h: H, d: D, lean: LEAN })); };

/**
 * The page lays this scene out and the slabs follow. The camera looks straight ahead from above, like
 * a view camera with its lens shifted down: anything facing it keeps its true shape on screen,
 * so the number and the cards land exactly on the boxes the page reserved for them.
 */
export function priceView(v: View) {
  const f = priceFigure(v.tall), g = v.figure;
  if (!g) return null;
  const [nx, ny, nw, nh] = g.number, unit = f.width / PRICE.far / nw; // slope per pixel
  const middle = nx + nw / 2, horizon = ny + nh + (f.lift - PRICE.eye) / PRICE.far / unit, eyeZ = f.front + PRICE.far;
  return {
    fov: (Math.atan((unit * g.screen[1]) / 2) * 360) / Math.PI,
    shift: [(2 * middle) / g.screen[0] - 1, 1 - (2 * horizon) / g.screen[1]] as [number, number],
    eyeZ,
    /** where a card has to stand, a touch above the floor, to fill its box */
    cards: g.cards.map(([x, y, w, h]) => {
      const foot = 0.25, depth = (PRICE.eye - foot) / (unit * (y + h - horizon));
      return { x: (x + w / 2 - middle) * unit * depth, z: eyeZ - depth, foot, width: w * unit * depth };
    }),
  };
}

export function price(bin: Int16Array): Formation {
  const pile = heap(bin);
  return {
    id: 'price',
    live: true,
    write(o, p, time, v) {
      pile.write(o, p, time, v);
      if (v.cue < 0) return;
      const f = priceFigure(v.tall), c = f.cells, half = f.width / 2;
      for (let i = 0; i < N; i++) {
        const j = (i % f.count) * 3, x = c[j], y = c[j + 1], z = c[j + 2], h = (y - f.lift) / f.height;
        /* it writes itself, left to right and from the ground up */
        const from = 0.04 + ((x + half) / f.width) * 0.6 + h * 0.3 + hash(i, 71) * 0.16, t = smoother(span(v.cue, from, from + 0.78));
        if (t === 0) continue;
        const k = i * 3, q = i * 4, air = Math.sin(Math.PI * t), roll = Math.sin(time * 1.5 - x * 0.26) * t;
        setPos(o, i,
          mix(o.pos[k], x, t) + (hash(i, 72) - 0.5) * 7 * air,
          mix(o.pos[k + 1], y, t) + (1.2 + hash(i, 73) * 3.6) * air,
          mix(o.pos[k + 2], z + roll * 0.14, t) + hash(i, 74) * 7 * air);
        const s2 = Math.SQRT1_2, dot = -o.quat[q] * s2 + o.quat[q + 3] * s2, g = dot < 0 ? -1 : 1;
        let qx = mix(o.quat[q] * g, -s2, t) + air * (hash(i, 75) - 0.5) * 1.6, qy = mix(o.quat[q + 1] * g, 0, t), qz = mix(o.quat[q + 2] * g, 0, t) + air * (hash(i, 76) - 0.5) * 1.6, qw = mix(o.quat[q + 3] * g, s2, t);
        const l = 1 / Math.hypot(qx, qy, qz, qw); qx *= l; qy *= l; qz *= l; qw *= l;
        setQuat(o, i, qx, qy, qz, qw);
        /* the handful left over once the number is full just go */
        o.scl[i] = mix(1, i < f.count ? f.size : 0, t);
        /* they keep their colours in the air and only change as they lock in: ink in front, the career's colour behind it */
        const set = smooth(span(t, 0.7, 1)), u = (x + half) / f.width, front = z > 0;
        const to = front ? C.ink : DEPTH[u < 0.45 ? 0 : u < 0.64 ? 1 : u < 0.825 ? 2 : 3], shade = front ? 0.75 + hash(i, 3) * 0.7 : 0.86 + hash(i, 4) * 0.14;
        for (let n = 0; n < 3; n++) o.col[k + n] = mix(o.col[k + n], to[n] * shade, set);
        setFx(o, i, mix(o.fx[k], mix(0.62, 1, clamp(h)), t), 0, 0.3);
      }
    },
    camera(_p, v) {
      const c = priceView(v);
      if (!c) return pile.camera(0, v);
      return { p: [0, PRICE.eye, c.eyeZ], t: [0, PRICE.eye, 0], fov: c.fov, shift: c.shift, fixed: true };
    },
    look: () => ({ key: 3, room: 0.8, floor: 0.2, box: [0, 3, 7, 26], grip: 90, lamp: 0, side: -0.16 }),
  };
}

/* ---------- 12. the mark: every week, back in one piece ---------- */
/** `cells` comes from sampling the real logo paths: x, y, colour index */
export function mark(cells: Float32Array): Formation {
  const n = cells.length / 3;
  return {
    id: 'mark',
    live: true,
    write(o, _p, time, v) {
      for (let i = 0; i < N; i++) {
        const j = i % n, x = cells[j * 3], y = cells[j * 3 + 1], k = cells[j * 3 + 2];
        /* every week comes back, left to right, and fits */
        const from = ((x + 40) / 80) * 0.45 + hash(i, 43) * 0.35, t = smoother(span(v.since, from, from + 0.8));
        const wave = Math.sin(x * 0.22 - time * 1.1 + y * 0.06) * t, out = 1 - t;
        setPos(o, i, x + (hash(i, 44) - 0.5) * 60 * out, y + (30 + hash(i, 45) * 46) * out, wave * 0.22 + (hash(i, 46) - 0.2) * 50 * out + (i >= n ? -0.4 : 0));
        const a = wave * 0.05 + out * (hash(i, 47) - 0.5) * 5, b = out * (hash(i, 48) - 0.5) * 4;
        const ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
        setQuat(o, i, sb * ca, cb * sa, -sb * sa, cb * ca);
        o.scl[i] = 0.92 * span(v.since, 0, 0.2) * (1 - smooth(span(v.since, 1.75, 2.1)));
        setCol(o, i, LIGHT_MARK[k], k === 0 ? 1 : 0.9 + hash(i, 4) * 0.1);
        setFx(o, i, 1, 0, 0.85);
      }
    },
    /* the mark stands in the room the words leave: beside them, or on a phone below them */
    camera: (_p, v) => frame([-39, 0, -1, 38, 48, 1], 0, deg(v.tall ? 15 : 13), 30, v, v.tall
      ? [-0.66, -0.72, 0.62, clamp(1 - 2 * (v.clear.mark?.[1] ?? 0.62) - 0.07, -0.4, 0.2)]
      : [0.06, -0.24, 0.9, 0.68]),
    look: () => ({ key: 2.6, room: 0.9, floor: 0, box: [0, 24, 0, 46], grip: 80, lamp: 0 }),
  };
}

export const fixedFormations = { shelves, board, field, stairs, research, banking, venture, wealth, crowd };
