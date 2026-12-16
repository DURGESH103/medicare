import { Clock, Mail, MapPin, Phone } from "lucide-react";
import type { Metadata } from "next";
import { ContactForm } from "@/components/forms/ContactForm";
import { PageHeader } from "@/components/ui/PageHeader";
import { siteConfig } from "@/config/site";
import { emailHref, phoneHref } from "@/lib/format";

export const metadata: Metadata = {
  title: "Contact us",
  description: `Call, email or visit ${siteConfig.name}.`,
};

export default function ContactPage() {
  const { contact, hours } = siteConfig;
  const { address } = contact;
  const fullAddress = [address.line1, address.line2, address.city, address.region, address.postalCode, address.country]
    .filter(Boolean)
    .join(", ");
  const link = "font-semibold text-brand-700 underline underline-offset-2 hover:text-ink-900";

  return (
    <>
      <PageHeader
        title="Contact us"
        description="For anything about medicines, calling is quickest. In an emergency, contact your local emergency services."
      />
      <div className="container-page grid gap-10 pb-16 md:pb-24 lg:grid-cols-[minmax(0,1fr)_24rem] lg:gap-16">
        <ContactForm />
        <aside className="order-first self-start rounded-panel bg-brand-50 p-6 md:p-8 lg:order-none">
          <ul className="space-y-6 [&_h2]:text-lg [&_svg]:mt-1 [&_svg]:size-5 [&_svg]:shrink-0 [&_svg]:text-brand-600 [&>li]:flex [&>li]:gap-4">
            <li>
              <Phone aria-hidden />
              <div>
                <h2>Call</h2>
                <a href={phoneHref} className={link}>
                  {contact.phone}
                </a>
              </div>
            </li>
            <li>
              <Mail aria-hidden />
              <div>
                <h2>Email</h2>
                <a href={emailHref} className={`${link} break-all`}>
                  {contact.email}
                </a>
              </div>
            </li>
            <li>
              <MapPin aria-hidden />
              <div>
                <h2>Visit</h2>
                <address className="text-ink-600 not-italic">{fullAddress}</address>
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(fullAddress)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`${link} mt-1 inline-block`}
                >
                  Open in Maps<span className="sr-only"> (opens in a new tab)</span>
                </a>
              </div>
            </li>
            <li>
              <Clock aria-hidden />
              <div>
                <h2>Opening hours</h2>
                <dl className="text-ink-600">
                  {hours.map(({ days, time }) => (
                    <div key={days} className="mt-1">
                      <dt className="font-medium text-ink-900">{days}</dt>
                      <dd>{time}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            </li>
          </ul>
        </aside>
      </div>
    </>
  );
}
