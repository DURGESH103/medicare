import { Check } from "lucide-react";
import { InstallButton } from "@/components/install/InstallButton";
import { LogoMark } from "@/components/ui/Logo";
import { siteConfig } from "@/config/site";
import { hiddenInApp } from "@/lib/install-app";
import { cn } from "@/lib/utils";

const reasons = ["Opens from your home screen or desktop", "No app store, and almost no space", "Always up to date"];

export function InstallBanner() {
  return (
    <section aria-labelledby="install-heading" className={cn("container-page py-10 md:py-14", hiddenInApp)}>
      <div className="flex flex-col gap-6 rounded-panel p-6 ring-1 ring-line sm:flex-row sm:items-center md:gap-10 md:p-10">
        <span className="grid size-20 shrink-0 place-items-center rounded-[1.375rem] bg-white shadow-card ring-1 ring-line md:size-24">
          <LogoMark className="size-14 md:size-16" />
        </span>
        <div className="flex-1">
          <h2 id="install-heading" className="text-2xl md:text-3xl">
            Keep {siteConfig.name} one tap away
          </h2>
          <ul className="mt-3 flex flex-col gap-x-6 gap-y-1.5 text-ink-600 lg:flex-row lg:flex-wrap">
            {reasons.map((reason) => (
              <li key={reason} className="flex items-center gap-2">
                <Check aria-hidden className="size-4 shrink-0 text-brand-600" strokeWidth={3} />
                {reason}
              </li>
            ))}
          </ul>
        </div>
        <InstallButton className="w-full sm:w-auto" />
      </div>
    </section>
  );
}
