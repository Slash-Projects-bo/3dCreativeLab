import * as THREE from "three";
import { addLights, GRAPHITE, GREEN, PAPER, plastic } from "./materials";
import { vent } from "./parts";
import { damp, smooth, span, type Frame, type View } from "./types";

export const VENT_BACKGROUND = "#d5dbd1";

/** Orden de las etiquetas en la página: perilla, bisel, aspas, anillo, carcasa. */
export function createVent(
  env: THREE.Texture,
  small: boolean,
  labels: HTMLElement[],
): View {
  const scene = new THREE.Scene();
  scene.environment = env;
  scene.environmentIntensity = 0.95;
  const sun = addLights(scene, { key: 2.6, size: 5, shadowMap: small ? 512 : 1024 });
  sun.position.set(-3, 8, 6);
  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 60);
  const rig = new THREE.Group();
  const spin = new THREE.Group();
  rig.add(spin);
  scene.add(rig);

  const g = vent();
  const dark = plastic(GRAPHITE, { roughness: 0.42 });
  const paper = plastic(PAPER);
  const green = plastic(GREEN);
  const make = (
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    home: number,
    away: number,
    radius: number,
  ) => {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = mesh.receiveShadow = true;
    spin.add(mesh);
    return { mesh, home, away, radius };
  };
  const items = [
    make(g.cap, paper, 0.18, 3.05, 0.34),
    make(g.bezel, dark, 0.34, 1.75, 1.54),
    make(g.blades, green, 0.05, 0.25, 1.16),
    make(g.ring, paper, -0.05, -0.95, 1.24),
    make(g.housing, dark, -0.12, -2.35, 1.4),
  ];

  const axis = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);
  const closedQ = new THREE.Quaternion();
  const openQ = new THREE.Quaternion();
  const anchor = new THREE.Vector3();
  let p = 0;
  let wide = true;
  let baseY = 0;

  return {
    scene,
    camera,
    background: VENT_BACKGROUND,
    resize(w, h) {
      wide = w / h > 1;
      camera.aspect = w / h;
      const need = wide ? 10.6 : 4.7; // ancho mínimo que debe caber
      const t = Math.tan(THREE.MathUtils.degToRad(14)) * 2;
      camera.position.set(0, 0, Math.max(wide ? 13.6 : 17, need / (t * camera.aspect)));
      camera.updateProjectionMatrix();
      // Centrado en el espacio libre bajo el título
      baseY = -t * camera.position.z * (wide ? 0.13 : 0.1);
      closedQ.setFromUnitVectors(up, axis.set(-0.28, 0.22, 1).normalize());
      openQ.setFromUnitVectors(
        up,
        (wide ? axis.set(-0.86, 0.1, 0.5) : axis.set(-0.2, 0.8, 0.56)).normalize(),
      );
    },
    update({ dt, time, signal, width, height, reduced }: Frame) {
      p = damp(p, signal.vent, 8, dt);
      const open = smooth(span(p, 0.12, 0.5)) * (1 - smooth(span(p, 0.8, 0.97)));
      rig.quaternion.slerpQuaternions(closedQ, openQ, open);
      rig.position.y = baseY;
      if (!reduced) {
        rig.rotateX(signal.pointer.y * 0.05);
        rig.rotateZ(signal.pointer.x * 0.05);
      }
      spin.rotation.y = 0.3 + p * 1.6;
      const gap = wide ? 1 : 0.92;
      items.forEach((it, i) => {
        const y = it.home + (it.away * gap - it.home) * open;
        it.mesh.position.y = y;
        if (i === 2 && !reduced) it.mesh.rotation.y = time * 0.25 * (0.4 + open);
        const label = labels[i];
        if (!label) return;
        // Ancla la etiqueta al borde de la pieza, alternando arriba y abajo
        anchor.set(0, y, 0).applyQuaternion(rig.quaternion).add(rig.position);
        const side = i % 2 === 0 ? 1 : -1;
        if (wide) {
          // Todas a la misma altura; la guía baja hasta su pieza
          const px = height / (2 * Math.tan(THREE.MathUtils.degToRad(14)) * camera.position.z);
          label.style.setProperty("--len", `${((1.72 - it.radius * 0.96) * px).toFixed(0)}px`);
          anchor.y = rig.position.y + side * 1.72;
        } else anchor.x += side * Math.min(it.radius, 1.15) * 0.8;
        anchor.project(camera);
        let x = (anchor.x * 0.5 + 0.5) * width;
        // En móvil la etiqueta nunca se sale de la pantalla
        if (!wide) x = side > 0 ? Math.min(x, width - 128) : Math.max(x, 112);
        const yy = (-anchor.y * 0.5 + 0.5) * height;
        label.style.transform = `translate3d(${x.toFixed(1)}px, ${yy.toFixed(1)}px, 0)`;
        label.style.opacity = smooth(span(open, 0.55 + i * 0.06, 0.8 + i * 0.05)).toFixed(3);
      });
    },
  };
}
