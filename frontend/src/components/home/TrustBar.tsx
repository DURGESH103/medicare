import { BadgeCheck, LockKeyhole, ShieldPlus, Truck } from "lucide-react";
import { siteConfig } from "@/config/site";

const items = [
  { icon: ShieldPlus, title: "Trusted pharmacy", text: "Licensed and pharmacist-led" },
  { icon: BadgeCheck, title: "Quality products", text: "From authorised distributors" },
  { icon: LockKeyhole, title: "Secure shopping", text: "Your details stay private" },
  { icon: Truck, title: "Reliable delivery", text: `In ${siteConfig.delivery.estimate}` },
];

export function TrustBar() {
  return (
    <section aria-label="Why shop with us" className="border-y border-line bg-surface">
      <ul className="container-page grid grid-cols-2 gap-x-4 gap-y-6 py-7 lg:grid-cols-4 lg:gap-8">
        {items.map(({ icon: Icon, title, text }) => (
          <li key={title} className="flex flex-col gap-2 md:flex-row md:items-center md:gap-4">
            <Icon aria-hidden className="size-7 shrink-0 text-brand-600" strokeWidth={1.6} />
            <div>
              <h2 className="text-base leading-snug">{title}</h2>
              <p className="text-sm text-ink-600">{text}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
