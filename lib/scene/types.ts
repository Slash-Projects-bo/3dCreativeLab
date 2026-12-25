import type * as THREE from "three";

export type ViewName = "hero" | "process" | "vent" | "contact";

/** Estado compartido entre el scroll (GSAP) y las escenas (Three.js). */
export type Signal = Record<ViewName, number> & {
  pointer: { x: number; y: number; active: boolean };
  /** Velocidad de scroll, aprox. en px por cuadro. */
  velocity: number;
};

export type Frame = {
  dt: number;
  time: number;
  signal: Signal;
  width: number;
  height: number;
  /** Posición en px del borde superior de la sección respecto a la ventana. */
  top: number;
  reduced: boolean;
};

export type View = {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  background: string;
  resize(width: number, height: number): void;
  update(f: Frame): void;
};

export const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
/** Progreso 0–1 de `p` dentro del tramo [a, b]. */
export const span = (p: number, a: number, b: number) =>
  clamp01((p - a) / (b - a));
export const smooth = (t: number) => t * t * (3 - 2 * t);
export const damp = (a: number, b: number, lambda: number, dt: number) =>
  a + (b - a) * (1 - Math.exp(-lambda * dt));
