import { CircleAlert } from "lucide-react";
import { useId, type ComponentProps, type ReactNode } from "react";
import { cn } from "@/lib/utils";

const control =
  "w-full rounded-field bg-white px-4 text-base ring-1 ring-inset ring-line-strong transition-shadow placeholder:text-ink-600 hover:ring-ink-900 focus:ring-2 focus:ring-brand-600 focus:outline-none aria-invalid:ring-2 aria-invalid:ring-danger";

interface FieldProps {
  label: string;
  error?: string;
  hint?: string;
  optional?: boolean;
  className?: string;
}

function Field({ id, label, error, hint, optional, className, children }: FieldProps & { id: string; children: ReactNode }) {
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block font-semibold">
        {label}
        {optional && <span className="font-normal text-ink-600"> (optional)</span>}
      </label>
      {children}
      {hint && !error && (
        <p id={`${id}-hint`} className="mt-1.5 text-sm text-ink-600">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="mt-1.5 flex items-center gap-1.5 text-sm font-medium text-danger">
          <CircleAlert aria-hidden className="size-4 shrink-0" />
          {error}
        </p>
      )}
    </div>
  );
}

const describedBy = (id: string, error?: string, hint?: string) =>
  error ? `${id}-error` : hint ? `${id}-hint` : undefined;

export function TextField({ label, error, hint, optional, className, ...props }: FieldProps & Omit<ComponentProps<"input">, "className">) {
  const id = useId();
  return (
    <Field {...{ id, label, error, hint, optional, className }}>
      <input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, error, hint)}
        aria-required={!optional}
        className={cn(control, "h-12")}
        {...props}
      />
    </Field>
  );
}

export function TextArea({ label, error, hint, optional, className, ...props }: FieldProps & Omit<ComponentProps<"textarea">, "className">) {
  const id = useId();
  return (
    <Field {...{ id, label, error, hint, optional, className }}>
      <textarea
        id={id}
        rows={5}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, error, hint)}
        aria-required={!optional}
        className={cn(control, "py-3")}
        {...props}
      />
    </Field>
  );
}

export function SelectField({ label, error, hint, optional, className, children, ...props }: FieldProps & Omit<ComponentProps<"select">, "className">) {
  const id = useId();
  return (
    <Field {...{ id, label, error, hint, optional, className }}>
      <select
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, error, hint)}
        className={cn(control, "h-12")}
        {...props}
      >
        {children}
      </select>
    </Field>
  );
}

export function FormError({ children }: { children?: string }) {
  if (!children) return null;
  return (
    <p role="alert" className="flex gap-2 rounded-field bg-danger/8 px-4 py-3 text-sm font-medium text-danger">
      <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
      {children}
    </p>
  );
}
