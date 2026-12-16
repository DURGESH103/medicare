import { Phone, Truck } from "lucide-react";
import { siteConfig } from "@/config/site";
import { formatPrice, phoneHref } from "@/lib/format";

export function AnnouncementBar() {
  const { delivery, contact, hours } = siteConfig;
  return (
    <section aria-label="Announcements" className="on-dark bg-ink-900 text-sm text-white">
      <div className="container-page flex items-center justify-center md:justify-between">
        <p className="flex items-center gap-2 py-2.5">
          <Truck aria-hidden className="size-4 text-brand-300" />
          Free delivery on orders over {formatPrice(delivery.freeAbove)}
        </p>
        <p className="hidden items-center gap-5 md:flex">
          <span className="text-white/75">
            {hours[0].days}, {hours[0].time}
          </span>
          <a href={phoneHref} className="inline-flex items-center gap-2 py-2.5 font-semibold hover:underline">
            <Phone aria-hidden className="size-4 text-brand-300" />
            {contact.phone}
          </a>
        </p>
      </div>
    </section>
  );
}
