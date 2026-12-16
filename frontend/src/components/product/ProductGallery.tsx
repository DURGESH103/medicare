"use client";

import { AnimatePresence, m } from "framer-motion";
import Image from "next/image";
import { useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import type { ProductImage } from "@/types/catalog";

interface ProductGalleryProps {
  images: ProductImage[];
  /** Overlaid in the corner, e.g. the wishlist button. */
  action?: ReactNode;
}

export function ProductGallery({ images, action }: ProductGalleryProps) {
  const [index, setIndex] = useState(0);
  const current = images[index];
  return (
    <div className="md:flex md:flex-row-reverse md:gap-4">
      <div className="relative flex-1 overflow-hidden bg-surface max-md:-mx-5 md:rounded-panel">
        <div className="relative aspect-square">
          <AnimatePresence initial={false}>
            <m.div
              key={current.src}
              className="absolute inset-0"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
            >
              <Image
                src={current.src}
                alt={current.alt}
                fill
                loading="eager"
                fetchPriority={index === 0 ? "high" : "auto"}
                sizes="(min-width: 1024px) 44vw, 100vw"
                className="object-cover"
              />
            </m.div>
          </AnimatePresence>
        </div>
        {action && <div className="absolute top-4 right-4">{action}</div>}
      </div>
      {images.length > 1 && (
        <div role="group" aria-label="Product images" className="mt-3 flex gap-3 md:mt-0 md:flex-col">
          {images.map((image, position) => (
            <button
              key={image.src}
              type="button"
              aria-label={`Show image ${position + 1} of ${images.length}`}
              aria-pressed={position === index}
              onClick={() => setIndex(position)}
              className={cn(
                "size-18 overflow-hidden rounded-field ring-inset transition-shadow md:size-20",
                position === index ? "outline-2 outline-offset-2 outline-brand-600" : "opacity-75 hover:opacity-100",
              )}
            >
              <Image src={image.src} alt="" width={80} height={80} className="size-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
