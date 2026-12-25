import * as THREE from "three";
import * as CANNON from "cannon-es";
import { addLights, GRAPHITE, GREEN, INK, PAPER, plastic } from "./materials";
import * as parts from "./parts";
import { damp, type Frame, type View } from "./types";

type Ball = [x: number, y: number, z: number, r: number];
type Model = {
  meshes: { geo: THREE.BufferGeometry; mark?: boolean }[];
  balls: Ball[];
  scale: number;
};

function ringOf(n: number, radius: number, r: number, y = 0): Ball[] {
  return Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    return [Math.cos(a) * radius, y, Math.sin(a) * radius, r];
  });
}

/** Cúmulo de piezas con física real: se atraen al centro y el cursor las empuja. */
export function createHero(
  env: THREE.Texture,
  small: boolean,
  reduced: boolean,
): View {
  const scene = new THREE.Scene();
  scene.environment = env;
  scene.environmentIntensity = 0.95;
  addLights(scene, { key: 2.6, size: 5.5, shadowMap: small ? 512 : 1024 });
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 60);

  const shift = parts.shifter();
  const dial = parts.gauge();
  const models = {
    rim: { meshes: [{ geo: parts.rim() }], balls: ringOf(8, 0.72, 0.36), scale: 1.18 },
    gear: { meshes: [{ geo: parts.gear() }], balls: ringOf(8, 0.72, 0.3), scale: 0.92 },
    impeller: {
      meshes: [{ geo: parts.impeller().translate(0, -0.5, 0) }],
      balls: [...ringOf(7, 0.64, 0.38, -0.12), [0, 0.42, 0, 0.42]],
      scale: 1,
    },
    duct: {
      meshes: [{ geo: parts.duct() }],
      balls: [
        [0.34, -0.42, 0, 0.56],
        [0.12, 0.12, 0, 0.45],
        [-0.42, 0.34, 0, 0.56],
      ],
      scale: 0.95,
    },
    bracket: {
      meshes: [{ geo: parts.bracket() }],
      balls: [
        [-0.45, -0.25, 0.1, 0.36],
        [0.45, -0.25, 0.1, 0.36],
        [-0.42, 0.32, -0.28, 0.36],
        [0.42, 0.32, -0.28, 0.36],
        [0, 0, -0.1, 0.4],
      ],
      scale: 0.95,
    },
    clip: {
      meshes: [{ geo: parts.trimClip() }],
      balls: [
        [0, 0.5, 0, 0.46],
        [0, 0, 0, 0.36],
        [0, -0.5, 0, 0.32],
      ],
      scale: 0.82,
    },
    shifter: {
      meshes: [{ geo: shift.body }, { geo: shift.mark, mark: true }],
      balls: [
        [0, 0.02, 0, 0.66],
        [0, -0.75, 0, 0.32],
      ],
      scale: 0.95,
    },
    gauge: {
      meshes: [{ geo: dial.body }, { geo: dial.mark, mark: true }],
      balls: [...ringOf(6, 0.42, 0.42, 0.08), [0, -0.1, -0.68, 0.34]],
      scale: 0.95,
    },
    knob: { meshes: [{ geo: parts.knob() }], balls: [[0, 0, 0, 0.7]], scale: 0.72 },
  } satisfies Record<string, Model>;

  const mats = {
    green: plastic(GREEN),
    paper: plastic(PAPER),
    dark: plastic(GRAPHITE, { roughness: 0.38 }),
  };
  type Tone = keyof typeof mats;

  const cast: [keyof typeof models, Tone][] = [
    ["rim", "paper"],
    ["shifter", "green"],
    ["impeller", "dark"],
    ["gauge", "dark"],
    ["duct", "green"],
    ["gear", "paper"],
    ["clip", "paper"],
    ["bracket", "dark"],
    ["impeller", "green"],
    ["knob", "paper"],
    ["rim", "dark"],
    ["gear", "green"],
    ["duct", "paper"],
    ["clip", "green"],
    ["shifter", "dark"],
    ["bracket", "paper"],
    ["knob", "dark"],
  ];

  const world = new CANNON.World({ gravity: new CANNON.Vec3(0, 0, 0) });
  world.allowSleep = false;
  (world.solver as CANNON.GSSolver).iterations = 6;
  world.defaultContactMaterial.friction = 0.18;
  world.defaultContactMaterial.restitution = 0.15;

  const center = new CANNON.Vec3(0, 0, 0);
  const actors = cast.slice(0, small ? 12 : cast.length).map(([name, tone], i) => {
    const m: Model = models[name];
    const group = new THREE.Group();
    group.scale.setScalar(m.scale);
    for (const part of m.meshes) {
      const mat = part.mark ? (tone === "dark" ? mats.green : mats.paper) : mats[tone];
      const mesh = new THREE.Mesh(part.geo, mat);
      mesh.castShadow = mesh.receiveShadow = true;
      group.add(mesh);
    }
    scene.add(group);

    const body = new CANNON.Body({
      mass: m.scale,
      linearDamping: 0.55,
      angularDamping: 0.45,
    });
    for (const [x, y, z, r] of m.balls) {
      body.addShape(
        new CANNON.Sphere(r * m.scale),
        new CANNON.Vec3(x * m.scale, y * m.scale, z * m.scale),
      );
    }
    // Entran volando desde fuera de cuadro, repartidas en espiral.
    const a = i * 2.4;
    const far = 7 + (i % 5) * 1.6;
    body.position.set(Math.cos(a) * far, Math.sin(a) * far, -3 + (i % 4));
    body.quaternion.setFromEuler(a, a * 1.7, a * 0.6);
    body.angularVelocity.set(Math.sin(a) * 2, Math.cos(a) * 2, 1);
    world.addBody(body);
    return { group, body };
  });

  const finger = new CANNON.Body({ type: CANNON.Body.KINEMATIC, mass: 0 });
  finger.addShape(new CANNON.Sphere(0.85));
  finger.position.set(0, 0, 40);
  world.addBody(finger);

  const ray = new THREE.Vector3();
  const touch = new THREE.Vector3(0, 0, 40);
  let viewW = 1;
  let viewH = 1;
  let baseZ = 14;
  let wide = true;
  let progress = 0;
  const f = new CANNON.Vec3();

  const pull = (strength: number) => {
    for (const { body } of actors) {
      center.vsub(body.position, f);
      const d = Math.max(f.length(), 0.001);
      f.scale((strength * body.mass * Math.min(d, 2.4)) / d, f);
      f.z *= 1.5; // cúmulo algo más plano hacia la cámara
      body.applyForce(f);
    }
  };
  // Par suave para que cada pieza enseñe su cara (+Y local) a la cámara
  const face = new CANNON.Vec3();
  const goal = new CANNON.Vec3();
  const upAxis = new CANNON.Vec3(0, 1, 0);
  const present = (strength: number) => {
    actors.forEach(({ body }, i) => {
      body.quaternion.vmult(upAxis, face);
      goal.set(Math.sin(i * 1.9) * 0.75, 0.35 + Math.cos(i * 2.3) * 0.5, 1);
      goal.normalize();
      face.cross(goal, f);
      f.scale(strength * body.mass, f);
      body.torque.vadd(f, body.torque);
    });
  };
  const sync = () => {
    for (const { group, body } of actors) {
      group.position.copy(body.position as unknown as THREE.Vector3);
      group.quaternion.copy(body.quaternion as unknown as THREE.Quaternion);
    }
  };

  let settled = false;
  return {
    scene,
    camera,
    background: INK,
    resize(w, h) {
      wide = w / h > 1;
      camera.aspect = w / h;
      baseZ = wide ? 12.9 : 16.5;
      viewH = 2 * Math.tan(THREE.MathUtils.degToRad(16)) * baseZ;
      viewW = viewH * camera.aspect;
      camera.updateProjectionMatrix();
      settled = false;
    },
    update({ dt, time, signal, reduced: still }: Frame) {
      progress = damp(progress, signal.hero, 6, dt);
      center.set(wide ? viewW * 0.2 : viewW * 0.08, wide ? viewH * 0.05 : viewH * 0.19, 0);
      camera.position.set(0, 0, baseZ - progress * 3.4);
      camera.rotation.z = progress * 0.1;

      if (reduced || still) {
        if (!settled) {
          for (let i = 0; i < 420; i++) {
            pull(9);
            present(2.6);
            world.step(1 / 60);
          }
          sync();
          settled = true;
        }
        return;
      }

      // El cursor es una esfera cinemática sobre el plano del cúmulo.
      if (signal.pointer.active) {
        ray.set(signal.pointer.x, signal.pointer.y, 0.5).unproject(camera);
        ray.sub(camera.position).normalize();
        touch
          .copy(camera.position)
          .addScaledVector(ray, (0.9 - camera.position.z) / ray.z);
      } else touch.z = 40;
      if (finger.position.z > 20 || touch.z > 20) {
        finger.position.set(touch.x, touch.y, touch.z);
        finger.velocity.setZero();
      } else {
        const k = 1 / Math.max(dt, 1 / 120);
        finger.velocity.set(
          THREE.MathUtils.clamp((touch.x - finger.position.x) * k * 0.35, -16, 16),
          THREE.MathUtils.clamp((touch.y - finger.position.y) * k * 0.35, -16, 16),
          0,
        );
      }

      pull(8.5 + Math.sin(time * 0.7) * 1.2 - progress * 5);
      present(2.6 * (1 - progress));
      const spin = 0.22 + Math.min(Math.abs(signal.velocity) * 0.05, 1.6);
      for (const { body } of actors) {
        // Giro lento del conjunto; el scroll lo acelera.
        body.applyForce(
          f.set(
            -(body.position.y - center.y) * spin,
            (body.position.x - center.x) * spin + progress * 2.4,
            0,
          ),
        );
      }
      world.step(1 / 60, dt, 3);
      sync();
    },
  };
}
