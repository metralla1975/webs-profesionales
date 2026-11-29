import { site } from "@/config/site";
import { Container } from "@/components/ui/container";

export function SiteFooter() {
  const social = Object.entries(site.social).filter(([, url]) => url);
  return (
    <footer className="border-t border-line py-14 text-sm text-muted">
      <Container className="grid gap-10 md:grid-cols-4">
        <div className="md:col-span-2">
          <p className="font-display text-[clamp(4rem,14vw,12rem)] leading-[0.8] tracking-tight text-bone">
            {site.name}
            <span className="text-accent">.</span>
          </p>
        </div>
        <address className="not-italic">
          <p className="mb-3 text-bone">Dónde</p>
          <p>{site.address.street}</p>
          <p>
            {site.address.postalCode} {site.address.city}
          </p>
          <a className="mt-2 inline-block py-1.5 underline-offset-4 hover:text-bone hover:underline" href={site.address.mapsUrl} target="_blank" rel="noopener noreferrer">
            Cómo llegar<span className="sr-only"> (abre en una pestaña nueva)</span>
          </a>
        </address>
        <div>
          <p className="mb-3 text-bone">Contacto</p>
          <a className="block py-1.5 hover:text-bone" href={`tel:${site.contact.phone.replace(/\s/g, "")}`}>{site.contact.phone}</a>
          <a className="block py-1.5 hover:text-bone" href={`mailto:${site.contact.email}`}>{site.contact.email}</a>
          <ul className="mt-3 flex gap-4">
            {social.map(([name, url]) => (
              <li key={name}>
                <a className="inline-block py-1.5 capitalize hover:text-bone" href={url} target="_blank" rel="noopener noreferrer">{name}</a>
              </li>
            ))}
          </ul>
        </div>
      </Container>
      <Container className="mt-14 flex flex-col justify-between gap-2 border-t border-line pt-6 text-xs sm:flex-row">
        <p>© {site.legalName}</p>
        <p>Diseño y desarrollo a medida</p>
      </Container>
    </footer>
  );
}
