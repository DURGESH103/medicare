import { FileText, HandCoins, MessageCircleQuestion, RefreshCw } from "lucide-react";
import Image from "next/image";
import { Reveal } from "@/components/motion/Reveal";
import { siteConfig } from "@/config/site";

const { delivery, payments } = siteConfig;

const reasons = [
  {
    icon: MessageCircleQuestion,
    title: "Questions answered",
    text: "Not sure which product to choose? Call us or send a message before you buy.",
  },
  {
    icon: FileText,
    title: "Clear product information",
    text: "Every product page shows the pack size, how to use it and what to be careful about.",
  },
  {
    icon: HandCoins,
    title: payments[0].label,
    text: payments[0].description,
  },
  {
    icon: RefreshCw,
    title: "Simple returns",
    text: `Send back most unopened products within ${delivery.returnWindowDays} days of delivery.`,
  },
];

export function WhyChooseUs() {
  return (
    <section aria-labelledby="why-heading" className="container-page py-14 md:py-24">
      <div className="grid items-center gap-8 lg:grid-cols-2 lg:gap-16">
        <Reveal className="relative h-64 overflow-hidden rounded-panel md:h-96 lg:h-[34rem]">
          <Image
            src="/images/photos/about-consultation.webp"
            alt="Pharmacist explaining a medicine to an older customer at the counter"
            fill
            sizes="(min-width: 1024px) 50vw, 100vw"
            className="object-cover object-[50%_30%]"
          />
        </Reveal>
        <div>
          <h2 id="why-heading" className="text-[1.75rem] leading-tight md:text-4xl">
            A pharmacy that still knows how to listen
          </h2>
          <ul className="mt-6 divide-y divide-line md:mt-8">
            {reasons.map(({ icon: Icon, title, text }, index) => (
              <li key={title}>
                <Reveal delay={index * 0.05} className="flex gap-4 py-5 md:gap-5">
                  <span className="grid h-11 w-16 shrink-0 place-items-center rounded-full bg-brand-100 text-brand-700">
                    <Icon aria-hidden className="size-5" />
                  </span>
                  <div>
                    <h3 className="text-lg">{title}</h3>
                    <p className="mt-1 text-ink-600">{text}</p>
                  </div>
                </Reveal>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
