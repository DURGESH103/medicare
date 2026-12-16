import { cn } from "@/lib/utils";

/** The customer's initials. Decorative: their name is always beside it. */
export function Avatar({ name, className }: { name: string; className?: string }) {
  const words = name.trim().split(/\s+/);
  const initials = [words[0], words.length > 1 ? words[words.length - 1] : ""].map((word) => [...word][0] ?? "").join("");
  return (
    <span
      aria-hidden
      className={cn("grid size-12 shrink-0 place-items-center rounded-full bg-brand-600 font-display text-lg font-bold text-white uppercase", className)}
    >
      {initials}
    </span>
  );
}
