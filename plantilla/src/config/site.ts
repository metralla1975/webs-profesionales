/**
 * Datos del negocio: ÚNICA fuente de verdad para textos de contacto, SEO y
 * datos estructurados (JSON-LD). Al crear un proyecto nuevo, empieza por aquí.
 *
 * Los datos actuales son de un restaurante FICTICIO de demostración.
 */
export const site = {
  name: "Lumbre",
  legalName: "Lumbre Cocina de Brasa S.L.",
  tagline: "Cocina de brasa y producto de temporada",
  description:
    "Restaurante de cocina a la brasa en el centro de Sevilla. Producto de temporada, fuego de encina y una bodega pequeña y honesta.",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  locale: "es_ES",
  lang: "es",
  /** Tipo schema.org: Restaurant, HairSalon, BeautySalon, LocalBusiness, Organization, Store... */
  schemaType: "Restaurant",
  priceRange: "€€€",
  servesCuisine: ["Mediterránea", "Brasa"],
  contact: {
    phone: "+34 954 000 000",
    email: "reservas@lumbre.example",
    whatsapp: "34600000000",
  },
  address: {
    street: "Calle Ejemplo 12",
    city: "Sevilla",
    postalCode: "41001",
    region: "Andalucía",
    country: "ES",
    mapsUrl: "https://maps.google.com/?q=Sevilla",
    geo: { lat: 37.3891, lng: -5.9845 },
  },
  hours: [
    { days: "Martes a jueves", time: "13:30–16:00 · 20:30–23:30", schema: ["Tu", "We", "Th"], opens: "13:30", closes: "23:30" },
    { days: "Viernes y sábado", time: "13:30–16:30 · 20:30–00:00", schema: ["Fr", "Sa"], opens: "13:30", closes: "00:00" },
    { days: "Domingo", time: "13:30–16:30", schema: ["Su"], opens: "13:30", closes: "16:30" },
  ],
  social: {
    instagram: "https://instagram.com/",
    tiktok: "",
    facebook: "",
  },
  nav: [
    { label: "Cocina", href: "#cocina" },
    { label: "Carta", href: "#carta" },
    { label: "Espacio", href: "#espacio" },
    { label: "Reservas", href: "#contacto" },
  ],
} as const;

export type Site = typeof site;
