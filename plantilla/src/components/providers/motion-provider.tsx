"use client";

import { MotionConfig } from "motion/react";
import type { ReactNode } from "react";

/**
 * Con prefers-reduced-motion, Motion anula transformaciones y layout.
 * OJO: opacity, color y clip-path siguen animándose; si una animación de esas
 * no debe verse, usa useReducedMotion() y transition={{ duration: 0 }}. */
export function MotionProvider({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
