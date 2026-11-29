import clsx, { type ClassValue } from "clsx";

/** Combina clases condicionales. */
export function cn(...inputs: ClassValue[]) {
  return clsx(inputs);
}
