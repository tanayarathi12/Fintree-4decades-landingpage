import {
  BufferGeometry, ExtrudeGeometry, InstancedBufferAttribute, MeshStandardMaterial, ShaderChunk, Shape,
} from 'three';
import { mergeVertices, toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

import { D, H, LEAN, W } from './shape';

/** One slab = one week. Same lean as the bars in the 4Decades mark. */
export function slabGeometry(high: boolean, w = W, h = H, d = D, r = 0.2, bevel = 0.055): BufferGeometry {
  const hw = w / 2, hh = h / 2;
  const at = (x: number, y: number): [number, number] => [x + y * LEAN, y];
  const corners = [at(-hw, -hh), at(hw, -hh), at(hw, hh), at(-hw, hh)];
  const shape = new Shape();
  corners.forEach((c, i) => {
    const prev = corners[(i + 3) % 4], next = corners[(i + 1) % 4];
    const toward = (p: [number, number]): [number, number] => {
      const dx = p[0] - c[0], dy = p[1] - c[1], l = Math.hypot(dx, dy);
      return [c[0] + (dx / l) * r, c[1] + (dy / l) * r];
    };
    const a = toward(prev), b = toward(next);
    if (i === 0) shape.moveTo(a[0], a[1]); else shape.lineTo(a[0], a[1]);
    shape.quadraticCurveTo(c[0], c[1], b[0], b[1]);
  });
  shape.closePath();
  const extruded = new ExtrudeGeometry(shape, {
    depth: d - bevel * 2, steps: 1,
    bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel,
    bevelSegments: high ? 2 : 1, curveSegments: high ? 4 : 2,
  });
  extruded.translate(0, 0, -(d - bevel * 2) / 2);
  extruded.deleteAttribute('uv');
  const smooth = toCreasedNormals(extruded, 0.95);
  const geo = mergeVertices(smooth, 1e-4);
  extruded.dispose();
  smooth.dispose();
  return geo;
}

/** three.js takes 5 shadow samples, which reads as grain on large soft shadows. Take more. */
export function softenShadows(samples: number) {
  const chunk = ShaderChunk as unknown as Record<string, string>;
  chunk.shadowmap_pars_fragment = chunk.shadowmap_pars_fragment.replace(/shadow = \(\s*texture\( shadowMap, vec3\( shadowCoord\.xy \+ vogelDiskSample\( 0, 5, phi[\s\S]*?\) \* 0\.2;/, `
    shadow = 0.0;
    for (int n = 0; n < ${samples}; n++) shadow += texture(shadowMap, vec3(shadowCoord.xy + vogelDiskSample(n, ${samples}, phi) * radius, shadowCoord.z));
    shadow /= ${samples}.0;`);
}

/**
 * Satin plastic. Three extra per-slab channels:
 *   x  how much open sky the slab sees (soft occlusion inside piles)
 *   y  how much it glows (the three weeks)
 *   z  how tightly it is packed, which darkens its edges as real gaps would
 */
export function slabMaterial(): MeshStandardMaterial {
  const m = new MeshStandardMaterial({ color: 0xffffff, roughness: 0.52, metalness: 0 });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 aFx;\nvarying vec3 vFx;\nvarying float vSide;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvFx = aFx;\nvSide = 1.0 - abs(normal.z);');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vFx;\nvarying float vSide;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vFx.y;')
      .replace('#include <aomap_fragment>', `
        float sky = vFx.x * mix(1.0, 0.28, smoothstep(0.05, 1.0, vSide) * vFx.z);
        reflectedLight.indirectDiffuse *= sky;
        reflectedLight.indirectSpecular *= sky * sky;
        reflectedLight.directDiffuse *= mix(0.3, 1.0, sky);
        reflectedLight.directSpecular *= sky;
        /* a lit slab is its own light: keep other lamps from burning it white */
        float own = clamp(vFx.y * 1.7, 0.0, 1.0);
        reflectedLight.directDiffuse *= 1.0 - 0.94 * own;
        reflectedLight.directSpecular *= 1.0 - own;`);
  };
  return m;
}

export function fxAttribute(n: number) {
  return new InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3);
}
