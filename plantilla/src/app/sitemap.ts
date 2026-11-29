import type { MetadataRoute } from "next";
import { site } from "@/config/site";

// Añade aquí cada ruta pública nueva.
const routes = ["", "/privacidad"];

export default function sitemap(): MetadataRoute.Sitemap {
  return routes.map((r) => ({
    url: `${site.url}${r}`,
    changeFrequency: r ? "yearly" : "monthly",
    priority: r ? 0.3 : 1,
  }));
}
