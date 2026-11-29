"use client";

import { useRef, type ElementType, type ReactNode } from "react";
import { gsap, useGSAP, MOTION_OK } from "@/lib/gsap";

type Props = {
  children: ReactNode;
  as?: ElementType;
  className?: string;
  /** Desplazamiento vertical inicial en px */
  y?: number;
  delay?: number;
  /** Si es true, anima los hijos directos en cascada */
  stagger?: boolean;
  /** true: anima al cargar (contenido del primer pantallazo); false: al entrar en viewport */
  immediate?: boolean;
};

/** Aparición al entrar en viewport. Sin JS o con reduced-motion, el contenido se ve normal. */
export function Reveal({ children, as: Tag = "div", className, y = 40, delay = 0, stagger = false, immediate = false }: Props) {
  const ref = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const el = ref.current!;
      const targets = stagger ? Array.from(el.children) : [el];
      // El contenedor lleva data-reveal (oculto hasta que JS actúa): lo mostramos siempre
      gsap.set(el, { autoAlpha: 1 });
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        gsap.fromTo(
          targets,
          { autoAlpha: 0, y },
          {
            autoAlpha: 1,
            y: 0,
            delay,
            stagger: stagger ? 0.08 : 0,
            scrollTrigger: immediate ? undefined : { trigger: el, start: "top 92%", once: true },
          },
        );
      });
      mm.add("(prefers-reduced-motion: reduce)", () => gsap.set(targets, { autoAlpha: 1 }));
    },
    { scope: ref },
  );

  return (
    <Tag ref={ref} className={className} data-reveal>
      {children}
    </Tag>
  );
}
