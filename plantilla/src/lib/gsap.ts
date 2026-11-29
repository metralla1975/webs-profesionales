"use client";

/**
 * Punto único de entrada a GSAP. Importa SIEMPRE desde aquí para que los
 * plugins se registren una sola vez y el árbol de dependencias quede limpio.
 * (GSAP y todos sus plugins, incluido SplitText, son gratuitos desde la 3.13.)
 */
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { useGSAP } from "@gsap/react";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger, SplitText, useGSAP);
  gsap.defaults({ ease: "expo.out", duration: 1.1 });
}

/** Media query estándar para envolver animaciones con gsap.matchMedia() */
export const MOTION_OK = "(prefers-reduced-motion: no-preference)";
export const DESKTOP = "(min-width: 1024px)";

export { gsap, ScrollTrigger, SplitText, useGSAP };
