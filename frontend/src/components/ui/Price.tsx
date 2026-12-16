import { discountPercent, formatPrice } from "@/lib/format";
import { cn } from "@/lib/utils";

const sizes = { sm: "text-base", md: "text-lg", lg: "text-3xl" };

interface PriceProps {
  price: number;
  compareAtPrice?: number;
  size?: keyof typeof sizes;
  showDiscount?: boolean;
}

export function Price({ price, compareAtPrice, size = "md", showDiscount }: PriceProps) {
  const discount = discountPercent(price, compareAtPrice);
  return (
    <p className="flex flex-wrap items-baseline gap-x-2">
      <span className={cn("font-display font-bold", sizes[size])}>
        {discount > 0 && <span className="sr-only">Now </span>}
        {formatPrice(price)}
      </span>
      {discount > 0 && compareAtPrice && (
        <>
          <span className={cn("text-ink-600", size === "lg" ? "text-lg" : "text-sm")}>
            <span className="sr-only">Was </span>
            <s>{formatPrice(compareAtPrice)}</s>
          </span>
          {showDiscount && <span className="font-semibold text-brand-700">Save {discount}%</span>}
        </>
      )}
    </p>
  );
}
