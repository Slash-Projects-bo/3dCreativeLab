import * as THREE from "three";

export const INK = "#1a1a1a";
export const GRAPHITE = "#343834";
export const PAPER = "#f1f6ed";
export const GREEN = "#01ac28";

type PlasticOptions = {
  /** Capas por unidad de escena. */
  layers?: number;
  /** Relieve de las capas. */
  relief?: number;
  roughness?: number;
  axis?: THREE.Vector3;
};

export type Plastic = THREE.MeshPhysicalMaterial & {
  layerUniforms: {
    uLayers: { value: number };
    uRelief: { value: number };
    uAxis: { value: THREE.Vector3 };
    uCut: { value: number };
    uHeat: { value: number };
  };
};

/**
 * Plástico impreso: un material físico al que se le ondula la normal a lo
 * largo del eje de impresión, para que se lean las capas como en una pieza real.
 * uCut/uHeat encienden el borde recién depositado durante la impresión.
 */
export function plastic(color: string, o: PlasticOptions = {}): Plastic {
  const mat = new THREE.MeshPhysicalMaterial({
    color,
    roughness: o.roughness ?? 0.46,
    metalness: 0,
    clearcoat: 0.25,
    clearcoatRoughness: 0.45,
  }) as Plastic;

  mat.layerUniforms = {
    uLayers: { value: o.layers ?? 24 },
    uRelief: { value: o.relief ?? 0.22 },
    uAxis: { value: o.axis ?? new THREE.Vector3(0, 1, 0) },
    uCut: { value: 1e4 },
    uHeat: { value: 0 },
  };

  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, mat.layerUniforms);
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        `#include <common>
        uniform vec3 uAxis;
        varying float vLayer;
        varying vec3 vAxisView;`,
      )
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        vLayer = dot(position, uAxis);
        vAxisView = normalMatrix * uAxis;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
        uniform float uLayers;
        uniform float uRelief;
        uniform float uCut;
        uniform float uHeat;
        varying float vLayer;
        varying vec3 vAxisView;`,
      )
      .replace(
        "#include <normal_fragment_maps>",
        `#include <normal_fragment_maps>
        float layerPhase = vLayer * uLayers;
        float layerFade = 1.0 - smoothstep(0.18, 0.6, fwidth(layerPhase));
        normal = normalize(normal + normalize(vAxisView) * sin(layerPhase * 6.28318) * uRelief * layerFade);`,
      )
      .replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>
        totalEmissiveRadiance += vec3(0.55, 1.0, 0.45) * uHeat * smoothstep(0.09, 0.0, uCut - vLayer);`,
      );
  };
  mat.customProgramCacheKey = () => "plastic-layers";
  return mat;
}

/** Estudio con paneles de luz: da los reflejos largos sin cargar un HDR. */
export function studioEnvironment(renderer: THREE.WebGLRenderer) {
  const env = new THREE.Scene();
  const geo = new THREE.BoxGeometry(1, 1, 1);
  const mats: THREE.Material[] = [];
  const panel = (
    color: number,
    power: number,
    pos: [number, number, number],
    scale: [number, number, number],
  ) => {
    const m = new THREE.MeshBasicMaterial({ color });
    m.color.multiplyScalar(power);
    mats.push(m);
    const mesh = new THREE.Mesh(geo, m);
    mesh.position.set(...pos);
    mesh.scale.set(...scale);
    mesh.lookAt(0, 0, 0);
    env.add(mesh);
  };
  const shell = new THREE.MeshBasicMaterial({
    color: 0x2b2e2b,
    side: THREE.BackSide,
  });
  mats.push(shell);
  const room = new THREE.Mesh(geo, shell);
  room.scale.setScalar(30);
  env.add(room);

  panel(0xffffff, 9, [0, 11, 2], [9, 5, 0.2]);
  panel(0xf4fff0, 7, [-11, 3, 4], [2, 10, 0.2]);
  panel(0xffffff, 5, [10, 1, 6], [1.4, 9, 0.2]);
  panel(0x9dffb0, 3, [6, -3, -11], [10, 2, 0.2]);
  panel(0xffffff, 2, [-4, -10, 3], [8, 4, 0.2]);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const target = pmrem.fromScene(env, 0.025);
  pmrem.dispose();
  geo.dispose();
  mats.forEach((m) => m.dispose());
  return target;
}

export function addLights(
  scene: THREE.Scene,
  { key = 2.4, shadow = true, size = 6, shadowMap = 1024 } = {},
) {
  const sun = new THREE.DirectionalLight(0xffffff, key);
  sun.position.set(-4, 8, 7);
  if (shadow) {
    sun.castShadow = true;
    sun.shadow.mapSize.set(shadowMap, shadowMap);
    const c = sun.shadow.camera;
    c.left = c.bottom = -size;
    c.right = c.top = size;
    c.near = 0.5;
    c.far = 26;
    sun.shadow.normalBias = 0.035;
    sun.shadow.radius = 5;
  }
  scene.add(sun, sun.target);
  return sun;
}
