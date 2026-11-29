"use client";

import { useRef } from "react";
import { gsap, useGSAP, SplitText, MOTION_OK } from "@/lib/gsap";
import { Container } from "@/components/ui/container";
import { Eyebrow } from "@/components/ui/eyebrow";

const TEXT =
  "No tenemos prisa. La encina tarda dos horas en hacerse brasa, el pescado llega cada mañana de Barbate y la carta cambia cuando cambia el mercado. Lo demás es fuego, sal y paciencia.";

/** Texto que se "ilumina" palabra a palabra conforme haces scroll (scrub). */
export function Manifesto() {
  const ref = useRef<HTMLParagraphElement>(null);

  useGSAP(
    () => {
      gsap.matchMedia().add(MOTION_OK, () => {
        const split = SplitText.create(ref.current!, { type: "words", aria: "none" });
        gsap.fromTo(
          split.words,
          { opacity: 0.15 },
          {
            opacity: 1,
            stagger: 0.1,
            ease: "none",
            scrollTrigger: { trigger: ref.current, start: "top 80%", end: "bottom 45%", scrub: true },
          },
        );
        return () => split.revert();
      });
    },
    { scope: ref },
  );

  return (
    <section id="cocina" aria-labelledby="cocina-title" className="py-32 sm:py-48">
      <Container className="grid gap-10 lg:grid-cols-12">
        <div className="lg:col-span-3">
          <Eyebrow index="01">
            <span id="cocina-title">La cocina</span>
          </Eyebrow>
        </div>
        <p ref={ref} className="font-display text-headline font-light text-balance lg:col-span-9">
          {TEXT}
        </p>
      </Container>
    </section>
  );
}
