import type { Metadata } from "next";
import { site } from "@/config/site";
import { Container } from "@/components/ui/container";

export const metadata: Metadata = {
  title: "Política de privacidad",
  alternates: { canonical: "/privacidad" },
};

// TEXTO BASE ORIENTATIVO: revísalo con el cliente / asesoría legal (RGPD y LOPDGDD).
export default function Privacidad() {
  return (
    <article className="py-36">
      <Container className="max-w-3xl">
        <h1 className="font-display text-headline font-light">Política de privacidad</h1>
        <div className="mt-12 grid gap-6 text-bone-2 [&_h2]:mt-6 [&_h2]:font-display [&_h2]:text-2xl [&_h2]:text-bone">
          <p>Responsable: {site.legalName}. Contacto: {site.contact.email}.</p>
          <h2>Finalidad</h2>
          <p>Atender las solicitudes enviadas mediante el formulario de contacto o reservas.</p>
          <h2>Legitimación</h2>
          <p>Consentimiento del interesado al enviar el formulario.</p>
          <h2>Conservación</h2>
          <p>Los datos se conservan el tiempo necesario para atender la solicitud y cumplir obligaciones legales.</p>
          <h2>Derechos</h2>
          <p>Puedes ejercer tus derechos de acceso, rectificación, supresión, oposición, limitación y portabilidad escribiendo a {site.contact.email}. También puedes reclamar ante la AEPD (aepd.es).</p>
        </div>
      </Container>
    </article>
  );
}
