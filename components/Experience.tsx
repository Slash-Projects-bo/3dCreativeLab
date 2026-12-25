"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import Lenis from "lenis";
import "lenis/dist/lenis.css";
import type { Stage } from "@/lib/scene/stage";
import type { Signal, ViewName } from "@/lib/scene/types";

const LAYERS = 240;

/**
 * Conecta la página (HTML del servidor) con el movimiento: scroll suave,
 * animaciones GSAP y el canvas de Three.js. Todo el texto existe sin esto.
 */
export function Experience() {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    gsap.registerPlugin(ScrollTrigger, SplitText);

    const root = document.documentElement;
    const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!;
    const $$ = <T extends HTMLElement>(s: string) =>
      Array.from(document.querySelectorAll<T>(s));
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const signal: Signal = {
      hero: 0,
      process: 0,
      vent: 0,
      contact: 0,
      pointer: { x: 0, y: 0, active: false },
      velocity: 0,
    };

    // ── Escena 3D, cargada aparte para no retrasar el texto
    let stage: Stage | null = null;
    let dead = false;
    import("@/lib/scene/stage")
      .then(({ Stage }) => {
        if (dead) return;
        stage = new Stage({
          canvas: el,
          signal,
          reduced,
          windows: {
            hero: $("#inicio"),
            process: $("#proceso"),
            vent: $("#despiece"),
            contact: $("#contacto"),
          },
          labels: $$("[data-vent-label]"),
        });
        root.classList.add("has-3d");
      })
      .catch(() => root.classList.add("no-3d"));

    // ── Scroll suave sincronizado con GSAP
    let lenis: Lenis | null = null;
    if (!reduced) {
      lenis = new Lenis({ anchors: true, lerp: 0.11 });
      lenis.on("scroll", (l: Lenis) => {
        signal.velocity = l.velocity;
        ScrollTrigger.update();
      });
    }
    const tick = (time: number, delta: number) => {
      lenis?.raf(time * 1000);
      stage?.frame(delta / 1000);
    };
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    let lastWidth = window.innerWidth;
    let lastHeight = window.innerHeight;
    const onResize = () => {
      // En táctil el alto cambia al esconderse la barra: se ignora
      const touch = window.matchMedia("(pointer: coarse)").matches;
      if (window.innerWidth === lastWidth && (touch || window.innerHeight === lastHeight)) return;
      lastWidth = window.innerWidth;
      lastHeight = window.innerHeight;
      stage?.resize();
    };
    const onMove = (e: PointerEvent) => {
      signal.pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      signal.pointer.y = 1 - (e.clientY / window.innerHeight) * 2;
      signal.pointer.active = e.pointerType === "mouse" || e.buttons > 0;
    };
    const onLeave = () => (signal.pointer.active = false);
    window.addEventListener("resize", onResize);
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerup", onLeave);
    document.addEventListener("pointerleave", onLeave);

    let lastY = window.scrollY;
    const header = $("[data-header]");
    const surfaces = $$("[data-surface]").reverse();
    const onScroll = () => {
      const y = window.scrollY;
      // La cabecera toma el color de la sección que tiene debajo
      const under = surfaces.find((s) => s.getBoundingClientRect().top <= 40);
      header.dataset.on = under?.dataset.surface ?? "ink";
      header.toggleAttribute("data-solid", y > window.innerHeight * 0.8);
      if (Math.abs(y - lastY) > 2) header.toggleAttribute("data-hidden", y > lastY && y > 160);
      lastY = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    // ── Animaciones
    const ctx = gsap.context(() => {
      const track = (name: ViewName, start: string, end: string, onUpdate?: (p: number) => void) =>
        ScrollTrigger.create({
          trigger: name === "hero" ? "#inicio" : name === "process" ? "#proceso" : name === "vent" ? "#despiece" : "#contacto",
          start,
          end,
          onUpdate: (st) => {
            signal[name] = st.progress;
            onUpdate?.(st.progress);
          },
          onRefresh: (st) => {
            signal[name] = st.progress;
            onUpdate?.(st.progress);
          },
        });

      track("hero", "top top", "bottom top");
      track("vent", "top top", "bottom bottom");
      track("contact", "top 85%", "top 10%");

      const steps = $$("[data-step]");
      const bounds = [0, 0.24, 0.45, 0.82, 1.01];
      const counter = $("[data-layer]");
      const bar = $("[data-layer-bar]");
      track("process", "top top", "bottom bottom", (p) => {
        steps.forEach((s, i) => {
          s.toggleAttribute("data-active", p >= bounds[i] && p < bounds[i + 1]);
          s.toggleAttribute("data-past", p >= bounds[i + 1]);
        });
        const k = Math.min(1, Math.max(0, (p - 0.46) / 0.34));
        counter.textContent = String(Math.round(k * LAYERS));
        bar.style.transform = `scaleY(${k})`;
      });

      // En la lista de piezas cada fila ya es un botón de WhatsApp
      ScrollTrigger.create({
        trigger: "#piezas",
        start: "top 60%",
        end: "bottom 85%",
        toggleClass: { targets: "[data-float]", className: "is-muted" },
      });
      ScrollTrigger.create({
        trigger: "#inicio",
        start: "bottom 60%",
        endTrigger: "#contacto",
        end: "top 60%",
        toggleClass: { targets: "[data-float]", className: "is-on" },
      });

      if (reduced) {
        return;
      }

      // Entrada del hero
      SplitText.create("[data-hero-title]", {
        type: "lines",
        mask: "lines",
        linesClass: "line",
        autoSplit: true,
        onSplit: (s) =>
          gsap.from(s.lines, {
            yPercent: 105,
            duration: 1.25,
            stagger: 0.1,
            ease: "expo.out",
            delay: 0.15,
          }),
      });
      gsap.from("[data-hero-item]", {
        y: 24,
        autoAlpha: 0,
        duration: 0.9,
        stagger: 0.08,
        delay: 0.65,
        ease: "power3.out",
      });
      gsap.to("[data-hero-copy]", {
        yPercent: -18,
        ease: "none",
        scrollTrigger: { trigger: "#inicio", start: "top top", end: "bottom top", scrub: true },
      });

      // Manifiesto: las palabras se encienden con el scroll
      SplitText.create("[data-manifest]", {
        type: "words",
        autoSplit: true,
        onSplit: (s) =>
          gsap.fromTo(
            s.words,
            { opacity: 0.14 },
            {
              opacity: 1,
              stagger: 0.05,
              ease: "none",
              scrollTrigger: { trigger: "[data-manifest]", start: "top 78%", end: "bottom 48%", scrub: true },
            },
          ),
      });

      // Foto que se abre hasta ocupar la pantalla
      gsap.fromTo(
        "[data-reel]",
        { clipPath: "inset(14% 30% 14% 30% round 28px)" },
        {
          clipPath: "inset(0% 0% 0% 0% round 28px)",
          ease: "none",
          scrollTrigger: { trigger: "[data-reel]", start: "top 88%", end: "center 52%", scrub: true },
        },
      );
      gsap.fromTo(
        "[data-reel] img",
        { scale: 1.35 },
        {
          scale: 1,
          ease: "none",
          scrollTrigger: { trigger: "[data-reel]", start: "top 88%", end: "bottom 30%", scrub: true },
        },
      );

      // Títulos de sección
      $$("[data-title]").forEach((t) =>
        SplitText.create(t, {
          type: "lines",
          mask: "lines",
          linesClass: "line",
          autoSplit: true,
          onSplit: (s) =>
            gsap.from(s.lines, {
              yPercent: 105,
              duration: 1.1,
              stagger: 0.08,
              ease: "expo.out",
              scrollTrigger: { trigger: t, start: "top 86%", once: true },
            }),
        }),
      );

      // Filas de piezas: cada miniatura gira al pasar por la pantalla
      $$("[data-row]").forEach((row) => {
        gsap.fromTo(
          row.querySelector("img"),
          { rotate: -28, scale: 0.72 },
          {
            rotate: 10,
            scale: 1,
            ease: "none",
            scrollTrigger: { trigger: row, start: "top 100%", end: "bottom 35%", scrub: 0.6 },
          },
        );
      });

      // Barras de temperatura
      gsap.from("[data-heat]", {
        scaleX: 0,
        duration: 1.3,
        stagger: 0.09,
        ease: "expo.out",
        scrollTrigger: { trigger: "[data-heat-table]", start: "top 72%", once: true },
      });

      // Galería horizontal, solo donde hay ancho y puntero para disfrutarla
      const mm = gsap.matchMedia();
      mm.add("(min-width: 900px)", () => {
        const strip = $("[data-strip]");
        const dist = () => strip.scrollWidth - window.innerWidth;
        const tween = gsap.to(strip, {
          x: () => -dist(),
          ease: "none",
          scrollTrigger: {
            trigger: "#taller",
            start: "top top",
            end: () => `+=${dist()}`,
            pin: "[data-strip-pin]",
            scrub: true,
            invalidateOnRefresh: true,
          },
        });
        $$("[data-shot] img").forEach((img) =>
          gsap.fromTo(
            img,
            { xPercent: -7 },
            {
              xPercent: 7,
              ease: "none",
              scrollTrigger: {
                trigger: img.parentElement,
                containerAnimation: tween,
                start: "left right",
                end: "right left",
                scrub: true,
              },
            },
          ),
        );
      });

      // Botones con imán
      mm.add("(hover: hover) and (pointer: fine)", () => {
        const off = $$("[data-magnet]").map((b) => {
          const x = gsap.quickTo(b, "x", { duration: 0.5, ease: "power3.out" });
          const y = gsap.quickTo(b, "y", { duration: 0.5, ease: "power3.out" });
          const move = (e: PointerEvent) => {
            const r = b.getBoundingClientRect();
            x((e.clientX - r.left - r.width / 2) * 0.25);
            y((e.clientY - r.top - r.height / 2) * 0.3);
          };
          const out = () => {
            x(0);
            y(0);
          };
          b.addEventListener("pointermove", move);
          b.addEventListener("pointerleave", out);
          return () => {
            b.removeEventListener("pointermove", move);
            b.removeEventListener("pointerleave", out);
          };
        });
        return () => off.forEach((f) => f());
      });
    });

    // Las secciones con pin cambian el alto de la página: se ordenan y recalculan
    ScrollTrigger.sort();
    ScrollTrigger.refresh();

    return () => {
      dead = true;
      gsap.ticker.remove(tick);
      ctx.revert();
      lenis?.destroy();
      stage?.dispose();
      window.removeEventListener("resize", onResize);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onLeave);
      document.removeEventListener("pointerleave", onLeave);
      root.classList.remove("has-3d", "no-3d");
    };
  }, []);

  return <canvas ref={canvas} className="stage" aria-hidden="true" />;
}
