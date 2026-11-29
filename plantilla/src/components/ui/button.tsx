import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/cn";

type Variant = "solid" | "outline" | "ghost";

const base =
  "group relative inline-flex min-h-12 items-center justify-center gap-3 overflow-hidden rounded-full px-7 text-sm font-medium tracking-wide transition-colors duration-500 ease-out-expo disabled:pointer-events-none disabled:opacity-50";
const variants: Record<Variant, string> = {
  solid: "bg-bone text-ink hover:bg-accent hover:text-ink",
  outline: "border border-line text-bone hover:border-bone",
  ghost: "text-bone underline-offset-8 hover:underline px-0",
};

function Inner({ children }: { children: ReactNode }) {
  // Texto que "rueda" al hacer hover (dos copias, una oculta a lectores de pantalla)
  return (
    <span className="relative block overflow-hidden">
      <span className="block transition-transform duration-500 ease-out-expo group-hover:-translate-y-full">{children}</span>
      <span aria-hidden className="absolute inset-0 block translate-y-full transition-transform duration-500 ease-out-expo group-hover:translate-y-0">
        {children}
      </span>
    </span>
  );
}

export function Button({ variant = "solid", className, children, ...props }: ComponentProps<"button"> & { variant?: Variant }) {
  return (
    <button className={cn(base, variants[variant], className)} {...props}>
      <Inner>{children}</Inner>
    </button>
  );
}

export function ButtonLink({ variant = "solid", className, children, ...props }: ComponentProps<typeof Link> & { variant?: Variant }) {
  return (
    <Link className={cn(base, variants[variant], className)} {...props}>
      <Inner>{children}</Inner>
    </Link>
  );
}
