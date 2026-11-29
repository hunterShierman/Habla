import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

/**
 * Combines conditional class values and merges conflicting Tailwind utilities.
 *
 * @param inputs Class strings, conditional values, or nested class-value collections.
 * @returns A normalized class string with conflicting Tailwind classes resolved.
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
