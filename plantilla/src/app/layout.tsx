import type { Metadata, Viewport } from "next";
import { Fraunces, Instrument_Sans } from "next/font/google";
import { site } from "@/config/site";
import { businessJsonLd, jsonLdScript } from "@/lib/seo";
import { SmoothScroll } from "@/components/providers/smooth-scroll";
import { MotionProvider } from "@/components/providers/motion-provider";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import "./globals.css";

// Tipografías: cámbialas por proyecto (ver docs/guia-diseno.md → Parejas tipográficas).
const display = Fraunces({
  variable: "--font-display-family",
  subsets: ["latin"],
  axes: ["opsz", "SOFT"],
  style: ["normal", "italic"],
  display: "swap",
});
const body = Instrument_Sans({ variable: "--font-body-family", subsets: ["latin"], display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: `${site.name} — ${site.tagline}`, template: `%s · ${site.name}` },
  description: site.description,
  applicationName: site.name,
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: site.locale,
    url: "/",
    siteName: site.name,
    title: `${site.name} — ${site.tagline}`,
    description: site.description,
  },
  twitter: { card: "summary_large_image" },
  robots: { index: true, follow: true },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#14110f",
  colorScheme: "dark",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang={site.lang} className={`${display.variable} ${body.variable}`} suppressHydrationWarning>
      <head>
        {/* Marca que hay JS antes de pintar: evita el "flash" de contenido que GSAP va a animar */}
        <script dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add('js')" }} />
      </head>
      <body className="min-h-svh">
        <a
          href="#contenido"
          className="fixed left-4 top-4 z-[100] -translate-y-24 rounded-full bg-bone px-5 py-3 text-sm text-ink transition-transform focus:translate-y-0"
        >
          Saltar al contenido
        </a>
        <SmoothScroll />
        <MotionProvider>
          <SiteHeader />
          <main id="contenido">{children}</main>
          <SiteFooter />
        </MotionProvider>
        <script type="application/ld+json" dangerouslySetInnerHTML={jsonLdScript(businessJsonLd())} />
      </body>
    </html>
  );
}
