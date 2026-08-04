import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/**
 * Utility to merge Tailwind classes conditionally.
 * 
 * Combines `clsx` (conditional classes) and `tailwind-merge` (deduplication/override logic).
 * 
 * @param inputs - Class names or conditional objects
 * @returns Merged class string
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
