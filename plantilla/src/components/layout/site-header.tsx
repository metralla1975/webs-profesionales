"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { site } from "@/config/site";
import { cn } from "@/lib/cn";
import { ButtonLink } from "@/components/ui/button";
import { useReducedMotion } from "@/hooks/use-reduced-motion";

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const reduce = useReducedMotion();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    document.documentElement.style.overflow = open ? "hidden" : "";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-50 transition-[background-color,backdrop-filter,border-color] duration-500",
        scrolled || open ? "border-b border-line bg-ink/80 backdrop-blur-md" : "border-b border-transparent",
      )}
    >
      <div className="mx-auto flex h-18 max-w-[110rem] items-center justify-between px-5 sm:px-8 lg:px-12">
        <Link href="/" className="font-display text-2xl tracking-tight" aria-label={`${site.name}, inicio`}>
          {site.name}
          <span className="text-accent">.</span>
        </Link>

        <nav aria-label="Principal" className="hidden md:block">
          <ul className="flex items-center gap-9 text-sm">
            {site.nav.map((item) => (
              <li key={item.href}>
                <a href={item.href} className="relative py-2 text-bone-2 transition-colors hover:text-bone after:absolute after:inset-x-0 after:bottom-0 after:h-px after:origin-right after:scale-x-0 after:bg-current after:transition-transform after:duration-500 hover:after:origin-left hover:after:scale-x-100">
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex items-center gap-3">
          <ButtonLink href="#contacto" className="hidden min-h-11 px-5 sm:inline-flex">
            Reservar mesa
          </ButtonLink>
          <button
            type="button"
            className="relative grid size-12 place-items-center md:hidden"
            aria-expanded={open}
            aria-controls="menu-movil"
            aria-label={open ? "Cerrar menú" : "Abrir menú"}
            onClick={() => setOpen((v) => !v)}
          >
            <span className={cn("absolute h-px w-6 bg-bone transition-transform duration-500 ease-out-expo", open ? "rotate-45" : "-translate-y-1")} />
            <span className={cn("absolute h-px w-6 bg-bone transition-transform duration-500 ease-out-expo", open ? "-rotate-45" : "translate-y-1")} />
          </button>
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <motion.nav
            id="menu-movil"
            aria-label="Menú móvil"
            initial={{ clipPath: "inset(0 0 100% 0)" }}
            animate={{ clipPath: "inset(0 0 0% 0)" }}
            exit={{ clipPath: "inset(0 0 100% 0)" }}
            transition={reduce ? { duration: 0 } : { duration: 0.7, ease: [0.76, 0, 0.24, 1] }}
            className="fixed inset-x-0 top-18 bottom-0 overscroll-contain bg-ink md:hidden"
          >
            <ul className="flex flex-col gap-2 px-5 pt-10">
              {site.nav.map((item, i) => (
                <motion.li key={item.href} initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={reduce ? { duration: 0 } : { delay: 0.15 + i * 0.06, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}>
                  <a href={item.href} onClick={() => setOpen(false)} className="block py-2 font-display text-5xl">
                    {item.label}
                  </a>
                </motion.li>
              ))}
            </ul>
            <div className="absolute inset-x-5 bottom-8 flex flex-col gap-1 text-sm text-muted">
              <a href={`tel:${site.contact.phone.replace(/\s/g, "")}`}>{site.contact.phone}</a>
              <span>
                {site.address.street}, {site.address.city}
              </span>
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
