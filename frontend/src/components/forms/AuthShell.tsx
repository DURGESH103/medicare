import type { ReactNode } from "react";

export function AuthShell({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  return (
    <div className="container-page flex justify-center py-8 pb-16 md:py-20">
      <div className="w-full max-w-md">
        <h1 className="text-4xl leading-tight">{title}</h1>
        <p className="mt-2 mb-7 text-ink-600">{description}</p>
        {children}
      </div>
    </div>
  );
}
