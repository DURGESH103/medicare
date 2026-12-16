import type { ReactNode } from "react";
import { Breadcrumbs } from "./Breadcrumbs";

interface PageHeaderProps {
  title: string;
  description?: string;
  breadcrumb?: string;
  children?: ReactNode;
}

export function PageHeader({ title, description, breadcrumb, children }: PageHeaderProps) {
  return (
    <div className="container-page pt-4 pb-6 md:pt-6 md:pb-10">
      <Breadcrumbs items={[{ label: breadcrumb ?? title }]} />
      <h1 className="mt-2 text-[2rem] leading-tight md:text-5xl">{title}</h1>
      {description && <p className="mt-3 max-w-2xl text-ink-600 md:text-lg">{description}</p>}
      {children}
    </div>
  );
}
