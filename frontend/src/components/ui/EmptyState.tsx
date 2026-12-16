import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  children?: ReactNode;
  headingLevel?: "h1" | "h2";
}

export function EmptyState({ icon: Icon, title, description, children, headingLevel: Heading = "h2" }: EmptyStateProps) {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center px-4 py-14 text-center md:py-20">
      <span className="mb-5 grid h-16 w-24 place-items-center rounded-full bg-brand-100 text-brand-700">
        <Icon aria-hidden className="size-7" strokeWidth={1.75} />
      </span>
      <Heading className="text-2xl">{title}</Heading>
      <p className="mt-2 text-ink-600">{description}</p>
      {children && <div className="mt-6 flex flex-wrap justify-center gap-3">{children}</div>}
    </div>
  );
}
