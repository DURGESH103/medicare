import type { Metadata } from "next";
import Image from "next/image";
import { Reveal } from "@/components/motion/Reveal";
import { ButtonLink } from "@/components/ui/Button";
import { DemoNotice } from "@/components/ui/DemoNotice";
import { PageHeader } from "@/components/ui/PageHeader";
import { siteConfig } from "@/config/site";

const { name, contact, delivery, prescription, registration } = siteConfig;

export const metadata: Metadata = {
  title: "About us",
  description: `How ${name} works: pharmacist-led, careful with stock and easy to reach.`,
};

const promises = [
  {
    title: "We tell you when you don't need it",
    text: "If a cheaper product does the same job, or you would be better off seeing a doctor, we will say so.",
  },
  {
    title: "We check before we dispense",
    text: `Every prescription is read by a pharmacist ${prescription.reviewTime}. If anything is unclear, we call.`,
  },
  {
    title: "We know where stock comes from",
    text: "We buy from manufacturers and authorised distributors, and log batch numbers and expiry dates on arrival.",
  },
];

export default function AboutPage() {
  return (
    <>
      <PageHeader
        title="Good advice should come with every order"
        breadcrumb="About us"
        description={`${name} is a neighbourhood pharmacy with an online counter. The same pharmacists serve you in ${contact.address.city} and on your phone.`}
      />
      <div className="container-page">
        <div className="relative h-72 overflow-hidden rounded-panel md:h-[32rem]">
          <Image
            src="/images/photos/pharmacist-customer.webp"
            alt="Pharmacist helping a customer choose a product from the shelf"
            fill
            loading="eager"
            fetchPriority="high"
            sizes="(min-width: 1312px) 1250px, 100vw"
            className="object-cover object-[50%_30%]"
          />
        </div>
        <DemoNotice className="mt-4">Sample text and stock photography. Replace with your own story, team and premises.</DemoNotice>
      </div>

      <section aria-labelledby="promises" className="container-page grid gap-8 py-14 md:py-24 lg:grid-cols-[1fr_1.4fr] lg:gap-16">
        <h2 id="promises" className="text-[1.75rem] leading-tight md:text-4xl">
          Three promises we keep
        </h2>
        <ul className="divide-y divide-line border-y border-line">
          {promises.map(({ title, text }) => (
            <li key={title}>
              <Reveal className="py-6">
                <h3 className="text-xl">{title}</h3>
                <p className="mt-1.5 max-w-xl text-ink-600 md:text-lg">{text}</p>
              </Reveal>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="visit" className="bg-brand-50">
        <div className="container-page grid gap-8 py-14 md:grid-cols-3 md:py-20">
          <div>
            <h2 id="visit" className="text-[1.75rem] md:text-4xl">
              Come and see us
            </h2>
            <ButtonLink href="/contact" className="mt-5">
              Contact the pharmacy
            </ButtonLink>
          </div>
          <div>
            <h3 className="text-lg">Find us</h3>
            <address className="mt-1 text-ink-600 not-italic">
              {contact.address.line1}
              <br />
              {contact.address.city} {contact.address.postalCode}
            </address>
            <p className="mt-2 text-sm text-ink-600">
              {registration.label}: {registration.number}
            </p>
          </div>
          <div>
            <h3 className="text-lg">Or let us come to you</h3>
            <p className="mt-1 text-ink-600">
              We deliver {delivery.areas}, usually in {delivery.estimate}.
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
