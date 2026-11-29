import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/** Etiqueta pequeña sobre un titular: "(02) — Carta" */
export function Eyebrow({ index, children, className }: { index?: string; children: ReactNode; className?: string }) {
  return (
    <p className={cn("flex items-center gap-3 text-xs font-medium uppercase tracking-[0.22em] text-muted", className)}>
      {index && <span className="tabular-nums text-accent">({index})</span>}
      <span aria-hidden className="h-px w-8 bg-current opacity-50" />
      {children}
    </p>
  );
}
