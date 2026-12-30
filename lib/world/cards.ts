import {
  CanvasTexture, ExtrudeGeometry, Group, Mesh, MeshStandardMaterial, PlaneGeometry, Quaternion, Shape, ShapeGeometry, SRGBColorSpace, Vector3, type BufferGeometry, type PerspectiveCamera,
} from 'three';
import { careers } from '../content';
import { back, CARD, face, FOOT, foot, mini, PX, PY } from '../prints';

/**
 * Four playing cards, dealt face down in front of the heap. The back says which career it is;
 * what the work is like is on the other side.
 */
const X = new Vector3(1, 0, 0), Y = new Vector3(0, 1, 0), qa = new Quaternion(), qb = new Quaternion(), v = new Vector3();
const YAW = [0.09, -0.05, 0.06, -0.1];
/* they lie with the far edge a little proud, as cards on a table do, which shows more of their backs */
const PROUD = 0.1;
/** half a turn about this takes a card from face down, head away, to upright and facing you */
const OVER = new Vector3(0, Math.SQRT1_2, -Math.SQRT1_2);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const PRINT = { full: (i: number) => face(i), close: (i: number) => face(i, 'close'), mini, back };
type Kind = keyof typeof PRINT;

export class Cards {
  readonly items: Group[] = [];
  /** which card is turned over, -1 for none */
  up = -1;
  private at = [0, 0, 0, 0];
  private speed = [0, 0, 0, 0];
  private touched = false;
  private rest: { x: number; z: number }[] = [];
  private size = 1;
  private bin: { dispose(): void }[] = [];
  private feet: CanvasTexture[] = [];
  private tags: Mesh[][] = [];
  private shown = [0, 0, 0, 0];
  private near = [0, 0, 0, 0];
  private look = '';
  /** fronts and backs, printed the first time each kind is worn */
  private made: Record<Kind, CanvasTexture[]> = { full: [], close: [], mini: [], back: [] };
  /** printed but not yet on the graphics chip. The engine sends them over one a frame, before the cards are dealt */
  readonly fresh: CanvasTexture[] = [];
  /** on a phone: how big a raised card grows, and how far it floats up */
  private air = { grow: 2.2, up: 0 };
  private probe = new Group();
  private fronts: MeshStandardMaterial[] = [];
  private rears: Mesh<BufferGeometry, MeshStandardMaterial>[] = [];
  private print: (c: HTMLCanvasElement) => CanvasTexture;

  constructor(anisotropy: number) {
    const { w, h, d, r } = CARD, hw = w / 2, hh = h / 2, s = new Shape();
    s.moveTo(-hw + r, -hh); s.lineTo(hw - r, -hh); s.quadraticCurveTo(hw, -hh, hw, -hh + r); s.lineTo(hw, hh - r); s.quadraticCurveTo(hw, hh, hw - r, hh);
    s.lineTo(-hw + r, hh); s.quadraticCurveTo(-hw, hh, -hw, hh - r); s.lineTo(-hw, -hh + r); s.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
    const body = new ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 8 });
    body.translate(0, 0, -d / 2);
    const print: BufferGeometry = new ShapeGeometry(s, 8), uv = print.getAttribute('uv'), p = print.getAttribute('position');
    for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h + 0.5);
    const tex = (c: HTMLCanvasElement) => { const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = anisotropy; this.bin.push(t); return t; };
    const mat = (o: ConstructorParameters<typeof MeshStandardMaterial>[0]) => { const m = new MeshStandardMaterial({ roughness: 0.62, metalness: 0, ...o }); this.bin.push(m); return m; };
    this.print = tex;
    /* stands in until the first prints are worn */
    const none = document.createElement('canvas'); none.width = none.height = 2;
    const blank = tex(none), edge = mat({ color: '#eef4ea' });
    const { x: fx, y: fy, w: fw, h: fh } = FOOT, strip = new PlaneGeometry((fw / PX) * w, (fh / PY) * h);
    this.feet = (['try', 'in'] as const).map((k) => tex(foot(k)));
    const inks = this.feet.map((t) => mat({ map: t, transparent: true, alphaTest: 0.4 }));
    this.bin.push(body, print, strip);
    careers.forEach(() => {
      const g = new Group(), core = new Mesh(body, edge);
      core.castShadow = core.receiveShadow = true;
      const ink = mat({ map: blank }), front = new Mesh(print, ink), rear = new Mesh(print, mat({ map: blank }));
      this.fronts.push(ink);
      this.rears.push(rear);
      front.position.z = d / 2 + 0.004;
      rear.position.z = -d / 2 - 0.004;
      rear.rotation.x = Math.PI;
      front.receiveShadow = rear.receiveShadow = true;
      const tags = inks.map((m) => {
        const tag = new Mesh(strip, m);
        tag.position.set(((fx + fw / 2) / PX - 0.5) * w, (0.5 - (fy + fh / 2) / PY) * h, d / 2 + 0.012);
        return tag;
      });
      this.tags.push(tags);
      g.add(core, front, rear, ...tags);
      this.items.push(g);
    });
    /* the brand face may still be on its way; print again once it is here */
    void Promise.allSettled(['800 80px Archivo', '600 60px Archivo', '720 60px Archivo'].map((f) => document.fonts.load(f))).then(() => {
      for (const kind of Object.keys(PRINT) as Kind[]) this.made[kind].forEach((t, i) => { t.image = PRINT[kind](i); t.needsUpdate = true; });
      this.feet.forEach((t, i) => { t.image = foot(i ? 'in' : 'try'); t.needsUpdate = true; });
    });
  }

  /** print the small cards ahead of time, where they will be needed */
  prepare(i: number) { return this.sheet('mini', i); }
  private sheet(kind: Kind, i: number) {
    let t = this.made[kind][i];
    if (!t) { t = this.made[kind][i] = this.print(PRINT[kind](i)); this.fresh.push(t); }
    return t;
  }
  /** the same four cards say "Try it" at the start, "Included" at the price, and just the essentials when small */
  private wear(look: 'try' | 'held' | 'included' | 'small') {
    if (look === this.look) return;
    this.look = look;
    const kind = look === 'small' ? 'mini' : look === 'held' ? 'close' : 'full', start = look === 'try' || look === 'held';
    this.fronts.forEach((m, i) => { m.map = this.sheet(kind, i); });
    this.tags.forEach(([a, b]) => { a.visible = start; b.visible = look === 'included'; });
    /* there they lie with their heads away from you, so the back is turned to stay upright */
    this.rears.forEach((r, i) => { r.material.map = this.sheet('back', i); r.rotation.z = start ? 0 : Math.PI; });
  }

  /**
   * On a phone a raised card fills the gap between the copy above (`top`, in pixels) and the row it came from,
   * and only just overlaps that row, so the other three can still be tapped.
   */
  clear(camera: PerspectiveCamera, width: number, height: number, top: number, pitch: number) {
    const row = this.items.map((_, i) => this.box(i, false, camera, width, height));
    if (row.some((b) => !b)) return;
    const foot = Math.min(...row.map((b) => b![1])) + 0.26 * Math.max(...row.map((b) => b![3])), { w, h } = CARD, H = (h * this.size) / 2, p = this.probe, air = { grow: 2.2, up: H };
    for (let n = 0; n < 8; n++) {
      p.position.set((this.rest[1].x + this.rest[2].x) / 2, H + air.up, this.rest[1].z - H + 3.4);
      p.quaternion.setFromAxisAngle(X, -pitch * 0.82);
      p.scale.setScalar(this.size * air.grow);
      p.updateMatrixWorld(true);
      const y = [-1, 1].map((k) => { v.set(w / 2, (k * h) / 2, 0).applyMatrix4(p.matrixWorld).project(camera); return (0.5 - v.y * 0.5) * height; }), high = y[0] - y[1];
      air.up += ((y[0] - foot) * h * this.size * air.grow * Math.cos(pitch * 0.82)) / high;
      air.grow = Math.min(2.2, (air.grow * (foot - top)) / high);
    }
    this.air = air;
  }

  touch(i: number) { this.up = i; if (i >= 0) this.touched = true; }

  /**
   * `t` seconds since the heap began to fall. Cards are dealt after it lands, then lie still
   * until somebody reaches for one. Until then two of them lift an edge, once each, as a hint.
   */
  update(dt: number, t: number, sway: number, middle: number, front: number, spread: number, size: number, pitch: number, tall: boolean, small: boolean, still: boolean, gone: number) {
    this.size = size;
    this.wear(small ? 'held' : 'try');
    const { h, d } = CARD, H = (h * size) / 2;
    this.items.forEach((g, i) => {
      const x = middle + (i - 1.5) * spread, z = front + (i % 2 ? 0.35 : -0.25);
      this.rest[i] = { x, z };
      const wait = 1.45 + i * 0.13, since = t - wait;
      g.visible = since > 0 && gone < 0.99;
      if (!g.visible) return;
      /* a nudge to say these can be turned */
      const beat = (t - 4.2) % 5.2, hint = !this.touched && !still && t > 4.2 && t < 14.4 && beat < 0.75 && Math.floor((t - 4.2) / 5.2) % 4 === i ? 0.2 : 0;
      const goal = this.up === i ? 1 : hint;
      if (still) { this.at[i] = goal; this.speed[i] = 0; }
      else for (let n = 0; n < 2; n++) {
        this.speed[i] += ((goal - this.at[i]) * 74 - this.speed[i] * 13.5) * (dt / 2);
        this.at[i] += this.speed[i] * (dt / 2);
      }
      const l = this.at[i], k = Math.max(0, l);
      /* the near edge comes up first, hinged on the far one, and then the whole card floats clear */
      const swing = l * (Math.PI / 2 + PROUD + pitch * 0.82), rise = Math.min(1, k * k), grow = size * (1 + rise * (tall ? this.air.grow - 1 : 0.12));
      const lift = Math.sin(Math.min(swing, Math.PI / 2)) * H;
      const bob = still ? 0 : Math.sin(sway * 1.7) * 0.09 * rise;
      v.set(
        x + (tall ? (middle - x) * rise : 0),
        (d * size) / 2 + 0.03 + Math.sin(PROUD) * H * (1 - Math.min(1, k)) + lift + rise * (tall ? this.air.up : 1.5) + bob,
        z - H + Math.cos(Math.min(swing, Math.PI / 2)) * H + rise * (tall ? 3.4 : 3.2),
      );
      /* dealt from the visitor's side of the table */
      const u = Math.min(1, since / 0.55), e = 1 - (1 - u) ** 3, away = Math.max(1 - e, gone);
      g.position.set(v.x + away * (middle - x) * 0.7, v.y + away * 4.5, v.z + away * 21);
      qa.setFromAxisAngle(Y, YAW[i] * (1 - Math.min(1, k)) + away * (2.6 - i * 0.4));
      qb.setFromAxisAngle(X, Math.PI / 2 + PROUD - swing);
      g.quaternion.copy(qa).multiply(qb);
      g.scale.setScalar(grow);
      g.updateMatrixWorld(true);
    });
  }

  /**
   * The price scene: the same four cards, face down until the cue, then turned over one by one and
   * stood up, each exactly in the place the page keeps for it. `over` is the one being pointed at.
   */
  present(dt: number, cue: number, places: { x: number; z: number; foot: number; width: number }[], small: boolean, over: number, px: number, py: number) {
    this.wear(small ? 'small' : 'included');
    const { w, h, d } = CARD;
    this.items.forEach((g, i) => {
      const to = places[i], size = to.width / w, H = (h * size) / 2, goal = cue > 0.4 + i * 0.14 ? 1 : 0;
      if (cue < 0 || cue > 90) { this.shown[i] = goal; this.speed[i] = 0; } else for (let n = 0; n < 2; n++) {
        this.speed[i] += ((goal - this.shown[i]) * 40 - this.speed[i] * 10.2) * (dt / 2);
        this.shown[i] += this.speed[i] * (dt / 2);
      }
      this.near[i] += ((over === i && this.shown[i] > 0.97 ? 1 : 0) - this.near[i]) * (1 - Math.exp(-dt * 9));
      const l = this.shown[i], k = Math.min(1, Math.max(0, l)), n = this.near[i];
      g.visible = true;
      /* lying: its near edge on the line where it will stand. standing: upright on that line */
      g.position.set(to.x, mix(d * size * 0.5 + 0.03 + Math.sin(PROUD) * H, to.foot + H, k) + Math.sin(Math.PI * k) * H * 0.95 + n * 1.35, to.z - H * (1 - k) + Math.sin(Math.PI * k) * 1.6 + n * 1.5);
      qa.setFromAxisAngle(X, PROUD * (1 - k) - n * (0.05 + py * 0.13));
      qb.setFromAxisAngle(OVER, Math.PI * (1 - l));
      g.quaternion.copy(qa).multiply(qb);
      if (n > 0.001) g.quaternion.multiply(qa.setFromAxisAngle(Y, n * px * 0.2));
      g.scale.setScalar(size);
      g.updateMatrixWorld(true);
    });
  }

  /** the card's box on screen, in page pixels: where it lies, or where it is right now */
  box(i: number, now: boolean, camera: PerspectiveCamera, width: number, height: number): [number, number, number, number] | null {
    const g = this.items[i];
    if (!g.visible || !this.rest[i]) return null;
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (let c = 0; c < 4; c++) {
      const sx = (c & 1 ? 1 : -1) * CARD.w / 2, sy = (c & 2 ? 1 : -1) * CARD.h / 2;
      if (now) v.set(sx, sy, 0).applyMatrix4(g.matrixWorld);
      else v.set(this.rest[i].x + sx * this.size, 0.1, this.rest[i].z + sy * this.size);
      v.project(camera);
      const x = (v.x * 0.5 + 0.5) * width, y = (0.5 - v.y * 0.5) * height;
      x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
    }
    return [x0, y0, x1 - x0, y1 - y0];
  }

  dispose() { this.bin.forEach((b) => b.dispose()); }
}
