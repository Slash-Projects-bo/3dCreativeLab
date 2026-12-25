import * as THREE from "three";
import { MeshSurfaceSampler } from "three/examples/jsm/math/MeshSurfaceSampler.js";
import { addLights, GRAPHITE, GREEN, INK, PAPER, plastic } from "./materials";
import { impeller } from "./parts";
import { damp, smooth, span, type Frame, type View } from "./types";

/** Tramos del scroll: escaneo, modelo, impresión y pieza terminada. */
export const PRINT_STEPS = [0, 0.24, 0.45, 0.82] as const;
export const printAmount = (p: number) => span(p, 0.46, 0.8);

const HEIGHT = 1.32;

export function createPrint(env: THREE.Texture, small: boolean): View {
  const scene = new THREE.Scene();
  scene.environment = env;
  scene.environmentIntensity = 0.7;
  addLights(scene, { key: 2.4, size: 3.4, shadowMap: small ? 512 : 1024 });
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 60);

  const rig = new THREE.Group();
  scene.add(rig);
  const part = new THREE.Group();
  rig.add(part);

  const geo = impeller();

  // 1. Nube de puntos
  const count = small ? 7000 : 14000;
  const sampler = new MeshSurfaceSampler(new THREE.Mesh(geo)).build();
  const pos = new Float32Array(count * 3);
  const seed = new Float32Array(count * 3);
  const v = new THREE.Vector3();
  for (let i = 0; i < count; i++) {
    sampler.sample(v);
    v.toArray(pos, i * 3);
    const a = i * 2.39996;
    const r = 1.2 + ((i * 0.618) % 1) * 2.4;
    seed[i * 3] = Math.cos(a) * r;
    seed[i * 3 + 1] = ((i * 0.7548) % 1) * 3.4 - 0.9;
    seed[i * 3 + 2] = Math.sin(a) * r;
  }
  const cloudGeo = new THREE.BufferGeometry();
  cloudGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  cloudGeo.setAttribute("seed", new THREE.BufferAttribute(seed, 3));
  const cloudMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uJoin: { value: 0 },
      uAlpha: { value: 1 },
      uSize: { value: 1 },
      uTime: { value: 0 },
      uScan: { value: 0 },
    },
    vertexShader: `
      attribute vec3 seed;
      uniform float uJoin, uSize, uTime, uScan;
      varying float vGlow;
      void main() {
        float d = fract(seed.x * 13.7 + seed.z * 7.1) * 0.45;
        float k = smoothstep(d, d + 0.55, uJoin);
        vec3 drift = vec3(sin(uTime * .5 + seed.y * 4.), cos(uTime * .4 + seed.x * 3.), sin(uTime * .45 + seed.z * 3.)) * .07;
        vec3 p = mix(seed + drift, position, k);
        vGlow = smoothstep(.09, 0., abs(p.y - uScan)) * k;
        vec4 mv = modelViewMatrix * vec4(p, 1.);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = uSize * (1. + vGlow * 1.6) / -mv.z;
      }`,
    fragmentShader: `
      uniform float uAlpha;
      varying float vGlow;
      void main() {
        float a = smoothstep(.5, .3, length(gl_PointCoord - .5));
        vec3 c = mix(vec3(.88, .93, .86), vec3(.1, .95, .3), vGlow);
        gl_FragColor = vec4(c, a * uAlpha * (.62 + vGlow * .38));
      }`,
  });
  const cloud = new THREE.Points(cloudGeo, cloudMat);
  cloud.frustumCulled = false;
  part.add(cloud);

  // 2. Malla: aristas vivas + triangulación tenue, solo por encima de lo impreso
  const above = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const sweep = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0);
  const line = (g: THREE.BufferGeometry, color: string) => {
    const m = new THREE.LineBasicMaterial({
      color,
      transparent: true,
      depthWrite: false,
      clippingPlanes: [above, sweep],
    });
    part.add(new THREE.LineSegments(g, m));
    return m;
  };
  const wire = line(new THREE.WireframeGeometry(geo), PAPER);
  const edges = line(new THREE.EdgesGeometry(geo, 30), "#5fe07d");

  // 3. Sólido recortado por el plano de impresión, con relleno visible en el corte
  const below = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0);
  const solidMat = plastic(GREEN, { layers: 26, relief: 0.34 });
  solidMat.clippingPlanes = [below];
  solidMat.clipShadows = true;
  const solid = new THREE.Mesh(geo, solidMat);
  solid.castShadow = solid.receiveShadow = true;
  solid.renderOrder = 3;

  const stencil = new THREE.Group();
  for (const [side, op] of [
    [THREE.BackSide, THREE.IncrementWrapStencilOp],
    [THREE.FrontSide, THREE.DecrementWrapStencilOp],
  ] as const) {
    const m = new THREE.MeshBasicMaterial({
      side,
      colorWrite: false,
      depthWrite: false,
      depthTest: false,
      clippingPlanes: [below],
      stencilWrite: true,
      stencilFunc: THREE.AlwaysStencilFunc,
      stencilFail: op,
      stencilZFail: op,
      stencilZPass: op,
    });
    const mesh = new THREE.Mesh(geo, m);
    mesh.renderOrder = 1;
    stencil.add(mesh);
  }
  const capMat = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    stencilWrite: true,
    stencilRef: 0,
    stencilFunc: THREE.NotEqualStencilFunc,
    uniforms: { uHeat: { value: 0 }, uTurn: { value: 0 } },
    vertexShader: `varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: `
      uniform float uHeat, uTurn;
      varying vec2 vP;
      void main() {
        float s = sin(uTurn), c = cos(uTurn);
        vec2 p = mat2(c, -s, s, c) * vP * 13.;
        vec2 g = abs(fract(p) - .5);
        vec2 w = fwidth(p);
        float l = max(smoothstep(.36 - w.x, .36 + w.x, g.x), smoothstep(.36 - w.y, .36 + w.y, g.y));
        vec3 col = mix(vec3(.0, .10, .03), vec3(.02, .62, .16), l);
        col += vec3(.35, .8, .3) * uHeat * l * .5;
        gl_FragColor = vec4(col, 1.);
        #include <colorspace_fragment>
      }`,
  });
  const cap = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6), capMat);
  cap.rotation.x = -Math.PI / 2;
  cap.renderOrder = 2;
  part.add(solid, stencil, cap);

  // Cama y boquilla
  const bed = new THREE.Group();
  const plate = new THREE.Mesh(
    new THREE.CylinderGeometry(1.75, 1.75, 0.08, 96),
    new THREE.MeshPhysicalMaterial({ color: "#222522", roughness: 0.62, transparent: true }),
  );
  plate.position.y = -0.045;
  plate.receiveShadow = true;
  const grid = new THREE.PolarGridHelper(1.7, 12, 7, 128, 0x4a504a, 0x343834);
  (grid.material as THREE.Material).transparent = true;
  grid.position.y = 0.002;
  bed.add(plate, grid);
  rig.add(bed);

  const head = new THREE.Group();
  const brass = new THREE.MeshPhysicalMaterial({ color: "#c9a75c", metalness: 1, roughness: 0.28 });
  const dark = plastic(GRAPHITE, { relief: 0 });
  const steel = new THREE.MeshPhysicalMaterial({ color: "#d9ddd8", metalness: 1, roughness: 0.3 });
  const add = (g: THREE.BufferGeometry, m: THREE.Material, y: number) => {
    const mesh = new THREE.Mesh(g, m);
    mesh.position.y = y;
    mesh.castShadow = true;
    head.add(mesh);
  };
  add(new THREE.CylinderGeometry(0.1, 0.022, 0.12, 32), brass, 0.06);
  add(new THREE.CylinderGeometry(0.1, 0.1, 0.07, 6), brass, 0.155);
  add(new THREE.BoxGeometry(0.34, 0.16, 0.24), steel, 0.27);
  add(new THREE.CylinderGeometry(0.035, 0.035, 0.12, 20), steel, 0.4);
  for (let i = 0; i < 6; i++) add(new THREE.CylinderGeometry(0.15, 0.15, 0.032, 40), dark, 0.48 + i * 0.062);
  add(new THREE.CylinderGeometry(0.03, 0.03, 4, 12), plastic(GREEN, { relief: 0 }), 2.8);
  const glow = new THREE.PointLight(0x7dff95, 0, 1.6, 2);
  glow.position.y = -0.02;
  head.add(glow);
  scene.add(head);

  let p = 0;
  let wide = true;
  return {
    scene,
    camera,
    background: INK,
    resize(w, h) {
      wide = w / h > 1;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      cloudMat.uniforms.uSize.value = h * (small ? 0.05 : 0.034);
    },
    update({ dt, time, signal, reduced }: Frame) {
      p = damp(p, signal.process, 9, dt);
      const join = span(p, 0.0, 0.2);
      const mesh = smooth(span(p, 0.2, 0.36));
      const cut = printAmount(p) * (HEIGHT + 0.03);
      const printing = smooth(span(p, 0.42, 0.47)) * (1 - smooth(span(p, 0.8, 0.86)));
      const done = smooth(span(p, 0.82, 0.96));

      // Encuadre: a la derecha en escritorio, arriba en móvil
      const dist = wide ? 7.4 : 9.6;
      camera.position.set(0, 2.5 - done * 0.4, dist);
      camera.lookAt(wide ? -0.85 : 0, wide ? 0.62 : 0.15, 0);

      const turn = reduced ? 0.5 : p * 5.2 + time * (0.12 + done * 0.25);
      part.rotation.y = turn;
      rig.position.y = 0;
      part.rotation.x = 0;
      part.position.y = done * 0.35;
      // Al terminar se despega y se inclina hacia la cámara
      rig.rotation.x = done * 0.62;

      cloudMat.uniforms.uTime.value = reduced ? 0 : time;
      cloudMat.uniforms.uJoin.value = 0.12 + join * 0.88;
      cloudMat.uniforms.uScan.value = -0.1 + span(p, 0.1, 0.26) * 1.6;
      cloudMat.uniforms.uAlpha.value = 1 - smooth(span(p, 0.26, 0.4));
      cloud.visible = cloudMat.uniforms.uAlpha.value > 0.001;

      sweep.constant = mesh * (HEIGHT + 0.06) - 0.02;
      above.constant = -cut;
      wire.opacity = 0.16 * (1 - smooth(span(p, 0.4, 0.52)) * 0.55);
      edges.opacity = 0.85 - smooth(span(p, 0.42, 0.55)) * 0.5;

      const active = cut > 0.002;
      solid.visible = active;
      stencil.visible = cap.visible = active && cut < HEIGHT;
      below.constant = done > 0 ? 50 : cut;
      cap.position.y = cut;
      capMat.uniforms.uHeat.value = printing;
      solidMat.layerUniforms.uCut.value = cut;
      solidMat.layerUniforms.uHeat.value = printing * 0.8;

      bed.position.y = -done * 2.6;
      (plate.material as THREE.Material).opacity = 1 - done;
      (grid.material as THREE.Material).opacity = 1 - done;
      bed.visible = done < 0.99;

      // La boquilla recorre el contorno de la capa en curso
      const q = Math.asin(THREE.MathUtils.clamp((1.12 - cut) / 1.04, 0, 1));
      const outer = 0.19 + 0.83 * (1 - Math.cos(q));
      const r = outer * (0.72 + 0.28 * Math.sin(time * 1.7));
      const a = reduced ? 0.6 : time * 2.6;
      const lift = (1 - printing) * 2.8;
      head.position.set(Math.cos(a) * r, cut + 0.005 + lift, Math.sin(a) * r);
      head.visible = printing > 0.002;
      glow.intensity = printing * 1.6;
    },
  };
}
