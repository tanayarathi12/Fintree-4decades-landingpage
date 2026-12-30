import type { World } from './world/engine';

type Point = [x: number, y: number, z: number];
const spot = { x: 0, y: 0, ahead: true };

/**
 * Set real type flat on a surface in the 3D, in its own perspective. `from` is where the line starts,
 * `right` and `up` are one unit along the surface, and 100px of type comes out `size` units tall.
 * The element needs `transform-origin: 0 0` and `line-height: 0`.
 */
export function layOn(el: HTMLElement, world: World, from: Point, right: Point, up: Point, size: number, after = '') {
  const at = (d: Point, k: number) => { const p = world.project(from[0] + d[0] * k, from[1] + d[1] * k, from[2] + d[2] * k, spot); return [p.x, p.y]; };
  /* the canvas is already in place while the stage may still be scrolling up to it, and may leave together with it */
  const top = el.parentElement!.getBoundingClientRect().top - world.offset, u = size / 100;
  const [ox, oy] = at(right, 0), [ax, ay] = at(right, 1), [bx, by] = at(up, 1);
  el.style.transform = `matrix(${[(ax - ox) * u, (ay - oy) * u, (ox - bx) * u, (oy - by) * u, ox, oy - top].map((n) => n.toFixed(4)).join(',')}) ${after}`;
}
