"use client";

import { CircleCheck, Phone } from "lucide-react";
import { m } from "framer-motion";
import Image from "next/image";
import { ButtonLink } from "@/components/ui/Button";
import { siteConfig } from "@/config/site";
import { phoneHref } from "@/lib/format";

const EASE = [0.22, 1, 0.36, 1] as const;

const { areas, returnWindowDays } = siteConfig.delivery;
const indicators = [`Delivery ${areas}`, "Pay on delivery", `${returnWindowDays}-day returns`];

/**
 * A giant two-tone capsule: the solid half is a way to reach the team, the
 * other half is the photograph. The halves slide together on load. Entrances
 * only move elements, never hide them, so the first paint is complete.
 */
export function Hero() {
  const { contact, hours } = siteConfig;
  return (
    <section className="overflow-hidden">
      <div className="container-page grid items-center gap-8 pt-7 pb-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-12 lg:py-16">
        <m.div initial={{ y: 24 }} animate={{ y: 0 }} transition={{ duration: 0.8, ease: EASE }}>
          <h1 className="text-[2.75rem] leading-[1.02] font-extrabold xs:text-5xl md:text-6xl xl:text-7xl">
            Your Health, Our Everyday Priority.
          </h1>
          <p className="mt-5 max-w-md text-lg text-ink-600 md:text-xl">
            Vitamins, first aid and daily care from a team that takes the time to answer your questions.
          </p>
          <div className="mt-7 grid grid-cols-[auto_1fr] gap-3 sm:flex">
            <ButtonLink href="/shop" size="lg" className="!px-5 whitespace-nowrap max-xs:text-[0.9375rem] sm:!px-8">
              Shop now
            </ButtonLink>
            <ButtonLink href="/categories" size="lg" variant="secondary" className="!px-3 whitespace-nowrap max-xs:text-[0.9375rem] sm:!px-8">
              Explore categories
            </ButtonLink>
          </div>
          <ul className="mt-7 flex flex-wrap gap-x-5 gap-y-2 text-sm font-medium text-ink-600">
            {indicators.map((item) => (
              <li key={item} className="flex items-center gap-1.5">
                <CircleCheck aria-hidden className="size-4 text-brand-600" />
                {item}
              </li>
            ))}
          </ul>
        </m.div>

        <div className="-mr-5 flex h-56 xs:h-64 md:-mr-8 md:h-96 lg:mr-[calc((min(100vw,82rem)-100vw)/2-2rem)] lg:h-[30rem] xl:h-[34rem]">
          <m.div
            initial={{ x: -44 }}
            animate={{ x: 0 }}
            transition={{ duration: 1, ease: EASE }}
            className="on-dark flex w-[42%] shrink-0 flex-col justify-center rounded-l-full bg-brand-600 pr-2 pl-8 text-white xs:pl-11 md:pr-6 md:pl-20 lg:w-[36%] lg:pl-14 xl:pl-20"
          >
            <Phone aria-hidden className="hidden size-7 md:block" strokeWidth={1.75} />
            <p className="font-display text-base leading-tight font-bold xs:text-lg md:mt-4 md:text-3xl lg:text-2xl xl:text-3xl">
              Talk to our team
            </p>
            <a
              href={phoneHref}
              className="mt-1 inline-flex min-h-11 items-center text-sm font-semibold underline decoration-white/50 underline-offset-4 hover:decoration-white md:text-base"
            >
              <span className="md:hidden">Call now</span>
              <span className="hidden md:inline">{contact.phone}</span>
            </a>
            <p className="hidden text-sm md:block">
              {hours[0].days}
              <br />
              {hours[0].time}
            </p>
          </m.div>
          <m.div
            initial={{ x: 44 }}
            animate={{ x: 0 }}
            transition={{ duration: 1, ease: EASE }}
            className="relative flex-1 bg-brand-100"
          >
            <Image
              src="/images/photos/hero-pharmacist.webp"
              alt="Smiling pharmacist in a white coat taking a medicine from the shelf"
              fill
              preload
              fetchPriority="high"
              sizes="(min-width: 1024px) 48vw, 62vw"
              className="object-cover object-[12%_50%]"
            />
          </m.div>
        </div>
      </div>
    </section>
  );
}
