import { Clock, Mail, MapPin, Phone } from "lucide-react";
import Link from "next/link";
import { InstallButton } from "@/components/install/InstallButton";
import { Logo } from "@/components/ui/Logo";
import { SocialIcon, socialNames } from "@/components/ui/SocialIcon";
import { helpNav, mainNav, policyNav } from "@/config/navigation";
import { siteConfig } from "@/config/site";
import { getCategories } from "@/lib/api";
import { emailHref, phoneHref } from "@/lib/format";
import { hiddenInApp } from "@/lib/install-app";

function LinkColumn({ title, links }: { title: string; links: { href: string; label: string }[] }) {
  return (
    <nav aria-label={title}>
      <h2 className="text-base">{title}</h2>
      <ul className="mt-3">
        {links.map(({ href, label }) => (
          <li key={href}>
            <Link href={href} className="inline-block py-2 text-white/75 hover:text-white hover:underline">
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export async function Footer() {
  const { contact, hours, social, payments, registration, legalName, description, demoMode } = siteConfig;
  const { address } = contact;
  const categories = await getCategories();

  return (
    <footer className="on-dark bg-ink-900 pb-24 text-white lg:pb-0">
      <div className="container-page grid gap-x-8 gap-y-10 py-12 grid-cols-2 md:py-16 lg:grid-cols-[1.6fr_1fr_1.2fr_1.5fr]">
        <div className="col-span-2 lg:col-span-1">
          <Logo inverse />
          <p className="mt-4 max-w-sm text-white/75">{description}</p>
          <ul className="mt-5 -ml-2.5 flex">
            {social.map(({ platform, url }) => (
              <li key={platform}>
                <a
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`${socialNames[platform]} (opens in a new tab)`}
                  className="grid size-11 place-items-center rounded-full text-white/75 hover:bg-white/10 hover:text-white"
                >
                  <SocialIcon platform={platform} className="size-5" />
                </a>
              </li>
            ))}
          </ul>
          <InstallButton variant="inverse" size="sm" className={`mt-4 ${hiddenInApp}`} />
        </div>

        <LinkColumn title="Quick links" links={[...mainNav.slice(1), ...helpNav.slice(0, 3)]} />
        <LinkColumn
          title="Categories"
          links={categories.map(({ slug, name }) => ({ href: `/shop?category=${slug}`, label: name }))}
        />

        <div className="col-span-2 lg:col-span-1">
          <h2 className="text-base">Contact</h2>
          <ul className="mt-3 space-y-2 text-white/75 [&_svg]:mt-1 [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-brand-300 [&>li]:flex [&>li]:gap-3">
            <li>
              <Phone aria-hidden />
              <a href={phoneHref} className="hover:text-white hover:underline">
                {contact.phone}
              </a>
            </li>
            <li>
              <Mail aria-hidden />
              <a href={emailHref} className="break-all hover:text-white hover:underline">
                {contact.email}
              </a>
            </li>
            <li>
              <MapPin aria-hidden />
              <address className="not-italic">
                {[address.line1, address.line2].filter(Boolean).join(", ")}
                <br />
                {address.city} {address.postalCode}, {address.country}
              </address>
            </li>
            <li>
              <Clock aria-hidden />
              <span>
                {hours.map(({ days, time }) => (
                  <span key={days} className="block">
                    {days}: {time}
                  </span>
                ))}
              </span>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/15">
        <div className="container-page flex flex-col gap-4 py-6 text-sm text-white/75 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p>
              © {legalName}.{registration && ` ${registration.label}: ${registration.number}`}
            </p>
            <p>Payments accepted: {payments.map((method) => method.label.toLowerCase()).join(", ")}</p>
          </div>
          <ul className="flex flex-wrap gap-x-5">
            {policyNav.map(({ href, label }) => (
              <li key={href}>
                <Link href={href} className="inline-block py-2 hover:text-white hover:underline">
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        {demoMode && (
          <p className="container-page pb-6 text-sm text-white/75">
            This shop is not open yet. Products, prices and policies may change before it opens, and pictures are illustrations.
          </p>
        )}
      </div>
    </footer>
  );
}
