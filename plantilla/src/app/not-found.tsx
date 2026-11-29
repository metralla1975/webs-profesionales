import { Container } from "@/components/ui/container";
import { ButtonLink } from "@/components/ui/button";

export default function NotFound() {
  return (
    <section className="flex min-h-svh items-center py-32">
      <Container>
        <p className="text-sm uppercase tracking-[0.22em] text-muted">Error 404</p>
        <h1 className="mt-6 font-display text-display font-light">Aquí no hay brasa.</h1>
        <p className="mt-6 max-w-md text-lead text-bone-2">La página que buscas no existe o ha cambiado de sitio.</p>
        <ButtonLink href="/" className="mt-10">Volver al inicio</ButtonLink>
      </Container>
    </section>
  );
}
