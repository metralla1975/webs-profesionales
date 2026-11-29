"use client";

import Image from "next/image";
import { useRef } from "react";
import { gsap, useGSAP, MOTION_OK, DESKTOP } from "@/lib/gsap";
import { Eyebrow } from "@/components/ui/eyebrow";
import g1 from "@/assets/images/galeria-1.webp";
import g2 from "@/assets/images/galeria-2.webp";
import g3 from "@/assets/images/galeria-3.webp";
import g4 from "@/assets/images/galeria-4.webp";
import g5 from "@/assets/images/galeria-5.webp";

const SHOTS = [
  { img: g1, alt: "Sala principal con luz cálida al atardecer", caption: "La sala" },
  { img: g2, alt: "Barra de madera frente a la parrilla", caption: "La barra" },
  { img: g3, alt: "Brasas de encina en la parrilla", caption: "El fuego" },
  { img: g4, alt: "Patio interior con mesas", caption: "El patio" },
  { img: g5, alt: "Detalle de la bodega", caption: "La bodega" },
];

/**
 * Escritorio: sección anclada (pin) con desplazamiento horizontal ligado al scroll.
 * Móvil / reduced-motion: carrusel nativo con scroll-snap (accesible y sin JS).
 */
export function Gallery() {
  const section = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const intro = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      gsap.matchMedia().add(`${MOTION_OK} and ${DESKTOP}`, () => {
        const el = track.current!;
        const distance = () => el.scrollWidth - window.innerWidth;
        const tween = gsap.to(el, {
          x: () => -distance(),
          ease: "none",
          scrollTrigger: {
            trigger: section.current,
            start: "top top",
            end: () => `+=${distance()}`,
            pin: true,
            scrub: 0.6,
            invalidateOnRefresh: true,
          },
        });
        // El título se retira mientras entran las fotos (no queda "asomando" entre ellas)
        gsap.to(intro.current, {
          autoAlpha: 0,
          x: -60,
          ease: "none",
          scrollTrigger: { trigger: section.current, start: "top top", end: () => `+=${window.innerWidth * 0.3}`, scrub: true },
        });
        // Zoom sutil de cada imagen mientras cruza la pantalla
        gsap.utils.toArray<HTMLElement>("[data-shot] img").forEach((img) => {
          gsap.fromTo(img, { scale: 1.18 }, {
            scale: 1,
            ease: "none",
            scrollTrigger: { trigger: img, containerAnimation: tween, start: "left right", end: "right left", scrub: true },
          });
        });
      });
    },
    { scope: section },
  );

  return (
    <section ref={section} id="espacio" aria-labelledby="espacio-title" className="relative overflow-hidden py-24 lg:flex lg:h-svh lg:items-center lg:py-0">
      {/* Móvil: título encima del carrusel. Escritorio: fijo a la izquierda; las fotos pasan por encima. */}
      <div ref={intro} className="mb-10 px-5 sm:px-8 lg:absolute lg:bottom-[18vh] lg:left-12 lg:mb-0 lg:w-[27vw] lg:px-0">
        <Eyebrow index="03" className="mb-6">El espacio</Eyebrow>
        <h2 id="espacio-title" className="font-display text-headline font-light">
          Una casa de 1890, <em className="italic text-accent-2">reabierta</em> al fuego.
        </h2>
      </div>
      <div
        ref={track}
        tabIndex={0}
        role="region"
        aria-label="Galería de imágenes del local (desplázate horizontalmente)"
        className="relative z-10 flex snap-x snap-mandatory scroll-px-5 gap-5 overflow-x-auto px-5 pb-4 [scrollbar-width:none] sm:px-8 lg:snap-none lg:gap-8 lg:overflow-visible lg:pb-0 lg:pl-[34vw] lg:pr-12"
      >
        {SHOTS.map((s, i) => (
          <figure key={s.caption} data-shot className={i % 2 ? "shrink-0 snap-start lg:mt-24" : "shrink-0 snap-start"}>
            <div className="relative h-[60svh] w-[78vw] overflow-hidden rounded-2xl sm:w-[45vw] lg:h-[62vh] lg:w-[26vw]">
              <Image src={s.img} alt={s.alt} fill sizes="(min-width:1024px) 26vw, (min-width:640px) 45vw, 78vw" placeholder="blur" className="object-cover" />
            </div>
            <figcaption className="mt-3 flex justify-between text-sm text-muted">
              <span>{s.caption}</span>
              <span className="tabular-nums">0{i + 1}/0{SHOTS.length}</span>
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}
