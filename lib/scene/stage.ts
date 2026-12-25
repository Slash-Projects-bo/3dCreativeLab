import * as THREE from "three";
import { createContact } from "./contact";
import { createHero } from "./hero";
import { studioEnvironment } from "./materials";
import { createPrint } from "./print";
import type { Signal, View, ViewName } from "./types";
import { createVent } from "./vent";

type Options = {
  canvas: HTMLCanvasElement;
  signal: Signal;
  /** Sección de la página que deja ver cada escena. */
  windows: Record<ViewName, HTMLElement>;
  labels: HTMLElement[];
  reduced: boolean;
};

/**
 * Un único canvas fijo detrás de la página. Las secciones opacas pasan por
 * encima como telones, así que nunca hay más de una escena a la vista.
 */
export class Stage {
  private renderer: THREE.WebGLRenderer;
  private env: THREE.WebGLRenderTarget;
  private views: Partial<Record<ViewName, View>> = {};
  private builders: Record<ViewName, () => View>;
  private width = 0;
  private height = 0;
  private time = 0;
  private maxDpr: number;
  private slow = 0;
  private idle = 0;
  private dead = false;

  constructor(private o: Options) {
    const small = window.innerWidth < 768;
    this.renderer = new THREE.WebGLRenderer({
      canvas: o.canvas,
      antialias: true,
      stencil: true,
      powerPreference: "high-performance",
    });
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.localClippingEnabled = true;
    this.maxDpr = small ? 1.5 : 1.75;
    this.env = studioEnvironment(this.renderer);
    const env = this.env.texture;
    this.builders = {
      hero: () => createHero(env, small, o.reduced),
      process: () => createPrint(env, small),
      vent: () => createVent(env, small, o.labels),
      contact: () => createContact(env, small),
    };
    this.resize();
    this.view("hero");
    this.warm(["process", "vent", "contact"]);
  }

  /** Prepara el resto de escenas en ratos libres para que el scroll no tropiece. */
  private warm(queue: ViewName[]) {
    const next = queue.shift();
    if (!next || this.dead) return;
    const run = () => {
      if (this.dead) return;
      const view = this.view(next);
      this.renderer
        .compileAsync(view.scene, view.camera)
        .catch(() => {})
        .then(() => this.warm(queue));
    };
    this.idle =
      "requestIdleCallback" in window
        ? window.requestIdleCallback(run, { timeout: 2500 })
        : (setTimeout(run, 600) as unknown as number);
  }

  private view(name: ViewName) {
    let v = this.views[name];
    if (!v) {
      v = this.views[name] = this.builders[name]();
      v.resize(this.width, this.height);
    }
    return v;
  }

  private current(): ViewName | null {
    for (const name of Object.keys(this.o.windows) as ViewName[]) {
      const r = this.o.windows[name].getBoundingClientRect();
      // Margen: las esquinas redondeadas de los telones asoman un poco antes
      if (r.bottom > -60 && r.top < this.height + 60) return name;
    }
    return null;
  }

  resize() {
    // El canvas mide 100lvh: no cambia al esconderse la barra del móvil
    this.width = this.o.canvas.clientWidth || window.innerWidth;
    this.height = this.o.canvas.clientHeight || window.innerHeight;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, this.maxDpr));
    this.renderer.setSize(this.width, this.height, false);
    for (const v of Object.values(this.views)) v.resize(this.width, this.height);
  }

  frame(dtRaw: number) {
    const name = this.current();
    if (!name) return;
    const dt = Math.min(dtRaw, 0.05);
    this.time += dt;
    // Si el equipo no llega, baja la resolución antes que los cuadros
    this.slow = this.slow * 0.96 + (dtRaw > 0.026 && dtRaw < 0.2 ? 0.04 : 0);
    if (this.slow > 0.6 && this.maxDpr > 1) {
      this.maxDpr = Math.max(1, this.maxDpr - 0.25);
      this.slow = 0;
      this.resize();
    }
    const v = this.view(name);
    v.update({
      dt,
      time: this.time,
      signal: this.o.signal,
      width: this.width,
      height: this.height,
      top: this.o.windows[name].getBoundingClientRect().top,
      reduced: this.o.reduced,
    });
    this.renderer.setClearColor(v.background, 1);
    this.renderer.render(v.scene, v.camera);
  }

  dispose() {
    this.dead = true;
    if ("cancelIdleCallback" in window) window.cancelIdleCallback(this.idle);
    else clearTimeout(this.idle);
    for (const v of Object.values(this.views)) {
      v.scene.traverse((obj) => {
        const m = obj as THREE.Mesh;
        m.geometry?.dispose();
        for (const mat of [m.material].flat()) mat?.dispose();
      });
    }
    this.env.dispose();
    this.renderer.dispose();
  }
}
