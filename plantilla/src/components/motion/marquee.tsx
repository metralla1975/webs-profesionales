import { cn } from "@/lib/cn";

/** Cinta infinita sólo con CSS (cero JS). Se detiene con reduced-motion y al pasar el ratón. */
export function Marquee({ items, className }: { items: string[]; className?: string }) {
  const row = (hidden: boolean) => (
    <ul aria-hidden={hidden || undefined} className="flex shrink-0 items-center gap-12 pr-12 motion-safe:animate-[marquee_38s_linear_infinite] group-hover:[animation-play-state:paused]">
      {items.map((it, i) => (
        <li key={i} className="flex items-center gap-12 whitespace-nowrap">
          <span>{it}</span>
          <span aria-hidden className="text-accent">✦</span>
        </li>
      ))}
    </ul>
  );
  return (
    <div className={cn("group flex overflow-hidden", className)}>
      {row(false)}
      {row(true)}
      <style>{`@keyframes marquee{to{transform:translateX(-100%)}}`}</style>
    </div>
  );
}
