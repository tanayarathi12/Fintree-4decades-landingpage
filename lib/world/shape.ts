/**
 * Geometry shared by the slab world and the page's copy, so labels and wipes line up with
 * the slabs. No three.js in here: the page can import this without loading the 3D code.
 */
export const LEAN = Math.tan((19 * Math.PI) / 180);
export const W = 1;
export const H = 1.3;
export const D = 0.26;

/* the forty-year field: 52 slabs across, a row per year, a gap every ten */
export const YEARS = 40;
export const WEEKS = 52;
const PX = W * 1.17, PZ = H * 1.18, GAP = 1.5;
export const rowZ = (r: number) => -(r * PZ + Math.floor(r / 10) * GAP);
export const fieldX = (c: number, r: number) => (c - (WEEKS - 1) / 2) * PX - rowZ(r) * LEAN;
/** which row the camera is over, 0 to 39, as that scene runs */
export const yearAt = (p: number) => Math.min(1, Math.max(0, (p - 0.05) / 0.35)) * (YEARS - 1);

/* the wipe: next colour enters from the right along the logo's lean, behind three thin bars */
export const WIPE = { bar: 0.085, gap: 0.03 };
export const wipeAt = (m: number, aspect: number) => {
  const from = aspect + LEAN + 0.2, to = -LEAN - 0.75;
  return from + (to - from) * m;
};
/** x of the wipe's leading edge at height v (0 bottom, 1 top), as a fraction of the width */
export const wipeEdge = (m: number, v: number, aspect: number) => (wipeAt(m, aspect) + (v - 0.5) * LEAN) / aspect;
export const wipeTail = (aspect: number) => (3 * (WIPE.bar + WIPE.gap)) / aspect;

/** share of the five-steps scroll that belongs to its title */
export const STEPS_INTRO = 0.15;
/** one step of the staircase: 32 slabs wide, 8 rows of tread, 5 rows of riser */
export const STAIR = { wide: 32 * W * 1.02, deep: 8 * H * 1.02, high: 5 * H * 1.02 };

const step = (v: number, a: number, b: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

/* the four shelves: 520 slabs each. On a phone they are shorter and four slabs thick */
export const SHELF = { rows: 5, each: 520, wide: { long: 104, deep: 1 }, tall: { long: 26, deep: 4 } };
/** a shelf standing up: its outline, lean included */
export const shelfSize = (tall: boolean) => { const h = SHELF.rows * H * 1.02; return { w: (tall ? SHELF.tall : SHELF.wide).long * W * 1.02 + h * LEAN, h }; };
/** how far the k-th better way has got, 0 to 1, as that scene runs */
export const swapAt = (p: number, k: number) => step(p, 0.1 + k * 0.17, 0.38 + k * 0.17);
/** the slabs stand up in a wave from the right. This is its width, as a share of the shelf */
export const WAVE = 0.2;
/** where along the shelf (0 left, 1 right) the next slab is about to move */
export const waveAt = (t: number) => 1 - t * (1 + WAVE);

/* the board: a year of weeks across, 40 slabs high. Lying down it is the forty-year field */
export const boardSize = () => { const h = YEARS * H * 1.02; return { w: WEEKS * W * 1.02 + h * LEAN, h }; };
/** a made-up share price, one level a week. It doubles over the year, with a bad spell in the middle */
export const PRICES = [15, 16, 15, 17, 18, 17, 19, 20, 19, 18, 20, 21, 22, 21, 23, 24, 23, 25, 26, 25, 24, 22, 21, 19, 18, 17, 18, 17, 19, 20, 19, 21, 22, 24, 23, 25, 26, 25, 27, 28, 27, 29, 28, 30, 31, 30, 32, 31, 33, 32, 31, 32];
