import {
  BackSide, BoxGeometry, BufferAttribute, BufferGeometry, Color, DirectionalLight, DynamicDrawUsage, Group, HemisphereLight,
  InstancedBufferAttribute, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshStandardMaterial, NeutralToneMapping, PCFShadowMap, PerspectiveCamera,
  PlaneGeometry, PMREMGenerator, PointLight, Scene, ShaderMaterial, ShadowMaterial, Texture, Vector3, WebGLRenderer,
} from 'three';
import {
  atRest, clamp, fixedFormations, hash, heap, price, priceFigure, priceView, TABLE, makeBuffers, mark, mix, N, smooth, smoother,
  type Buffers, type Cam, type Formation, type FormationId, type Look, type View,
} from './formations';
import { D, fieldX, H, LEAN, W, WEEKS, WIPE, wipeAt, STAIR } from './shape';
import { Cards } from './cards';
import { MARK_PATHS } from '@/lib/mark';
import { Daylight, markX, markY } from './logo';
import { fxAttribute, slabGeometry, slabMaterial, softenShadows } from './slab';

/** A stretch of scroll, in px, during which one formation holds the stage. */
export interface Stop {
  id: FormationId;
  start: number;
  end: number;
  bg: string;
  /** how this stop takes over from the one before */
  enter: 'fly' | 'wipe' | 'cut';
  /** for a cut: the scroll position to make it at, while the screen is covered */
  at?: number;
  /** its section brings a colour of its own, so the edge between the two scrolls by and nothing has to blend */
  own?: boolean;
  /** where the canvas lets go and leaves with the page */
  rest: number;
  /** filled in by the world: the whole stretch this scene shares with the ones it turns into */
  ride?: [from: number, to: number];
}
export interface WorldOptions { heap: Int16Array; reduced: boolean; high: boolean; intro: boolean }

const FIXED: Partial<Record<FormationId, Formation>> = fixedFormations;

export class World {
  readonly renderer: WebGLRenderer;
  private scene = new Scene();
  private camera = new PerspectiveCamera(30, 1, 2, 900);
  private key = new DirectionalLight(0xffffff, 2);
  private hemi = new HemisphereLight(0xffffff, 0xffffff, 1);
  private lamp = new PointLight(0xffd21a, 0, 22, 1.25);
  private floor: Mesh;
  private wall: Mesh;
  private toWeek = 0;
  private mesh: InstancedMesh;
  private caster: InstancedMesh;
  readonly cards: Cards;
  private day = new Daylight();
  private fx: InstancedBufferAttribute;
  private backdrop: ShaderMaterial;
  private back: Mesh;
  private cores = new Group();
  private env: Texture;

  private formations = new Map<FormationId, Formation>();
  private stops: Stop[] = [];
  private view: View = {
    aspect: 1.6, tall: false, edge: 0.91, crest: 0.62, clear: {}, since: 0, cue: -1, week: 0,
    call: { research: 0, banking: 0, venture: 0, wealth: 0 },
  };
  private calls: View['call'] = { research: 0, banking: 0, venture: 0, wealth: 0 };
  private tookOver = 0;
  private cues: Partial<Record<FormationId, number>> = {};
  /** when each scene's own clock started. It keeps running, so nothing plays again on the way back up */
  private begun: Partial<Record<FormationId, number>> = {};
  private width = 1;
  private height = 1;
  private dpr = 1;
  private dprMax = 1;
  private asked = 0;

  /* where each slab is now */
  private pos = new Float32Array(N * 3);
  private vel = new Float32Array(N * 3);
  private quat = new Float32Array(N * 4);
  private scl = new Float32Array(N).fill(1);
  private a: Buffers = makeBuffers();
  private b: Buffers = makeBuffers();
  private aKey = '';
  private bKey = '';
  private delay = new Float32Array(N);
  private drift = new Float32Array(N * 3);

  private pointer = { rawX: 0, rawY: 0, lastX: 0, lastY: 0, x: 0, y: 0, px: 0, py: 0, sx: 0, sy: 0, speed: 0, on: false, fine: false };
  private introAt = -1;
  private intro: boolean;
  private time = 0;
  /** the gentle movement of things at rest has its own clock. It runs down a few seconds after the last sign of life */
  private sway = 0;
  private awake = 0;
  private lastScroll = -1;
  /** something changed that has to be drawn, whether or not anything is moving */
  private dirty = true;
  private settled = false;
  private slow = 0;
  private crawl = 0;
  private beat = 0;
  private fast = 0;
  private frames = 0;
  private bgA = new Color();
  private bgB = new Color();
  /** background under the page right now, as css */
  css = '';
  current: { id: FormationId; p: number; next?: FormationId; m: number } = { id: 'heap', p: 0, m: 0 };

  constructor(canvas: HTMLCanvasElement, private opts: WorldOptions) {
    this.renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance', stencil: false });
    const r = this.renderer;
    r.toneMapping = NeutralToneMapping;
    r.toneMappingExposure = 0.93;
    r.setClearColor(0x000000, 0);
    softenShadows(opts.high ? 16 : 8);
    r.shadowMap.enabled = true;
    r.shadowMap.type = PCFShadowMap;
    this.intro = opts.intro && !opts.reduced;

    this.formations.set('heap', heap(opts.heap));
    this.formations.set('price', price(opts.heap));
    for (const [id, f] of Object.entries(FIXED)) this.formations.set(id as FormationId, f as Formation);

    for (let i = 0; i < N; i++) {
      this.delay[i] = hash(i, 51) * 0.42;
      this.drift[i * 3] = (hash(i, 52) - 0.5) * 9;
      this.drift[i * 3 + 1] = 2 + hash(i, 53) * 8;
      this.drift[i * 3 + 2] = (hash(i, 54) - 0.5) * 9;
    }

    const geo = slabGeometry(opts.high);
    this.fx = fxAttribute(N);
    this.fx.setUsage(DynamicDrawUsage);
    geo.setAttribute('aFx', this.fx);
    this.mesh = new InstancedMesh(geo, slabMaterial(), N);
    this.mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    this.mesh.instanceColor = new InstancedBufferAttribute(new Float32Array(N * 3), 3);
    this.mesh.instanceColor.setUsage(DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    this.mesh.receiveShadow = true;
    this.scene.add(this.mesh);

    /* plain slanted boxes stand in for the slabs when shadows are drawn: a sixth of the work, same shadow */
    const box = new BoxGeometry(W * 0.97, H * 0.97, D);
    const v = box.getAttribute('position');
    for (let i = 0; i < v.count; i++) v.setX(i, v.getX(i) + v.getY(i) * LEAN);
    this.caster = new InstancedMesh(box, new MeshBasicMaterial({ colorWrite: false, depthWrite: false }), N);
    this.caster.instanceMatrix = this.mesh.instanceMatrix;
    this.caster.frustumCulled = false;
    this.caster.castShadow = true;
    this.caster.onBeforeRender = () => { this.caster.count = 0; };
    this.caster.onBeforeShadow = () => { this.caster.count = N; };
    this.caster.onAfterRender = () => { this.caster.count = N; };
    this.scene.add(this.caster);

    /* solid blocks just behind the staircase's slabs, so no daylight shows at their rounded corners */
    const { wide: sw, deep: sd, high: sh } = STAIR, dark = new MeshStandardMaterial({ color: '#0c0f0e', roughness: 1, metalness: 0 }), pale = new MeshStandardMaterial({ color: '#8d9a93', roughness: 1, metalness: 0 });
    for (let k = 0; k < 5; k++) {
      const riser = new BoxGeometry(sw - 0.5, sh - 0.3, 0.1), tread = new BoxGeometry(sw - 0.5, 0.06, sd - 0.3), at = riser.getAttribute('position');
      for (let i = 0; i < at.count; i++) at.setX(i, at.getX(i) + (at.getY(i) + (k + 0.5) * sh) * LEAN);
      const a = new Mesh(riser, dark), t = new Mesh(tread, pale);
      a.position.set(0, (k + 0.5) * sh, -k * sd - 0.12);
      t.position.set((k + 1) * sh * LEAN, (k + 1) * sh - 0.2, -(k + 0.5) * sd);
      this.cores.add(a, t);
    }
    this.cores.visible = false;
    this.scene.add(this.cores);
    this.cards = new Cards(Math.min(8, r.capabilities.getMaxAnisotropy()));
    this.scene.add(...this.cards.items);
    this.scene.add(this.day.group);

    this.floor = new Mesh(new PlaneGeometry(400, 400), new ShadowMaterial({ color: 0x0b1512, opacity: 0.3 }));
    this.floor.rotation.x = -Math.PI / 2;
    this.floor.receiveShadow = true;
    this.floor.renderOrder = -1;
    this.scene.add(this.floor);

    /* the page itself, a little way behind things that stand up facing you */
    this.wall = new Mesh(this.floor.geometry, new ShadowMaterial({ color: 0x0b1512, opacity: 0 }));
    this.wall.receiveShadow = true;
    this.wall.renderOrder = -1;
    this.wall.visible = false;
    this.scene.add(this.wall);

    this.key.castShadow = true;
    this.key.shadow.mapSize.setScalar(opts.high ? 2048 : 1024);
    this.key.shadow.bias = -0.0006;
    this.key.shadow.normalBias = 0.04;
    this.key.shadow.radius = opts.high ? 9 : 5;
    this.scene.add(this.key, this.key.target, this.hemi, this.lamp);

    this.backdrop = backdropMaterial();
    const tri = new BufferGeometry();
    tri.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    this.back = new Mesh(tri, this.backdrop);
    this.back.frustumCulled = false;
    this.back.renderOrder = -10;
    this.scene.add(this.back);

    this.env = studio(r);
    this.scene.environment = this.env;

  }

  /** build every shader ahead of time, off the main thread where the browser can, so no scene stutters the first time it is seen */
  async compile() {
    this.camera.position.set(0, 10, 60);
    this.day.group.visible = this.wall.visible = true;
    await this.renderer.compileAsync(this.scene, this.camera);
    this.day.group.visible = this.wall.visible = false;
  }

  private get(id: FormationId): Formation {
    let f = this.formations.get(id);
    if (!f && id === 'mark') { f = mark(sampleMark()); this.formations.set(id, f); }
    return f ?? this.formations.get('heap')!;
  }

  /** the logo and the price take a moment to cut into slabs; do it while nobody is waiting, a piece at a time */
  warm() {
    this.get('mark');
    window.setTimeout(() => priceFigure(this.view.tall), 250);
    if (this.view.tall) for (let i = 0; i < 4; i++) window.setTimeout(() => { if (this.stops.length) this.renderer.initTexture(this.cards.prepare(i)); }, 500 + i * 180);
  }

  setStops(stops: Stop[]) {
    this.stops = stops;
    this.aKey = this.bKey = '';
    /* scenes that turn into one another share one ride; a cut starts a new one */
    let first = 0;
    stops.forEach((s, i) => {
      if (i && (s.enter === 'cut' || this.opts.reduced)) first = i;
      for (let k = first; k <= i; k++) stops[k].ride = [stops[first].start, s.rest];
    });
  }
  /**
   * The stretch of page the canvas belongs to right now, in scroll positions. The page sticks the canvas
   * to it, so the browser itself moves the 3D in, holds it and moves it out, in step with the copy.
   */
  ride: [from: number, to: number] = [0, 0];
  /** how far down the screen the canvas sits because of that, in pixels */
  offset = 0;

  resize(w: number, h: number, dpr: number, tall: boolean) {
    if (w === this.width && h === this.height && dpr === this.asked && tall === this.view.tall) return;
    this.width = w; this.height = h;
    this.view = { ...this.view, aspect: w / h, tall, edge: 1 - (2 * Math.min(84, Math.max(20, w * 0.044))) / w };
    if (this.asked !== dpr) { this.asked = this.dprMax = dpr; this.dpr = this.opts.high ? dpr : Math.min(1, dpr); }
    this.renderer.setPixelRatio(this.dpr);
    this.renderer.setSize(w, h, false);
    this.aKey = this.bKey = '';
  }

  /** tell the world where the copy is, so nothing important hides behind it */
  setClear(clear: View['clear']) { this.view = { ...this.view, clear }; this.dirty = true; }
  /** a card was picked up or put down. `top` is where the copy above the cards ends, for phones */
  touch(i: number, top = 0) {
    if (i >= 0 && this.view.tall) this.cards.clear(this.camera, this.width, this.height, top, TABLE.pitch);
    this.cards.touch(i);
    this.dirty = true;
  }
  /** the visitor made a call; the slabs answer over the next second or two */
  setCalls(calls: View['call']) { if (calls !== this.calls) { this.calls = calls; this.dirty = true; } }
  /** where the page has laid out the price, in pixels from the top of that scene */
  setFigure(figure: View['figure']) { this.view = { ...this.view, figure }; }
  /** where the page has laid out the shelves and the board, in pixels */
  setShelf(shelf: View['shelf']) { this.view = { ...this.view, shelf }; }
  setBoard(board: View['board']) { this.view = { ...this.view, board }; }
  /** the week the board should show; it gets there in its own time */
  setWeek(week: number) { if (week !== this.toWeek) { this.toWeek = week; this.dirty = true; } }
  get week() { return this.view.week; }
  /** where the page wants the lecture hall, top and bottom, as fractions of the canvas */
  setHall(hall: View['hall']) { this.view = { ...this.view, hall }; }
  /** tell a scene that waits for it that its moment has come, or put it back */
  cue(id: FormationId, on: boolean) {
    if (on === (this.cues[id] !== undefined)) return;
    this.dirty = true;
    if (!on) { delete this.cues[id]; return; }
    /* somebody who opened the page right here has already read it, so don't take it apart */
    const late = this.time < 0.6;
    this.cues[id] = late ? -Infinity : this.time;
    if (late) this.settled = false;
  }
  private sinceOf(id: FormationId) { const at = this.begun[id]; return this.opts.reduced ? 99 : at === undefined ? 0 : this.time - at; }
  /** something opaque fills the screen. The mark is worth seeing twice, so when it comes back it is built again */
  covered() { delete this.begun.mark; }
  private cueOf(id: FormationId) { const at = this.cues[id]; return this.opts.reduced ? 99 : at === undefined ? -1 : Math.min(99, this.time - at); }
  setCrest(v: number) { if (Math.abs(v - this.view.crest) > 0.001) this.view = { ...this.view, crest: v }; }

  /** a card's box in pixels from the canvas's own corner: where it lies, or where it is now */
  cardBox(i: number, now: boolean) { return this.cards.box(i, now, this.camera, this.width, this.height); }
  private deal(dt: number, first: boolean) {
    const fig = this.view.figure, laid = this.current.id === 'price' ? priceView(this.view) : null;
    if (fig && laid) {
      const P = this.pointer, x = (P.x * 0.5 + 0.5) * this.width, y = (0.5 - P.y * 0.5) * this.height;
      const over = P.on && P.fine ? fig.cards.findIndex(([a, b, w, h]) => x > a && x < a + w && y > b && y < b + h) : -1, r = fig.cards[over];
      this.cards.present(dt, this.view.cue, laid.cards, this.view.tall, over, r ? ((x - r[0]) / r[2]) * 2 - 1 : 0, r ? 1 - ((y - r[1]) / r[3]) * 2 : 0);
      return;
    }
    if (!(first && this.current.id === 'heap')) { this.cards.items.forEach((g) => { g.visible = false; }); return; }
    const t = this.introAt >= 0 ? this.time - this.introAt : this.time + 9, on = this.view.tall ? TABLE.tall : TABLE.wide;
    /* as the pile gets up to go, the cards are swept off the table */
    /* a card held up in a small window is small too, and its usual print would drop below 12px. This goes by the window,
       because the card itself moves a little with the pointer */
    const small = this.view.tall || Math.min(this.width / 1.6, this.height) < 735;
    this.cards.update(dt, t, this.sway, on.middle, on.front, on.spread, on.size, TABLE.pitch, this.view.tall, small, this.opts.reduced, smooth(clamp(this.current.m * 2.4)));
    const print = this.cards.fresh.shift();
    if (print) this.renderer.initTexture(print);
  }

  /** the middle of a slab's upper face, right now */
  face(i: number): [number, number, number] { const k = i * 3; return [this.pos[k], this.pos[k + 1] + (D / 2) * this.scl[i], this.pos[k + 2]]; }

  /** a point in the world, as page pixels on screen */
  project(x: number, y: number, z: number, out: { x: number; y: number; ahead: boolean }) {
    tmp.set(x, y, z).project(this.camera);
    out.x = (tmp.x * 0.5 + 0.5) * this.width;
    out.y = (0.5 - tmp.y * 0.5) * this.height;
    out.ahead = tmp.z < 1;
    return out;
  }

  point(x: number, y: number, fine = false) {
    const p = this.pointer;
    p.fine = fine; p.rawX = x; p.rawY = y;
    if (!p.on) { p.on = true; this.follow(); p.px = p.x; p.py = p.y; }
  }
  /** the pointer stays still on the screen while the canvas moves under it */
  private follow() {
    const p = this.pointer;
    p.x = (p.rawX / this.width) * 2 - 1;
    p.y = 1 - ((p.rawY - this.offset) / this.height) * 2;
  }
  unpoint() { this.pointer.on = false; }

  /** one frame: scroll position in px, seconds since the last frame */
  frame(scroll: number, dt: number) {
    if (!this.stops.length) return;
    /* before drawing: a change of resolution clears the canvas, and this frame has to fill it again */
    const P0 = this.pointer, moved = Math.abs(scroll - this.lastScroll) > 0.3 || P0.rawX !== P0.lastX || P0.rawY !== P0.lastY;
    this.lastScroll = scroll; P0.lastX = P0.rawX; P0.lastY = P0.rawY;
    this.awake = moved || this.dirty ? 4.5 : this.awake - dt;
    this.dirty = false;
    /* everything has long come to rest: leave the last picture up and give the battery a rest too */
    if (this.awake < -3 && (this.time > 18 || this.opts.reduced) && atRest(this.current.id, this.view.cue) && this.view.since > 8) return;
    this.pace(dt);
    dt = Math.min(dt, 1 / 24);
    this.time += this.opts.reduced ? 0 : dt;
    this.sway += this.opts.reduced ? 0 : dt * smooth(clamp(this.awake / 1.5));

    /* which stop, and how far into the next */
    const S = this.stops;
    let k = 0;
    while (k < S.length - 1 && scroll >= S[k + 1].start) k++;
    const here = S[k], next = S[k + 1];
    let p = here.end > here.start ? (scroll - here.start) / (here.end - here.start) : 0;
    p = p < 0 ? 0 : p > 1 ? 1 : p;
    let m = 0;
    if (next && scroll > here.end) m = Math.min(1, (scroll - here.end) / Math.max(1, next.start - here.end));

    let fa = this.get(here.id), pa = p, fb: Formation | undefined, wipe = -1, jump = false;
    let bg = here.bg, bgNext = here.bg, bgMix = 0;
    this.ride = here.ride ?? [here.start, here.rest];
    if (next && m > 0) {
      const cut = next.enter === 'cut' || this.opts.reduced;
      if (cut) {
        /* made while something opaque fills the screen */
        if (scroll > (next.at ?? (here.end + next.start) / 2)) { fa = this.get(next.id); pa = 0; bg = next.bg; bgNext = next.bg; this.ride = next.ride ?? [next.start, next.rest]; }
        m = 0;
      } else {
        fb = this.get(next.id);
        bgNext = next.bg;
        if (next.enter === 'wipe') wipe = m; else bgMix = next.own ? 0 : here.own ? 1 : smooth(Math.min(1, m * 1.5));
      }
    }
    this.offset = scroll < this.ride[0] ? this.ride[0] - scroll : scroll > this.ride[1] ? this.ride[1] - scroll : 0;
    this.follow();
    if (this.current.id !== fa.id) {
      jump = this.settled && this.current.next !== fa.id;
      this.tookOver = this.time;
    }
    /* a scene's clock starts as its words arrive, halfway through the change */
    if (this.begun[fa.id] === undefined) this.begun[fa.id] = this.time;
    if (fb && m > 0.5 && this.begun[fb.id] === undefined) this.begun[fb.id] = this.time;
    /* the mark waits until enough of it is on screen to be worth watching. Once begun it stays, on the way back up too */
    if (fa.id === 'mark' && this.offset > 0.4 * this.height && this.sinceOf('mark') < 0.2) this.begun.mark = this.time;
    this.view.since = this.sinceOf(fa.id);
    this.view.cue = this.cueOf(fa.id);
    for (const k of ['research', 'banking', 'venture', 'wealth'] as const) {
      const v = this.view.call, to = this.calls[k];
      /* changing your mind passes back through the middle */
      const step = dt * (this.opts.reduced ? 99 : 0.95), d = to - v[k];
      v[k] = Math.abs(d) <= step ? to : v[k] + Math.sign(d) * step;
    }
    /* the board plays forward at a steady pace and catches up with a finger quickly */
    const lag = this.toWeek - this.view.week;
    this.view.week = this.opts.reduced ? this.toWeek : Math.abs(lag) < 0.01 ? this.toWeek : this.view.week + lag * (1 - Math.exp(-dt * 11));
    if (Math.abs(lag) > 0.01) this.awake = Math.max(this.awake, 1);
    this.current = { id: fa.id, p: pa, next: fb?.id, m };

    /* targets */
    const aKey = `${fa.id}:${pa.toFixed(5)}`;
    if (fa.live || aKey !== this.aKey) { fa.write(this.a, pa, this.sway, this.view); this.aKey = aKey; }
    /* the scene on its way in goes by its own clock */
    const ahead = fb ? { ...this.view, since: this.sinceOf(fb.id), cue: this.cueOf(fb.id) } : this.view;
    if (fb) {
      const bKey = `${fb.id}:0`;
      if (fb.live || bKey !== this.bKey) { fb.write(this.b, 0, this.sway, ahead); this.bKey = bKey; }
    }

    const la = fa.look(pa, this.view), lb = fb?.look(0, ahead);
    this.move(la, lb, m, dt, jump || !this.settled, !!fb, fa.id === 'board' && fb?.id === 'field');
    this.settled = true;

    /* camera, lights, backdrop */
    const ca = fa.camera(pa, this.view);
    const cam = fb ? blendCam(ca, fb.camera(0, ahead), smoother(m)) : ca;
    this.aim(cam, dt);
    this.light(la, lb, smooth(m));
    this.bgA.set(bg); this.bgB.set(bgNext);
    const u = this.backdrop.uniforms;
    toUniform(u.uA.value, bg); toUniform(u.uB.value, bgNext);
    u.uMix.value = bgMix;
    u.uWipe.value = wipe;
    u.uAspect.value = this.view.aspect;
    u.uEdge.value = wipeAt(Math.max(0, wipe), this.view.aspect);
    /* plain colours come from the page itself, so copy can sit behind the slabs; only wipes are painted here */
    this.back.visible = wipe >= 0;
    this.hemi.groundColor.copy(this.bgA).lerp(this.bgB, wipe >= 0 ? m : bgMix);
    this.css = mixCss(bg, bgNext, wipe >= 0 ? (m > 0.5 ? 1 : 0) : bgMix);

    this.deal(dt, k === 0);
    this.cores.visible = fa.id === 'stairs' && !fb && this.time - this.tookOver > 0.5;
    const end = fa.id === 'mark';
    this.day.group.visible = end;
    if (end) this.day.update(this.view.since, this.view.tall);

    if (this.halfShadows && this.frames % 3 === 0) this.renderer.shadowMap.needsUpdate = true;
    this.renderer.render(this.scene, this.camera);
  }

  private move(la: Look, lb: Look | undefined, m: number, dt: number, snap: boolean, blending: boolean, tips: boolean) {
    const { pos, vel, quat, scl, a, b, delay, drift } = this;
    const mat = this.mesh.instanceMatrix.array as Float32Array;
    const col = this.mesh.instanceColor!.array as Float32Array;
    const fx = this.fx.array as Float32Array;
    const grip = lb ? mix(la.grip, lb.grip, m) : la.grip;
    const damp = 2 * Math.sqrt(grip) * 0.92;
    const turn = 1 - Math.exp(-dt * Math.sqrt(grip) * 1.15);
    const hd = dt / 2;

    /* the opening fall */
    let introT = -1;
    if (this.intro && this.current.id === 'heap') {
      if (this.introAt < 0) this.introAt = this.time;
      introT = this.time - this.introAt;
      if (introT > 2.6 || this.current.m > 0.02) { this.intro = false; introT = -1; }
    }

    /* pointer digs through the heap */
    const P = this.pointer;
    P.speed += (Math.min(1, Math.hypot(P.x - P.px, P.y - P.py) * 12) - P.speed) * Math.min(1, dt * 14);
    P.px = P.x; P.py = P.y;
    const dig = P.on && this.cards.up < 0 && (this.current.id === 'heap' || (this.current.id === 'price' && this.view.cue > 2.4)) && !blending && introT < 0 && P.speed > 0.02;
    let hx = 0, hy = 0, hz = 0;
    if (dig) {
      tmp.set(P.x, P.y, 0.5).unproject(this.camera).sub(this.camera.position).normalize();
      const reach = (1.2 - this.camera.position.z) / tmp.z;
      hx = this.camera.position.x + tmp.x * reach; hy = this.camera.position.y + tmp.y * reach; hz = 1.2;
    }
    /* in the lecture hall, hands go up near the pointer (or wherever a finger passes) */
    const asking = this.current.id === 'crowd' && !blending && P.on && this.view.cue > 1.5 ? (P.fine ? 1 : Math.min(1, P.speed * 2.5)) : 0;
    /* and the shelves give way a little under it */
    const press = this.current.id === 'shelves' && !blending && P.on ? (P.fine ? 1 : Math.min(1, P.speed * 2.5)) : 0;
    const e = seen.multiplyMatrices(this.camera.projectionMatrix, this.camera.matrixWorldInverse).elements;

    for (let i = 0; i < N; i++) {
      const i3 = i * 3, i4 = i * 4;
      let tx = a.pos[i3], ty = a.pos[i3 + 1], tz = a.pos[i3 + 2];
      let qx = a.quat[i4], qy = a.quat[i4 + 1], qz = a.quat[i4 + 2], qw = a.quat[i4 + 3];
      let ts = a.scl[i], sky = a.fx[i3], glow = a.fx[i3 + 1], pack = a.fx[i3 + 2];
      let cr = a.col[i3], cg = a.col[i3 + 1], cb = a.col[i3 + 2];

      if (asking > 0.02 || press > 0.02) {
        const w = e[3] * tx + e[7] * ty + e[11] * tz + e[15];
        const dx = ((e[0] * tx + e[4] * ty + e[8] * tz + e[12]) / w - P.x) * this.view.aspect, dy = (e[1] * tx + e[5] * ty + e[9] * tz + e[13]) / w - P.y;
        const near = 1 - Math.sqrt(dx * dx + dy * dy) / 0.26;
        if (near > 0 && press) tz -= near * near * 2.4 * press;
        else if (near > 0) { ty += near * (2.6 + Math.sin(this.sway * 9 + drift[i3] * 3) * 0.7) * asking; glow += near * 0.3 * asking; }
      }

      if (blending) {
        /* most scenes fly apart and together again. The board tips over in one piece, its foot first */
        const wait = tips ? ((i / WEEKS) | 0) * 0.0062 + delay[i] * 0.16 : delay[i], raw = (m - wait) / (tips ? 0.66 : 0.58), t = raw <= 0 ? 0 : raw >= 1 ? 1 : raw * raw * raw * (raw * (raw * 6 - 15) + 10);
        if (t > 0) {
          const lift = 4 * t * (1 - t) * (tips ? 0.1 : 1);
          tx += (b.pos[i3] - tx) * t + drift[i3] * lift;
          ty += (b.pos[i3 + 1] - ty) * t + drift[i3 + 1] * lift;
          tz += (b.pos[i3 + 2] - tz) * t + drift[i3 + 2] * lift;
          const bx = b.quat[i4], by = b.quat[i4 + 1], bz = b.quat[i4 + 2], bw = b.quat[i4 + 3];
          const s = qx * bx + qy * by + qz * bz + qw * bw < 0 ? -t : t, u = 1 - t;
          qx = qx * u + bx * s; qy = qy * u + by * s; qz = qz * u + bz * s; qw = qw * u + bw * s;
          /* a slow roll while in the air */
          qx += drift[i3] * 0.07 * lift; qz += drift[i3 + 2] * 0.07 * lift;
          ts += (b.scl[i] - ts) * t;
          cr += (b.col[i3] - cr) * t; cg += (b.col[i3 + 1] - cg) * t; cb += (b.col[i3 + 2] - cb) * t;
          sky += (b.fx[i3] - sky) * t; glow += (b.fx[i3 + 1] - glow) * t; pack += (b.fx[i3 + 2] - pack) * t;
        }
        const l = 1 / Math.sqrt(qx * qx + qy * qy + qz * qz + qw * qw);
        qx *= l; qy *= l; qz *= l; qw *= l;
      }

      if (introT >= 0) {
        /* phones get a shorter shower: there the words are right underneath it */
        const wait = hash(i, 61) * (this.view.tall ? 0.26 : 0.62) + ty * (this.view.tall ? 0.03 : 0.08), from = 21 + hash(i, 62) * 7;
        const since = introT - wait, land = Math.sqrt((2 * from) / 74);
        let y = ty + from, turned = 0;
        if (since > 0) {
          if (since < land) { y = ty + from - 37 * since * since; turned = since / land; turned *= turned * turned; }
          else {
            const after = since - land;
            y = ty + Math.abs(Math.sin(after * 13)) * Math.exp(-after * 8.5) * (0.12 + hash(i, 63) * 0.5);
            turned = 1;
          }
        }
        const g = hash(i, 64) * 6.283, s = Math.sin(1.2), rx = Math.cos(g) * s, rz = Math.sin(g) * s, rw = Math.cos(1.2);
        const w = 1 - turned;
        qx = qx * turned + rx * w; qy = qy * turned; qz = qz * turned + rz * w; qw = qw * turned + rw * w;
        const l = 1 / Math.sqrt(qx * qx + qy * qy + qz * qz + qw * qw);
        pos[i3] = tx; pos[i3 + 1] = y; pos[i3 + 2] = tz;
        quat[i4] = qx * l; quat[i4 + 1] = qy * l; quat[i4 + 2] = qz * l; quat[i4 + 3] = qw * l;
        scl[i] = ts;
        vel[i3] = vel[i3 + 1] = vel[i3 + 2] = 0;
        sky = sky + (1 - sky) * (1 - turned) * 0.7;
      } else if (snap) {
        pos[i3] = tx; pos[i3 + 1] = ty; pos[i3 + 2] = tz;
        quat[i4] = qx; quat[i4 + 1] = qy; quat[i4 + 2] = qz; quat[i4 + 3] = qw;
        scl[i] = ts;
        vel[i3] = vel[i3 + 1] = vel[i3 + 2] = 0;
      } else {
        let x = pos[i3], y = pos[i3 + 1], z = pos[i3 + 2], vx = vel[i3], vy = vel[i3 + 1], vz = vel[i3 + 2];
        if (dig) {
          const dx = x - hx, dy = y - hy, dz = z - hz, d2 = dx * dx + dy * dy + dz * dz;
          if (d2 < 11) {
            const d = Math.sqrt(d2) + 0.001, f = (1 - d / 3.32) * P.speed * 190 * dt;
            vx += (dx / d) * f; vy += (Math.abs(dy / d) * 0.6 + 0.55) * f; vz += (dz / d + 0.25) * f;
            const spin = f * 0.05;
            quat[i4] += drift[i3] * spin * 0.12; quat[i4 + 2] += drift[i3 + 2] * spin * 0.12;
          }
        }
        /* two half steps keep stiff springs steady at 30 fps */
        for (let h = 0; h < 2; h++) {
          vx += ((tx - x) * grip - vx * damp) * hd; vy += ((ty - y) * grip - vy * damp) * hd; vz += ((tz - z) * grip - vz * damp) * hd;
          x += vx * hd; y += vy * hd; z += vz * hd;
        }
        pos[i3] = x; pos[i3 + 1] = y; pos[i3 + 2] = z; vel[i3] = vx; vel[i3 + 1] = vy; vel[i3 + 2] = vz;
        const ax = quat[i4], ay = quat[i4 + 1], az = quat[i4 + 2], aw = quat[i4 + 3];
        const s = ax * qx + ay * qy + az * qz + aw * qw < 0 ? -turn : turn, u = 1 - turn;
        const nx = ax * u + qx * s, ny = ay * u + qy * s, nz = az * u + qz * s, nw = aw * u + qw * s;
        const l = 1 / Math.sqrt(nx * nx + ny * ny + nz * nz + nw * nw);
        quat[i4] = nx * l; quat[i4 + 1] = ny * l; quat[i4 + 2] = nz * l; quat[i4 + 3] = nw * l;
        scl[i] += (ts - scl[i]) * turn;
      }

      /* matrix from position, rotation, scale */
      const o = i * 16, x = quat[i4], y = quat[i4 + 1], z = quat[i4 + 2], w = quat[i4 + 3], s = scl[i];
      const x2 = x + x, y2 = y + y, z2 = z + z, xx = x * x2, xy = x * y2, xz = x * z2, yy = y * y2, yz = y * z2, zz = z * z2;
      const wx = w * x2, wy = w * y2, wz = w * z2;
      mat[o] = (1 - yy - zz) * s; mat[o + 1] = (xy + wz) * s; mat[o + 2] = (xz - wy) * s; mat[o + 3] = 0;
      mat[o + 4] = (xy - wz) * s; mat[o + 5] = (1 - xx - zz) * s; mat[o + 6] = (yz + wx) * s; mat[o + 7] = 0;
      mat[o + 8] = (xz + wy) * s; mat[o + 9] = (yz - wx) * s; mat[o + 10] = (1 - xx - yy) * s; mat[o + 11] = 0;
      mat[o + 12] = pos[i3]; mat[o + 13] = pos[i3 + 1]; mat[o + 14] = pos[i3 + 2]; mat[o + 15] = 1;
      col[i3] = cr; col[i3 + 1] = cg; col[i3 + 2] = cb;
      fx[i3] = sky; fx[i3 + 1] = glow; fx[i3 + 2] = pack;
    }
    this.mesh.instanceMatrix.needsUpdate = true;
    this.mesh.instanceColor!.needsUpdate = true;
    this.fx.needsUpdate = true;
  }

  private aim(c: Cam, dt: number) {
    const cam = this.camera, P = this.pointer, ease = 1 - Math.exp(-dt * 3);
    P.sx += ((P.on ? P.x : 0) - P.sx) * ease;
    P.sy += ((P.on ? P.y : 0) - P.sy) * ease;
    const far = Math.hypot(c.p[0] - c.t[0], c.p[1] - c.t[1], c.p[2] - c.t[2]) * (c.fixed ? 0 : 0.022);
    cam.position.set(c.p[0] + P.sx * far, c.p[1] + P.sy * far * 0.6, c.p[2]);
    cam.fov = c.fov;
    cam.aspect = this.view.aspect;
    cam.lookAt(c.t[0], c.t[1], c.t[2]);
    cam.updateProjectionMatrix();
    /* slide the picture sideways without bending it, so copy can sit beside the subject */
    cam.projectionMatrix.elements[8] -= c.shift[0];
    cam.projectionMatrix.elements[9] -= c.shift[1];
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
  }

  private light(a: Look, b: Look | undefined, m: number) {
    const v = (k: 'key' | 'room' | 'floor' | 'lamp') => (b ? mix(a[k], b[k], m) : a[k]);
    const bx = (n: number) => (b ? mix(a.box[n], b.box[n], m) : a.box[n]);
    const x = bx(0), y = bx(1), z = bx(2), s = bx(3), room = v('room');
    this.key.intensity = v('key');
    this.key.position.set(x + s * (b ? mix(a.side ?? -0.62, b.side ?? -0.62, m) : a.side ?? -0.62), y + s * (b ? mix(a.rise ?? 1.5, b.rise ?? 1.5, m) : a.rise ?? 1.5), z + s * 0.95);
    this.key.target.position.set(x, y, z);
    const cam = this.key.shadow.camera;
    if (Math.abs(cam.right - s * 1.12) > 0.01) {
      cam.left = -s * 1.12; cam.right = s * 1.12; cam.top = s * 1.12; cam.bottom = -s * 1.12;
      cam.near = 0.5; cam.far = s * 4;
      cam.updateProjectionMatrix();
    }
    this.scene.environmentIntensity = room * 0.5;
    this.hemi.intensity = room * 0.62;
    const f = v('floor');
    (this.floor.material as ShadowMaterial).opacity = f;
    this.floor.visible = f > 0.01;
    /* one scene's wall fades out before the next one's fades in, so it never slides */
    const wall = b ? (m < 0.5 ? a.wall : b.wall) : a.wall, seen = !wall ? 0 : wall[0] * (b && a.wall !== b.wall ? Math.abs(1 - 2 * m) : 1);
    (this.wall.material as ShadowMaterial).opacity = seen;
    this.wall.visible = seen > 0.005;
    if (wall) this.wall.position.set(x, y, -wall[1]);
    const lamp = v('lamp');
    this.lamp.intensity = lamp * 34;
    this.lamp.position.set(fieldX(1, 0), 0.92, 0.1);
  }

  /**
   * How long this screen takes per frame when no 3D is drawn. Battery savers hold it to 30 a second,
   * which is not the slabs' doing and no reason to draw them worse.
   */
  setBeat(beat: number) {
    if (Math.abs(beat - this.beat) < 0.005) return;
    this.beat = beat;
    this.slow = this.crawl = 0;
    this.dprMax = this.asked;
  }

  /** phones start soft and sharpen if they keep up; anything that falls behind gives up detail, then motion */
  private pace(dt: number) {
    /* under ten frames a second is not a slow start, it is a stuck page: give up in seconds, not in frames */
    this.stuck = dt >= 0.099 ? this.stuck + dt : Math.max(0, this.stuck - dt * 2);
    if (this.stuck > 1.5) { this.tired = true; return; }
    if (++this.frames < 45) return;
    /* a hiccup is forgiven: after ten good seconds try full sharpness again, and wait twice as long each time that fails */
    if (this.slow > 0) this.good = 0;
    else if (this.dprMax < this.asked && (this.good += dt) > this.patience) { this.good = 0; this.patience *= 2; this.dprMax = this.asked; }
    if (dt > Math.max(1 / 42, this.beat * 1.3)) { this.slow++; this.fast = 0; } else { this.fast++; if (this.slow > 0) this.slow -= 0.4; }
    /* a steady 30 is still good to watch, so only a real crawl loses the 3D */
    const least = this.dpr <= 0.8 && this.halfShadows;
    this.crawl = Math.max(0, this.crawl + (least && dt > Math.max(1 / 23, this.beat * 1.3) ? 1 : -0.5));
    if (this.crawl > 45) this.tired = true;
    if (this.slow > 24) {
      this.slow = 0;
      if (this.dpr > 0.8) { this.dpr = Math.max(0.8, this.dpr * 0.82); this.dprMax = Math.min(this.dprMax, this.dpr * 1.05); this.applyDpr(); }
      else if (!this.halfShadows) { this.renderer.shadowMap.autoUpdate = false; this.renderer.shadowMap.needsUpdate = true; this.halfShadows = true; }
    } else if (this.fast > 70 && this.dpr < this.dprMax * 0.99) { this.dpr = Math.min(this.dprMax, this.dpr + 0.25); this.fast = 0; this.applyDpr(); }
  }
  /** true once this device has shown it cannot keep up even at the lowest setting */
  tired = false;
  private stuck = 0;
  private good = 0;
  private patience = 10;
  private halfShadows = false;
  private applyDpr() {
    this.renderer.setPixelRatio(this.dpr);
    this.renderer.setSize(this.width, this.height, false);
  }

  dispose() {
    this.cores.traverse((o) => { const m = o as Mesh; m.geometry?.dispose(); (m.material as MeshStandardMaterial | undefined)?.dispose(); });
    this.mesh.geometry.dispose();
    this.caster.geometry.dispose();
    this.caster.dispose();
    (this.mesh.material as MeshBasicMaterial).dispose();
    this.floor.geometry.dispose();
    (this.floor.material as ShadowMaterial).dispose();
    (this.wall.material as ShadowMaterial).dispose();
    this.day.dispose();
    this.cards.dispose();
    this.backdrop.dispose();
    this.env.dispose();
    this.mesh.dispose();
    this.renderer.dispose();
  }
}

/* ---------- helpers ---------- */
const tmp = new Vector3(), seen = new Matrix4();

function blendCam(a: Cam, b: Cam, t: number): Cam {
  const v = (x: number[], y: number[]) => x.map((n, i) => mix(n, y[i], t)) as [number, number, number];
  return { p: v(a.p, b.p), t: v(a.t, b.t), fov: mix(a.fov, b.fov, t), shift: [mix(a.shift[0], b.shift[0], t), mix(a.shift[1], b.shift[1], t)] };
}

const hexCache = new Map<string, [number, number, number]>();
function hex3(h: string): [number, number, number] {
  let c = hexCache.get(h);
  if (!c) { const n = parseInt(h.slice(1), 16); c = [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; hexCache.set(h, c); }
  return c;
}
function toUniform(v: Vector3, h: string) { const c = hex3(h); v.set(c[0], c[1], c[2]); }
function mixCss(a: string, b: string, t: number) {
  if (t <= 0 || a === b) return a;
  if (t >= 1) return b;
  const x = hex3(a), y = hex3(b);
  return `rgb(${x.map((n, i) => Math.round(mix(n, y[i], t) * 255)).join(' ')})`;
}

/**
 * Flat colour behind everything. On a wipe, the next colour enters along the logo's
 * lean, led by three thin bars: the 4Decades mark crossing the screen.
 */
function backdropMaterial() {
  return new ShaderMaterial({
    depthTest: false, depthWrite: false, toneMapped: false,
    uniforms: {
      uA: { value: new Vector3() }, uB: { value: new Vector3() },
      uMix: { value: 0 }, uWipe: { value: -1 }, uEdge: { value: 0 }, uAspect: { value: 1.6 },
    },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 1.0, 1.0); }',
    fragmentShader: `
      varying vec2 vUv;
      uniform vec3 uA, uB; uniform float uMix, uWipe, uEdge, uAspect;
      void main(){
        vec3 c = mix(uA, uB, uMix);
        if (uWipe >= 0.0) {
          float lean = ${LEAN.toFixed(4)};
          float x = vUv.x * uAspect - (vUv.y - 0.5) * lean;
          float w = ${WIPE.bar.toFixed(4)}, g = ${WIPE.gap.toFixed(4)}, d = x - uEdge;
          c = d > 0.0 ? uB : uA;
          float k = d + 3.0 * (w + g);
          if (d < 0.0 && k > 0.0) {
            float n = floor(k / (w + g)), f = k - n * (w + g);
            if (f < w) c = n < 0.5 ? vec3(0.0, 0.8, 0.91) : n < 1.5 ? vec3(0.612, 0.714, 0.682) : vec3(0.055);
          }
        }
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
}

/** a photo studio: grey room, one big softbox overhead, a tall strip each side */
function studio(r: WebGLRenderer): Texture {
  const s = new Scene();
  const panel = (w: number, h: number, d: number, x: number, y: number, z: number, k: number) => {
    const m = new MeshBasicMaterial(); m.color.setScalar(k);
    const p = new Mesh(new BoxGeometry(w, h, d), m); p.position.set(x, y, z); s.add(p);
  };
  const room = new MeshBasicMaterial({ side: BackSide }); room.color.setScalar(0.62);
  s.add(new Mesh(new BoxGeometry(40, 26, 40), room));
  panel(17, 0.2, 15, -3, 12.6, 2, 7);
  panel(0.2, 17, 7, -19.6, 1, 5, 6);
  panel(0.2, 15, 4, 19.6, 1, 0, 3.4);
  panel(16, 7, 0.2, 2, 3, 19.6, 1.6);
  panel(40, 0.2, 40, 0, -12.8, 0, 0.42);
  const g = new PMREMGenerator(r);
  const t = g.fromScene(s, 0.035).texture;
  g.dispose();
  return t;
}

/** cut the real logo paths into about 2,080 slanted cells, at the size the solid mark will be */
function sampleMark(): Float32Array {
  const ctx = document.createElement('canvas').getContext('2d')!;
  const paths = MARK_PATHS.map((d) => new Path2D(d));
  const fill = (s: number) => {
    const out: number[] = [], px = s * W, py = s * H;
    for (let y = py / 2; y < 252; y += py) {
      const off = ((252 - y) * LEAN) % px;
      for (let x = off - px; x < 400; x += px) {
        for (let k = 0; k < 4; k++) if (ctx.isPointInPath(paths[k], x, y)) { out.push(markX(x), markY(y), k); break; }
      }
    }
    return out;
  };
  /* the answer for this mark and 2,080 slabs; searched for only if either ever changes */
  const known = fill(4.671), count = known.length / 3;
  if (count <= N && count > N - 80) return new Float32Array(known);
  let lo = 2.5, hi = 9, best = fill(hi);
  for (let n = 0; n < 16; n++) {
    const s = (lo + hi) / 2, c = fill(s);
    if (c.length / 3 > N) lo = s; else { hi = s; best = c; }
  }
  return new Float32Array(best);
}
