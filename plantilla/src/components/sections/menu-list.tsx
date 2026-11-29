"use client";

import Image, { type StaticImageData } from "next/image";
import { useState } from "react";
import { AnimatePresence, motion, useMotionValue, useSpring } from "motion/react";
import { Container } from "@/components/ui/container";
import { Eyebrow } from "@/components/ui/eyebrow";
import { SplitHeading } from "@/components/motion/split-heading";
import p1 from "@/assets/images/plato-1.webp";
import p2 from "@/assets/images/plato-2.webp";
import p3 from "@/assets/images/plato-3.webp";
import p4 from "@/assets/images/plato-4.webp";

type Item = { name: string; note: string; price: string; img: StaticImageData; alt: string };

const ITEMS: Item[] = [
  { name: "Puerro a la brasa", note: "Romesco de avellana, ceniza", price: "14", img: p1, alt: "Puerro asado sobre salsa romesco" },
  { name: "Alcachofa confitada", note: "Yema curada, jamón de bellota", price: "16", img: p2, alt: "Alcachofa abierta con yema curada" },
  { name: "Pescado del día", note: "Al sarmiento, pil-pil de sus espinas", price: "S/M", img: p3, alt: "Pescado entero a la brasa" },
  { name: "Lomo alto madurado", note: "45 días, sal de Cádiz", price: "68/kg", img: p4, alt: "Chuletón de lomo alto en la parrilla" },
];

/**
 * Lista editorial con previsualización de imagen que sigue al cursor (Motion).
 * En táctil se muestra una miniatura fija: nada depende del hover.
 */
export function MenuList() {
  const [active, setActive] = useState<number | null>(null);
  const x = useSpring(useMotionValue(0), { stiffness: 260, damping: 30 });
  const y = useSpring(useMotionValue(0), { stiffness: 260, damping: 30 });

  return (
    <section id="carta" aria-labelledby="carta-title" className="py-24 sm:py-36">
      <Container>
        <div className="mb-14 flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <Eyebrow index="02" className="mb-6">Carta</Eyebrow>
            <SplitHeading id="carta-title" className="font-display text-headline font-light">
            Lo que sale del fuego
            </SplitHeading>
          </div>
          <p className="max-w-xs text-sm text-muted">Selección de temporada. Precios en euros, IVA incluido.</p>
        </div>

        <ul
          className="relative border-t border-line"
          onPointerMove={(e) => {
            if (e.pointerType !== "mouse") return;
            const r = e.currentTarget.getBoundingClientRect();
            x.set(e.clientX - r.left);
            y.set(e.clientY - r.top);
          }}
          onPointerLeave={() => setActive(null)}
        >
          {ITEMS.map((item, i) => (
            <li
              key={item.name}
              onPointerEnter={(e) => e.pointerType === "mouse" && setActive(i)}
              className="group grid grid-cols-[4.5rem_1fr_auto] items-center gap-5 border-b border-line py-6 sm:grid-cols-[3rem_1fr_1fr_auto] sm:py-9 lg:hover:[&_h3]:translate-x-4"
            >
              <Image src={item.img} alt={item.alt} sizes="72px" className="aspect-square rounded-xl object-cover sm:hidden" />
              <span className="hidden text-sm tabular-nums text-muted sm:block">0{i + 1}</span>
              <div className="sm:contents">
                <h3 className="font-display text-2xl transition-transform duration-700 ease-out-expo sm:text-4xl">{item.name}</h3>
                <p className="mt-1 text-sm text-muted sm:mt-0 sm:text-base">{item.note}</p>
              </div>
              <p className="font-display text-xl tabular-nums sm:text-2xl">
                {item.price}
                {/^\d+$/.test(item.price) && <span className="text-muted"> €</span>}
              </p>
            </li>
          ))}

          <AnimatePresence>
            {active !== null && (
              <motion.div
                aria-hidden
                style={{ x, y }}
                initial={{ opacity: 0, scale: 0.85 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.85 }}
                transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                className="pointer-events-none absolute left-0 top-0 z-10 -ml-36 -mt-44 hidden h-88 w-72 overflow-hidden rounded-2xl lg:block"
              >
                <Image src={ITEMS[active].img} alt="" fill sizes="288px" className="object-cover" />
              </motion.div>
            )}
          </AnimatePresence>
        </ul>
      </Container>
    </section>
  );
}
