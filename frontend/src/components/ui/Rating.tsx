import { Star } from "lucide-react";
import { siteConfig } from "@/config/site";

/** Compact rating used on cards and product pages. Nothing is shown before the first review. */
export function Rating({ value, count }: { value: number; count: number }) {
  if (count === 0) return null;

  return (
    <p className="flex items-center gap-1 text-sm">
      <Star aria-hidden className="size-3.5 fill-star text-star" />
      <span className="sr-only">Rated</span>
      <span className="font-semibold">{value.toFixed(1)}</span>
      <span className="sr-only">out of 5 from</span>
      <span className="text-ink-600 max-[22.5rem]:sr-only">
        ({count.toLocaleString(siteConfig.locale)}
        <span className="sr-only"> reviews</span>)
      </span>
    </p>
  );
}

export function Stars({ value }: { value: number }) {
  return (
    <span role="img" aria-label={`${value} out of 5 stars`} className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map((star) => (
        <Star key={star} aria-hidden className={star <= value ? "size-4 fill-star text-star" : "size-4 text-ink-300"} />
      ))}
    </span>
  );
}
