import * as THREE from "three";
import { SVGLoader } from "three/examples/jsm/loaders/SVGLoader.js";
import { toCreasedNormals } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { LOGO_GREEN, LOGO_WHITE } from "../logo";
import { addLights, GREEN, INK, PAPER, plastic } from "./materials";
import { damp, smooth, span, type Frame, type View } from "./types";

/** El logo, extruido e "impreso" en tres piezas que encajan al llegar. */
export function createContact(env: THREE.Texture, small: boolean): View {
  const scene = new THREE.Scene();
  scene.environment = env;
  scene.environmentIntensity = 1.2;
  addLights(scene, { key: 2.6, size: 6, shadowMap: small ? 512 : 1024 });
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 60);
  const rig = new THREE.Group();
  scene.add(rig);

  const z = new THREE.Vector3(0, 0, 1);
  const white = plastic(PAPER, { axis: z, layers: 12 });
  const ink = plastic(INK, { axis: z, layers: 12, roughness: 0.36 });

  const svg = new SVGLoader().parse(
    `<svg xmlns="http://www.w3.org/2000/svg"><path d="${LOGO_WHITE}"/><path d="${LOGO_GREEN}"/></svg>`,
  );
  const from = [
    new THREE.Vector3(-3, 3.4, 2.5),
    new THREE.Vector3(4.2, 0.6, 1.5),
    new THREE.Vector3(-1.6, -4, 3),
  ];
  const pieces: THREE.Mesh[] = [];
  svg.paths.forEach((path, i) => {
    for (const shape of path.toShapes()) {
      let geo: THREE.BufferGeometry = new THREE.ExtrudeGeometry(shape, {
        depth: 74,
        bevelEnabled: true,
        bevelThickness: 5,
        bevelSize: 5,
        bevelOffset: -5,
        bevelSegments: 3,
        curveSegments: 5,
      });
      geo.deleteAttribute("uv");
      geo.translate(-256, -204, -37);
      // Medio giro en X: endereza el eje Y del SVG sin invertir las caras
      geo.rotateX(Math.PI);
      geo.scale(0.0092, 0.0092, 0.0092);
      geo = toCreasedNormals(geo, 0.2);
      const mesh = new THREE.Mesh(geo, i === 0 ? white : ink);
      mesh.castShadow = mesh.receiveShadow = true;
      pieces.push(mesh);
      rig.add(mesh);
    }
  });

  const wall = new THREE.Mesh(
    new THREE.PlaneGeometry(40, 40),
    new THREE.ShadowMaterial({ opacity: 0.26, color: 0x002a08 }),
  );
  wall.position.z = -1.5;
  wall.receiveShadow = true;
  scene.add(wall);

  let p = 0;
  let rx = 0;
  let ry = 0;
  let wide = true;
  let vh = 1;
  return {
    scene,
    camera,
    background: GREEN,
    resize(w, h) {
      wide = w / h > 1;
      camera.aspect = w / h;
      camera.position.z = wide ? 12.5 : 17;
      camera.updateProjectionMatrix();
      vh = 2 * Math.tan(THREE.MathUtils.degToRad(15)) * camera.position.z;
      rig.position.set(wide ? vh * camera.aspect * 0.23 : 0, wide ? 0 : vh * 0.27, 0);
      rig.scale.setScalar(wide ? Math.min(1, (vh * camera.aspect) / 11.5) : 0.72);
    },
    update({ dt, time, signal, height, top, reduced }: Frame) {
      // En móvil el formulario es más alto que la pantalla: el logo sube con él
      if (!wide) rig.position.y = vh * 0.27 + (Math.max(0, -top) / height) * vh;
      p = damp(p, reduced ? 1 : signal.contact, 6, dt);
      rx = damp(rx, reduced ? 0 : -signal.pointer.y * 0.28, 4, dt);
      ry = damp(ry, reduced ? 0 : signal.pointer.x * 0.42, 4, dt);
      const t = reduced ? 0 : time;
      rig.rotation.set(rx + 0.12 + Math.sin(t * 0.6) * 0.04, ry - 0.32 + Math.sin(t * 0.45) * 0.07, 0);
      pieces.forEach((m, i) => {
        const k = 1 - smooth(span(p, 0.1 + i * 0.12, 0.62 + i * 0.12));
        m.position.copy(from[i % 3]).multiplyScalar(k);
        m.rotation.set(k * (1.6 + i), k * (2.2 - i), k * 0.8);
      });
    },
  };
}
