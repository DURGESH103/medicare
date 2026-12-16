import Image from "next/image";
import { Reveal } from "@/components/motion/Reveal";
import { ButtonLink } from "@/components/ui/Button";
import { getProducts } from "@/lib/api";
import { discountPercent } from "@/lib/format";
import { shopHref } from "@/lib/shop-query";

const query = { categories: ["vitamins-supplements", "nutrition-wellness"], onOffer: true };

export async function PromoBanner() {
  const { results } = await getProducts(query);
  const best = Math.max(0, ...results.map((product) => discountPercent(product.price, product.compareAtPrice)));
  if (best === 0) return null;

  return (
    <section aria-labelledby="promo-heading" className="container-page">
      <Reveal className="on-dark grid overflow-hidden rounded-panel bg-ink-900 text-white md:grid-cols-2">
        <div className="order-2 self-center p-7 md:order-1 md:p-12 lg:p-16">
          <h2 id="promo-heading" className="text-3xl leading-tight md:text-4xl lg:text-5xl">
            Make room for slower mornings
          </h2>
          <p className="mt-4 max-w-md text-white/80 md:text-lg">
            Daily vitamins, plant protein and other small routines, now up to {best}% off.
          </p>
          <ButtonLink href={shopHref(query)} variant="inverse" size="lg" className="mt-7">
            Shop wellness offers
          </ButtonLink>
        </div>
        <div className="relative order-1 h-60 overflow-hidden md:order-2 md:h-auto md:min-h-[26rem] md:rounded-l-full">
          <Image
            src="/images/photos/wellness-morning.webp"
            alt="Woman stretching on her bed beside a bright window"
            fill
            sizes="(min-width: 768px) 50vw, 100vw"
            className="object-cover object-[45%_40%]"
          />
        </div>
      </Reveal>
    </section>
  );
}
