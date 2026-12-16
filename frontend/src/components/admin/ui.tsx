import { ArrowLeft, CircleAlert, LoaderCircle } from "lucide-react";
import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";
import type { Label, Tone } from "./labels";

const variants = {
  primary: "bg-brand-600 text-white hover:bg-brand-700",
  secondary: "bg-a-surface text-a-text ring-1 ring-inset ring-a-control hover:bg-a-raised",
  danger: "bg-a-surface text-a-bad ring-1 ring-inset ring-a-bad hover:bg-a-bad-soft",
  quiet: "text-a-accent hover:bg-a-accent-soft",
};

interface ButtonStyle {
  variant?: keyof typeof variants;
  small?: boolean;
}

const buttonClass = ({ variant = "primary", small }: ButtonStyle, className?: string) =>
  cn(
    "inline-flex shrink-0 items-center justify-center gap-2 rounded-lg font-semibold whitespace-nowrap transition-colors disabled:pointer-events-none disabled:opacity-55",
    small ? "min-h-9 px-3 text-sm" : "min-h-11 px-4 text-[0.9375rem]",
    variants[variant],
    className,
  );

export function Button({ variant, small, pending, className, children, disabled, ...props }: ComponentProps<"button"> & ButtonStyle & { pending?: boolean }) {
  return (
    <button type="button" className={buttonClass({ variant, small }, className)} disabled={disabled || pending} {...props}>
      {pending && <LoaderCircle aria-hidden className="size-4 animate-spin" />}
      {children}
    </button>
  );
}

export function ButtonLink({ variant, small, className, ...props }: ComponentProps<typeof Link> & ButtonStyle) {
  return <Link className={buttonClass({ variant, small }, className)} {...props} />;
}

export function TextLink({ className, ...props }: ComponentProps<typeof Link>) {
  return <Link className={cn("font-semibold text-a-accent underline-offset-2 hover:underline", className)} {...props} />;
}

const tones: Record<Tone, string> = {
  good: "bg-a-good-soft text-a-good",
  warn: "bg-a-warn-soft text-a-warn",
  bad: "bg-a-bad-soft text-a-bad",
  info: "bg-a-info-soft text-a-info",
  quiet: "bg-a-raised text-a-muted",
};

export function Pill({ label: [text, tone] }: { label: Label }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[0.8125rem] font-semibold whitespace-nowrap", tones[tone])}>
      <span aria-hidden className="size-1.5 rounded-full bg-current" />
      {text}
    </span>
  );
}

export function PageHeading({ title, back, children, note }: { title: ReactNode; back?: { href: string; label: string }; children?: ReactNode; note?: ReactNode }) {
  return (
    <header className="mb-6">
      {back && (
        <Link href={back.href} className="mb-1 inline-flex min-h-9 items-center gap-1.5 text-sm font-semibold text-a-muted hover:text-a-text">
          <ArrowLeft aria-hidden className="size-4" />
          {back.label}
        </Link>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
          <h1 className="text-2xl break-words md:text-[1.75rem]">{title}</h1>
          {note}
        </div>
        {children && <div className="flex flex-wrap gap-2">{children}</div>}
      </div>
    </header>
  );
}

export function Card({ title, action, children, className, flush }: { title?: string; action?: ReactNode; children: ReactNode; className?: string; flush?: boolean }) {
  return (
    <section className={cn("rounded-xl bg-a-surface ring-1 ring-a-line", className)}>
      {title && (
        <div className="flex min-h-14 flex-wrap items-center justify-between gap-x-4 gap-y-1 px-5 pt-3 pb-1">
          <h2 className="text-lg">{title}</h2>
          {action}
        </div>
      )}
      <div className={cn(!flush && "px-5 pb-5", !flush && !title && "pt-5")}>{children}</div>
    </section>
  );
}

/** Name and value pairs. */
export function Facts({ items, className }: { items: [string, ReactNode][]; className?: string }) {
  return (
    <dl className={cn("space-y-2.5", className)}>
      {items.map(([name, value]) => (
        <div key={name} className="flex flex-wrap justify-between gap-x-6 gap-y-0.5">
          <dt className="text-a-muted">{name}</dt>
          <dd className="min-w-0 text-right font-medium break-words">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function Alert({ children }: { children?: ReactNode }) {
  if (!children) return null;
  return (
    <p role="alert" className="flex gap-2 rounded-lg bg-a-bad-soft px-4 py-3 text-sm font-medium text-a-bad">
      <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
      <span>{children}</span>
    </p>
  );
}

/** Shown where the data will be, or why it is not there. */
export function Waiting({ error, onRetry, className = "h-64" }: { error?: string; onRetry?: () => void; className?: string }) {
  if (!error) return <div role="status" aria-label="Loading" className={cn("animate-pulse rounded-xl bg-a-line", className)} />;
  return (
    <div className="space-y-3">
      <Alert>{error}</Alert>
      {onRetry && (
        <Button variant="secondary" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}
