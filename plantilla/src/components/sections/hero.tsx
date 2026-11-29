import Image from "next/image";
import { site } from "@/config/site";
import { Container } from "@/components/ui/container";
import { ButtonLink } from "@/components/ui/button";
import { SplitHeading } from "@/components/motion/split-heading";
import { Parallax } from "@/components/motion/parallax";
import { Reveal } from "@/components/motion/reveal";
import { Magnetic } from "@/components/motion/magnetic";
import heroImg from "@/assets/images/hero.webp";

export function Hero() {
  return (
    <section aria-labelledby="hero-title" className="grain relative isolate flex min-h-svh flex-col justify-end overflow-hidden pb-10 pt-32 sm:pb-14">
      <Parallax className="absolute! inset-0 -z-10" amount={8}>
        <Image src={heroImg} alt="" fill priority placeholder="blur" sizes="100vw" className="object-cover opacity-90" />
        <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/40 to-transparent" />
      </Parallax>

      <Container>
        <Reveal immediate as="p" delay={0.3} className="mb-6 max-w-xs text-sm text-bone-2">
          {site.address.city} · Desde 2019 · Fuego de encina
        </Reveal>
        <SplitHeading id="hero-title" as="h1" trigger="load" delay={0.1} className="font-display text-display font-light">
            Cocinamos
            <br />
            con <em className="font-normal italic text-accent-2">fuego</em> lento.
        </SplitHeading>

        <div className="mt-10 flex flex-col gap-8 border-t border-line pt-8 sm:flex-row sm:items-end sm:justify-between">
          <Reveal immediate as="p" delay={0.6} className="max-w-md text-lead text-bone-2 text-pretty">
            {site.description}
          </Reveal>
          <Reveal immediate delay={0.75} className="flex flex-wrap items-center gap-4">
            <Magnetic>
              <ButtonLink href="#contacto">Reservar mesa</ButtonLink>
            </Magnetic>
            <ButtonLink href="#carta" variant="outline">
              Ver la carta
            </ButtonLink>
          </Reveal>
        </div>
      </Container>
    </section>
  );
}
