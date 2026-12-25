import * as THREE from "three";
import {
  mergeGeometries,
  toCreasedNormals,
} from "three/examples/jsm/utils/BufferGeometryUtils.js";

/*
 * Piezas modeladas por código. Todas se "imprimen" sobre el eje Y,
 * que es el eje de las capas del material plastic().
 */

type Geo = THREE.BufferGeometry;
const { PI, cos, sin } = Math;
const TAU = PI * 2;

function clean(g: Geo): Geo {
  const out = g.index ? g.toNonIndexed() : g;
  for (const name of Object.keys(out.attributes)) {
    if (name !== "position" && name !== "normal") out.deleteAttribute(name);
  }
  return out;
}

function merge(list: Geo[], crease = 0.62): Geo {
  const merged = mergeGeometries(list.map(clean), false);
  return toCreasedNormals(merged, crease);
}

/** Extruye un perfil plano con canto biselado; el espesor queda en Y. */
function slab(shape: THREE.Shape, h: number, bevel = 0.025, curve = 20): Geo {
  const g = new THREE.ExtrudeGeometry(shape, {
    depth: h - bevel * 2,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelOffset: -bevel,
    bevelSegments: 2,
    curveSegments: curve,
  });
  g.translate(0, 0, -(h - bevel * 2) / 2);
  g.rotateX(-PI / 2);
  return g;
}

function hole(shape: THREE.Shape, x: number, y: number, r: number) {
  shape.holes.push(new THREE.Path().absarc(x, y, r, 0, TAU, true));
}

function disc(r: number) {
  return new THREE.Shape().absarc(0, 0, r, 0, TAU, false) as THREE.Shape;
}

/** Da la vuelta a los triángulos si el sólido quedó del revés (volumen < 0). */
function outward(p: number[]) {
  let v = 0;
  for (let i = 0; i < p.length; i += 9) {
    v +=
      p[i] * (p[i + 4] * p[i + 8] - p[i + 5] * p[i + 7]) -
      p[i + 1] * (p[i + 3] * p[i + 8] - p[i + 5] * p[i + 6]) +
      p[i + 2] * (p[i + 3] * p[i + 7] - p[i + 4] * p[i + 6]);
  }
  if (v >= 0) return;
  for (let i = 0; i < p.length; i += 9) {
    for (let k = 0; k < 3; k++) {
      [p[i + 3 + k], p[i + 6 + k]] = [p[i + 6 + k], p[i + 3 + k]];
    }
  }
}

/** Sólido de revolución a partir de un perfil cerrado [radio, altura]. */
function turned(profile: [number, number][], seg = 64): Geo {
  return new THREE.LatheGeometry(
    profile.map(([r, y]) => new THREE.Vector2(r, y)),
    seg,
  );
}

function ringProfile(ri: number, ro: number, y0: number, y1: number, b = 0.03) {
  return [
    [ri, y0 + b],
    [ri + b, y0],
    [ro - b, y0],
    [ro, y0 + b],
    [ro, y1 - b],
    [ro - b, y1],
    [ri + b, y1],
    [ri, y1 - b],
    [ri, y0 + b],
  ] as [number, number][];
}

function roundRect(w: number, h: number, r: number) {
  const s = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.absarc(x + w - r, y + r, r, -PI / 2, 0, false);
  s.lineTo(x + w, y + h - r);
  s.absarc(x + w - r, y + h - r, r, 0, PI / 2, false);
  s.lineTo(x + r, y + h);
  s.absarc(x + r, y + h - r, r, PI / 2, PI, false);
  s.lineTo(x, y + r);
  s.absarc(x + r, y + r, r, PI, PI * 1.5, false);
  return s;
}

function toothed(n: number, ro: number, ri: number) {
  const s = new THREE.Shape();
  const step = TAU / n;
  for (let i = 0; i < n; i++) {
    const a = i * step;
    const pts: [number, number][] = [
      [ri, a - step * 0.3],
      [ro, a - step * 0.15],
      [ro, a + step * 0.15],
      [ri, a + step * 0.3],
    ];
    pts.forEach(([r, t], k) => {
      const x = r * cos(t);
      const y = r * sin(t);
      if (i === 0 && k === 0) s.moveTo(x, y);
      else s.lineTo(x, y);
    });
  }
  s.closePath();
  return s;
}

export function gear(n = 20): Geo {
  const body = toothed(n, 1, 0.83);
  hole(body, 0, 0, 0.2);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU;
    hole(body, cos(a) * 0.51, sin(a) * 0.51, 0.145);
  }
  return merge([
    slab(body, 0.34),
    turned(ringProfile(0.2, 0.33, -0.3, 0.3), 40),
  ]);
}

/** Aro de cinco rayos dobles. */
export function rim(): Geo {
  const face = disc(0.9);
  const n = 5;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU;
    const wide = new THREE.Path();
    const s = 0.4;
    wide.moveTo(cos(a - s * 0.42) * 0.38, sin(a - s * 0.42) * 0.38);
    wide.lineTo(cos(a - s) * 0.79, sin(a - s) * 0.79);
    wide.absarc(0, 0, 0.8, a - s, a + s, false);
    wide.lineTo(cos(a + s * 0.42) * 0.38, sin(a + s * 0.42) * 0.38);
    face.holes.push(wide);
    const b = a + PI / n;
    const slit = new THREE.Path();
    slit.moveTo(cos(b) * 0.44, sin(b) * 0.44);
    slit.lineTo(cos(b - 0.085) * 0.78, sin(b - 0.085) * 0.78);
    slit.lineTo(cos(b + 0.085) * 0.78, sin(b + 0.085) * 0.78);
    face.holes.push(slit);
    hole(face, cos(a) * 0.24, sin(a) * 0.24, 0.042);
  }
  hole(face, 0, 0, 0.1);
  const plate = slab(face, 0.15, 0.022, 14);
  plate.translate(0, 0.22, 0);
  const barrel = turned(
    [
      [0.88, -0.42],
      [1.02, -0.46],
      [1.04, -0.4],
      [0.96, -0.3],
      [0.94, 0.24],
      [1.02, 0.36],
      [1.04, 0.44],
      [1.0, 0.46],
      [0.9, 0.36],
      [0.86, 0.2],
      [0.87, -0.32],
      [0.88, -0.42],
    ],
    72,
  );
  return merge([barrel, plate], 0.7);
}

/** Rueda de turbo: cubo curvo con álabes largos y cortos alternados. */
export function impeller(): Geo {
  const hub: [number, number][] = [
    [0, 0],
    [1.04, 0],
    [1.04, 0.07],
  ];
  for (let i = 18; i >= 0; i--) {
    const t = (i / 18) * (PI / 2);
    hub.push([0.19 + 0.83 * (1 - cos(t)), 1.12 - 1.04 * sin(t)]);
  }
  hub.push([0.19, 1.22], [0.14, 1.3], [0, 1.32]);

  const blade = (start: number, phase: number) => {
    const N = 22;
    const M = 5;
    const pos: number[] = [];
    const point = (i: number, j: number, side: number) => {
      const t = start + (1 - start) * (i / N);
      const q = t * (PI / 2);
      const s = -0.06 + 1.06 * (j / M);
      const rh = 0.19 + 0.83 * (1 - cos(q));
      const yh = 1.12 - 1.04 * sin(q);
      const rs = 0.74 + 0.28 * (1 - cos(q));
      const ys = 1.14 - 0.8 * sin(q);
      const r = rh + (rs - rh) * s;
      const y = yh + (ys - yh) * s;
      const lean = 0.95 * Math.pow(1 - t, 2) * (0.45 + 0.55 * s);
      const thick = (0.03 - 0.014 * (j / M)) / Math.max(r, 0.2);
      const a = phase + lean - 0.55 * t * t + side * thick;
      return [r * cos(a), y, r * sin(a)];
    };
    const quad = (a: number[], b: number[], c: number[], d: number[]) =>
      pos.push(...a, ...b, ...c, ...a, ...c, ...d);
    for (let i = 0; i < N; i++) {
      for (let j = 0; j < M; j++) {
        quad(point(i, j, 1), point(i, j + 1, 1), point(i + 1, j + 1, 1), point(i + 1, j, 1));
        quad(point(i, j, -1), point(i + 1, j, -1), point(i + 1, j + 1, -1), point(i, j + 1, -1));
      }
      quad(point(i, M, 1), point(i, M, -1), point(i + 1, M, -1), point(i + 1, M, 1));
      quad(point(i, 0, -1), point(i, 0, 1), point(i + 1, 0, 1), point(i + 1, 0, -1));
    }
    for (let j = 0; j < M; j++) {
      quad(point(0, j, -1), point(0, j + 1, -1), point(0, j + 1, 1), point(0, j, 1));
      quad(point(N, j, 1), point(N, j + 1, 1), point(N, j + 1, -1), point(N, j, -1));
    }
    outward(pos);
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.computeVertexNormals();
    return g;
  };

  const n = 7;
  const list: Geo[] = [turned(hub, 72)];
  for (let i = 0; i < n; i++) {
    list.push(blade(0, (i / n) * TAU));
    list.push(blade(0.36, ((i + 0.5) / n) * TAU));
  }
  return merge(list, 0.6);
}

/** Codo de admisión con dos bridas atornillables. */
export function duct(): Geo {
  const R = 0.78;
  const outer = new THREE.TorusGeometry(R, 0.42, 28, 30, PI / 2);
  const inner = new THREE.TorusGeometry(R, 0.34, 28, 30, PI / 2);
  const idx = inner.index!;
  for (let i = 0; i < idx.count; i += 3) {
    const a = idx.getX(i);
    idx.setX(i, idx.getX(i + 1));
    idx.setX(i + 1, a);
  }
  const flange = () => {
    const s = roundRect(1.12, 1.12, 0.2);
    hole(s, 0, 0, 0.34);
    for (const x of [-1, 1])
      for (const y of [-1, 1]) hole(s, x * 0.42, y * 0.42, 0.065);
    return slab(s, 0.12, 0.02);
  };
  const f1 = flange();
  f1.translate(R, 0, 0);
  const f2 = flange();
  f2.rotateZ(PI / 2);
  f2.translate(0, R, 0);
  const g = merge([outer, inner, f1, f2]);
  g.translate(-0.42, -0.42, 0);
  return g;
}

/** Soporte en L con cartelas. */
export function bracket(): Geo {
  const base = roundRect(1.5, 0.9, 0.12);
  hole(base, -0.45, -0.12, 0.12);
  hole(base, 0.45, -0.12, 0.12);
  const a = slab(base, 0.16);
  const wall = roundRect(1.5, 1.1, 0.12);
  hole(wall, 0, 0.08, 0.27);
  hole(wall, -0.55, 0.32, 0.075);
  hole(wall, 0.55, 0.32, 0.075);
  const b = slab(wall, 0.16);
  b.rotateX(PI / 2);
  b.translate(0, 0.47, -0.37);
  const tri = new THREE.Shape();
  tri.moveTo(0, 0);
  tri.lineTo(0.62, 0);
  tri.lineTo(0, 0.68);
  tri.closePath();
  const ribs = [-0.69, 0.69].map((x) => {
    const g = slab(tri, 0.1, 0.012);
    g.rotateX(PI / 2);
    g.rotateY(-PI / 2);
    g.translate(x, 0.06, -0.32);
    return g;
  });
  const g = merge([a, b, ...ribs]);
  g.translate(0, -0.3, 0.05);
  return g;
}

/** Grapa de tapizado, de las que se rompen al desmontar una puerta. */
export function trimClip(): Geo {
  const p: [number, number][] = [
    [0, 0.72],
    [0.5, 0.72],
    [0.56, 0.66],
    [0.5, 0.56],
    [0.2, 0.52],
    [0.2, 0.42],
    [0.38, 0.4],
    [0.38, 0.33],
    [0.17, 0.3],
  ];
  for (let i = 0; i < 4; i++) {
    const y = 0.16 - i * 0.22;
    const r = 0.36 - i * 0.045;
    p.push([0.16, y], [r, y - 0.02], [r - 0.02, y - 0.07], [0.15, y - 0.13]);
  }
  p.push([0.1, -0.82], [0, -0.92]);
  return merge([turned(p.reverse(), 40)], 0.5);
}

/** Perilla estriada. */
export function knob(): Geo {
  const s = toothed(28, 0.62, 0.57);
  const grip = slab(s, 0.55, 0.05);
  const cap = turned([[0, -0.36], [0.72, -0.36], [0.76, -0.3], [0.72, -0.22], [0, -0.22]], 56);
  const top = turned([[0, 0.25], [0.5, 0.25], [0.48, 0.32], [0, 0.34]], 48);
  const mark = new THREE.BoxGeometry(0.07, 0.06, 0.36);
  mark.translate(0, 0.35, 0.26);
  return merge([grip, cap, top, mark]);
}

/** Pomo de palanca: cuerpo y, aparte, el patrón de marchas en relieve. */
export function shifter(): { body: Geo; mark: Geo } {
  const p: [number, number][] = [
    [0, -1.02],
    [0.26, -1.02],
    [0.3, -0.98],
    [0.29, -0.62],
    [0.36, -0.42],
  ];
  for (let i = 0; i <= 16; i++) {
    const a = -0.72 + (i / 16) * 1.75;
    p.push([0.66 * cos(a), 0.66 * sin(a) * 0.95]);
  }
  p.push([0.32, 0.57], [0, 0.57]);
  const body = merge([turned(p, 64)], 0.5);

  const bar = (w: number, d: number, x: number, z: number) => {
    const g = new THREE.BoxGeometry(w, 0.05, d);
    g.translate(x, 0.59, z);
    return g;
  };
  const mark = merge([
    bar(0.42, 0.04, 0, 0),
    ...[-0.19, 0, 0.19].map((x) => bar(0.04, 0.36, x, 0)),
    ...[-0.19, 0, 0.19].flatMap((x) =>
      [-0.18, 0.18].map((z) => {
        const g = new THREE.CylinderGeometry(0.045, 0.045, 0.06, 16);
        g.translate(x, 0.59, z);
        return g as Geo;
      }),
    ),
  ]);
  return { body, mark };
}

/** Portarreloj con carátula. */
export function gauge(): { body: Geo; mark: Geo } {
  const cup = turned(
    [
      [0, -0.5],
      [0.5, -0.5],
      [0.62, -0.42],
      [0.78, 0.3],
      [0.8, 0.46],
      [0.76, 0.5],
      [0.7, 0.47],
      [0.68, 0.24],
      [0, 0.24],
    ],
    72,
  );
  const foot = slab(roundRect(0.9, 0.5, 0.1), 0.14);
  foot.rotateX(PI / 2);
  foot.translate(0, -0.05, -0.8);
  const neck = new THREE.BoxGeometry(0.46, 0.34, 0.36);
  neck.translate(0, -0.05, -0.66);
  const marks: Geo[] = [];
  for (let i = 0; i <= 10; i++) {
    const a = PI * 0.75 + (i / 10) * PI * 1.5;
    const big = i % 5 === 0;
    const g = new THREE.BoxGeometry(big ? 0.15 : 0.09, 0.04, big ? 0.045 : 0.026);
    g.translate(0.55, 0.255, 0);
    g.rotateY(a);
    marks.push(g);
  }
  const needle = new THREE.BoxGeometry(0.52, 0.04, 0.045);
  needle.translate(0.2, 0.3, 0);
  needle.rotateY(PI * 0.3);
  const pin = new THREE.CylinderGeometry(0.08, 0.08, 0.1, 24);
  pin.translate(0, 0.3, 0);
  return { body: merge([cup, foot, neck]), mark: merge([...marks, needle, pin]) };
}

/** Rejilla de aire en sus cinco piezas, centradas sobre el eje Y. */
export function vent() {
  const bezel = merge([
    turned(
      [
        [1.2, -0.14],
        [1.5, -0.14],
        [1.56, -0.06],
        [1.52, 0.06],
        [1.38, 0.14],
        [1.26, 0.1],
        [1.2, -0.02],
        [1.2, -0.14],
      ],
      96,
    ),
  ]);

  const parts: Geo[] = [
    turned(ringProfile(1.08, 1.16, -0.18, 0.18, 0.02), 90),
    turned(ringProfile(0.22, 0.34, -0.18, 0.18, 0.02), 48),
  ];
  const n = 11;
  for (let i = 0; i < n; i++) {
    const g = new THREE.BoxGeometry(0.8, 0.045, 0.34, 10, 1, 4);
    const pos = g.attributes.position;
    for (let k = 0; k < pos.count; k++) {
      const x = pos.getX(k);
      const y = pos.getY(k);
      const z = pos.getZ(k);
      const f = (x + 0.4) / 0.8;
      const w = z * (0.62 + 0.62 * f);
      const tilt = 0.62 - 0.2 * f;
      pos.setXYZ(
        k,
        x + 0.71,
        y * cos(tilt) - w * sin(tilt),
        y * sin(tilt) + w * cos(tilt),
      );
    }
    g.rotateY((i / n) * TAU);
    g.computeVertexNormals();
    parts.push(g);
  }
  const blades = merge(parts);

  const cap = merge([
    slab(toothed(24, 0.33, 0.3), 0.2, 0.03),
    turned([[0, 0.08], [0.25, 0.08], [0.23, 0.15], [0, 0.18]], 40),
    turned([[0, -0.32], [0.12, -0.32], [0.14, -0.28], [0.14, -0.08], [0, -0.08]], 32),
  ]);

  const seal = toothed(48, 1.24, 1.2);
  hole(seal, 0, 0, 1.1);
  const ring = merge([slab(seal, 0.13, 0.015, 48)]);

  const tabs: Geo[] = [];
  for (let i = 0; i < 3; i++) {
    const s = roundRect(0.44, 0.34, 0.12);
    hole(s, 0.08, 0, 0.07);
    const g = slab(s, 0.1, 0.015);
    g.translate(1.44, 0.28, 0);
    g.rotateY((i / 3) * TAU + 0.5);
    tabs.push(g);
  }
  const housing = merge([
    turned(
      [
        [1.28, 0.36],
        [1.36, 0.36],
        [1.36, -0.1],
        [1.24, -0.36],
        [0.86, -0.62],
        [0.82, -1.12],
        [0.88, -1.16],
        [0.86, -1.22],
        [0.74, -1.22],
        [0.74, -0.58],
        [1.14, -0.3],
        [1.28, -0.06],
        [1.28, 0.36],
      ].reverse() as [number, number][],
      90,
    ),
    ...tabs,
  ]);

  return { bezel, blades, cap, ring, housing };
}
