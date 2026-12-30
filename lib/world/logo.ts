import {
  BufferGeometry, Color, DoubleSide, ExtrudeGeometry, Group, Mesh, MeshBasicMaterial, ShaderMaterial, Shape, ShapeGeometry, Vector2,
} from 'three';
import { MARK_PATHS } from '@/lib/mark';

/**
 * The 4Decades mark as solid objects, from the brand's own paths, standing on the ground with the light
 * behind it. The arrow cut into the first slab lets light through, so the mark throws an arrow of light.
 */
export const MARK_COLOURS = ['#0e0e0e', '#ffda00', '#9cb6ae', '#00cce8'];
export const MARK_HEIGHT = 48;
const S = 252 / MARK_HEIGHT;
export const markX = (x: number) => (x - 197) / S;
export const markY = (y: number) => (252 - y) / S;

/** just enough of the SVG path language for these four paths */
function toShape(d: string): Shape {
  const s = new Shape(), tok = d.match(/[a-zA-Z]|-?\d*\.?\d+/g)!;
  let i = 0, x = 0, y = 0, cmd = '';
  const n = () => parseFloat(tok[i++]);
  while (i < tok.length) {
    if (/[a-zA-Z]/.test(tok[i])) cmd = tok[i++];
    const rel = cmd === cmd.toLowerCase(), ox = rel ? x : 0, oy = rel ? y : 0;
    switch (cmd.toLowerCase()) {
      case 'm': x = ox + n(); y = oy + n(); s.moveTo(markX(x), markY(y)); cmd = rel ? 'l' : 'L'; break;
      case 'l': x = ox + n(); y = oy + n(); s.lineTo(markX(x), markY(y)); break;
      case 'h': x = ox + n(); s.lineTo(markX(x), markY(y)); break;
      case 'q': { const a = ox + n(), b = oy + n(); x = ox + n(); y = oy + n(); s.quadraticCurveTo(markX(a), markY(b), markX(x), markY(y)); break; }
      case 'c': { const a = ox + n(), b = oy + n(), c = ox + n(), e = oy + n(); x = ox + n(); y = oy + n(); s.bezierCurveTo(markX(a), markY(b), markX(c), markY(e), markX(x), markY(y)); break; }
      case 'z': s.closePath(); break;
      default: i++;
    }
  }
  return s;
}

export class Daylight {
  readonly group = new Group();
  private solids: Mesh[] = [];
  private shadows: ShaderMaterial[] = [];
  private lean = new Vector2(0.4, 1);
  private geos: BufferGeometry[] = [];

  constructor() {
    MARK_PATHS.forEach((d, i) => {
      const shape = toShape(d), c = new Color(MARK_COLOURS[i]);
      const solid = new ExtrudeGeometry(shape, { depth: 1.6, bevelEnabled: false, curveSegments: 14 });
      solid.translate(0, 0, -1.2);
      const front = new MeshBasicMaterial({ color: c, toneMapped: false }), side = new MeshBasicMaterial({ color: c.clone().multiplyScalar(i ? 0.72 : 2.4), toneMapped: false });
      const m = new Mesh(solid, [front, side]);
      m.renderOrder = 3;
      const flat = new ShapeGeometry(shape, 14);
      const shade = new ShaderMaterial({
        transparent: true, depthWrite: false, toneMapped: false, side: DoubleSide,
        uniforms: { uK: { value: this.lean }, uC: { value: new Color().setStyle(i ? MARK_COLOURS[i] : '#1e2f2b', 'srgb-linear') }, uA: { value: 0 }, uTop: { value: MARK_HEIGHT } },
        vertexShader: 'uniform vec2 uK; varying float vY; void main(){ vY = position.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position.x + uK.x * position.y, 0.0, uK.y * position.y, 1.0); }',
        fragmentShader: 'uniform vec3 uC; uniform float uA, uTop; varying float vY; void main(){ gl_FragColor = vec4(uC, uA * mix(1.0, 0.82, vY / uTop)); }',
      });
      const ground = new Mesh(flat, shade);
      ground.frustumCulled = false;
      ground.renderOrder = 1 + i * 0.1;
      this.solids.push(m); this.shadows.push(shade); this.geos.push(solid, flat);
      this.group.add(ground, m);
    });
    this.group.visible = false;
  }

  /**
   * `t` seconds since the scene arrived. The mark is built from slabs first; at `solid` it becomes one piece
   * and the light comes up. A low sun throws long shadows, and they shorten as it climbs.
   */
  update(t: number, tall: boolean) {
    const e = (a: number, b: number) => { const u = Math.min(1, Math.max(0, (t - a) / (b - a))); return u * u * u * (u * (u * 6 - 15) + 10); };
    const solid = e(1.55, 2.05), rise = e(1.7, 3.9), [x, z] = tall ? [-0.06, 0.62] : [-0.2, 0.92];
    this.lean.set(x * (1 + (1 - rise) * 2), z * (1 + (1 - rise) * 2.4));
    this.shadows.forEach((s, i) => { s.uniforms.uA.value = Math.min(1, rise * 3) * (i ? 0.9 : 0.94); });
    this.solids.forEach((m) => { m.visible = solid > 0.001; m.scale.z = Math.max(0.001, solid); });
    return solid;
  }

  dispose() {
    this.geos.forEach((g) => g.dispose());
    this.group.traverse((o) => { const m = (o as Mesh).material; if (Array.isArray(m)) m.forEach((x) => x.dispose()); else m?.dispose(); });
  }
}
