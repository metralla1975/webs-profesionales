"use client";

import { useRef, type ElementType, type ReactNode } from "react";
import { gsap, useGSAP, SplitText, MOTION_OK } from "@/lib/gsap";

type Props = {
  children: ReactNode;
  as?: ElementType;
  /** id del titular (para aria-labelledby). Va en el elemento, nunca en un span interno. */
  id?: string;
  className?: string;
  /** "load": al cargar (hero). "scroll": al entrar en pantalla. */
  trigger?: "load" | "scroll";
  delay?: number;
};

/**
 * Titular que se revela por líneas con máscara (efecto editorial).
 * SplitText mantiene el texto accesible (aria) y se re-divide al cambiar el ancho.
 */
export function SplitHeading({ children, as: Tag = "h2", id, className, trigger = "scroll", delay = 0 }: Props) {
  const ref = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const el = ref.current!;
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        const split = SplitText.create(el, {
          type: "lines",
          mask: "lines",
          linesClass: "split-line",
          autoSplit: true,
          onSplit(self) {
            gsap.set(el, { autoAlpha: 1 });
            return gsap.from(self.lines, {
              yPercent: 110,
              duration: 1.3,
              stagger: 0.09,
              delay,
              ease: "expo.out",
              scrollTrigger: trigger === "scroll" ? { trigger: el, start: "top 85%", once: true } : undefined,
            });
          },
        });
        return () => split.revert();
      });
      mm.add("(prefers-reduced-motion: reduce)", () => gsap.set(el, { autoAlpha: 1 }));
    },
    { scope: ref },
  );

  return (
    <Tag ref={ref} id={id} className={className} data-reveal>
      {children}
    </Tag>
  );
}
