import { ImageResponse } from "next/og";
import { site } from "@/config/site";

export const alt = `${site.name} — ${site.tagline}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** Imagen para compartir en redes (WhatsApp, LinkedIn, X...). Generada en build. */
export default function OgImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 80,
          background: "radial-gradient(circle at 75% 60%, #7a2a12 0%, #14110f 60%)",
          color: "#f2ebe0",
        }}
      >
        <div style={{ fontSize: 28, letterSpacing: 6, textTransform: "uppercase", opacity: 0.7 }}>{site.address.city}</div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 150, lineHeight: 1, letterSpacing: -4 }}>{`${site.name}.`}</div>
          <div style={{ fontSize: 40, marginTop: 20, opacity: 0.85 }}>{site.tagline}</div>
        </div>
      </div>
    ),
    size,
  );
}
