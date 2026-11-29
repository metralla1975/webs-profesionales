import { site } from "@/config/site";

/** JSON-LD del negocio (schema.org). Google lo usa para fichas enriquecidas. */
export function businessJsonLd() {
  const a = site.address;
  return {
    "@context": "https://schema.org",
    "@type": site.schemaType,
    name: site.name,
    legalName: site.legalName,
    description: site.description,
    url: site.url,
    image: `${site.url}/opengraph-image`,
    telephone: site.contact.phone,
    email: site.contact.email,
    priceRange: site.priceRange,
    servesCuisine: site.servesCuisine,
    address: {
      "@type": "PostalAddress",
      streetAddress: a.street,
      addressLocality: a.city,
      postalCode: a.postalCode,
      addressRegion: a.region,
      addressCountry: a.country,
    },
    geo: { "@type": "GeoCoordinates", latitude: a.geo.lat, longitude: a.geo.lng },
    openingHoursSpecification: site.hours.map((h) => ({
      "@type": "OpeningHoursSpecification",
      dayOfWeek: h.schema.map((d) => `https://schema.org/${dayName(d)}`),
      opens: h.opens,
      closes: h.closes,
    })),
    sameAs: Object.values(site.social).filter(Boolean),
  };
}

function dayName(d: string) {
  return (
    { Mo: "Monday", Tu: "Tuesday", We: "Wednesday", Th: "Thursday", Fr: "Friday", Sa: "Saturday", Su: "Sunday" } as const
  )[d as "Mo"];
}

/** Serializa JSON-LD escapando "<" para evitar inyección de HTML. */
export function jsonLdScript(data: unknown) {
  return { __html: JSON.stringify(data).replace(/</g, "\\u003c") };
}
