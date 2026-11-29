import { site } from "@/config/site";
import { Container } from "@/components/ui/container";
import { Eyebrow } from "@/components/ui/eyebrow";
import { SplitHeading } from "@/components/motion/split-heading";
import { Reveal } from "@/components/motion/reveal";
import { ContactForm } from "@/components/forms/contact-form";

export function Contact() {
  return (
    <section id="contacto" aria-labelledby="contacto-title" className="scroll-mt-20 py-24 sm:py-36">
      <Container className="grid gap-16 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <Eyebrow index="04" className="mb-6">Reservas</Eyebrow>
          <SplitHeading id="contacto-title" className="font-display text-headline font-light">
            Guárdanos un hueco en tu semana.
          </SplitHeading>

          <Reveal stagger className="mt-12 grid gap-8 text-sm sm:grid-cols-2 lg:grid-cols-1">
            <dl className="grid gap-3">
              {site.hours.map((h) => (
                <div key={h.days} className="flex justify-between gap-6 border-b border-line pb-3">
                  <dt className="text-muted">{h.days}</dt>
                  <dd className="text-right tabular-nums">{h.time}</dd>
                </div>
              ))}
            </dl>
            <div className="grid gap-2">
              <a className="font-display text-3xl hover:text-accent-2" href={`tel:${site.contact.phone.replace(/\s/g, "")}`}>
                {site.contact.phone}
              </a>
              <a
                className="inline-block py-2 text-bone-2 underline-offset-4 hover:underline"
                href={`https://wa.me/${site.contact.whatsapp}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                Escríbenos por WhatsApp<span className="sr-only"> (abre en una pestaña nueva)</span>
              </a>
            </div>
          </Reveal>
        </div>

        <div className="lg:col-span-6 lg:col-start-7">
          <ContactForm />
        </div>
      </Container>
    </section>
  );
}
