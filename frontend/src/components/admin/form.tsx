"use client";

import { CircleAlert } from "lucide-react";
import Image from "next/image";
import { createContext, useContext, useEffect, useId, useRef, useState, type ComponentProps, type FormEvent, type ReactNode } from "react";
import { ApiError, errorText, mediaUrl } from "@/lib/api/http";
import { cn } from "@/lib/utils";
import { Alert, Button } from "./ui";

const ErrorsContext = createContext<Record<string, string>>({});

function firstText(value: unknown): string {
  if (Array.isArray(value)) return firstText(value[0]);
  if (value && typeof value === "object") return firstText(Object.values(value)[0]);
  return String(value ?? "");
}

/** Everything in the form. Tick boxes that are not ticked are sent too, and empty file boxes are not. */
function read(form: HTMLFormElement): FormData {
  const data = new FormData(form);
  for (const [name, value] of [...data.entries()]) if (value instanceof File && value.size === 0) data.delete(name);
  for (const input of form.querySelectorAll<HTMLInputElement>('input[type="checkbox"][name]:not([value])')) {
    data.set(input.name, String(input.checked));
  }
  return data;
}

interface FormProps {
  /** Field names are the API's own, so its messages appear beside the right field. */
  onSubmit: (data: FormData) => Promise<unknown>;
  submitLabel: string;
  danger?: boolean;
  onCancel?: () => void;
  children?: ReactNode;
  className?: string;
}

export function Form({ onSubmit, submitLabel, danger, onCancel, children, className }: FormProps) {
  const ref = useRef<HTMLFormElement>(null);
  const [pending, setPending] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("");

  useEffect(() => {
    ref.current?.querySelector<HTMLElement>("[aria-invalid]")?.focus();
  }, [errors]);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending) return;
    setPending(true);
    setMessage("");
    setErrors({});
    try {
      await onSubmit(read(event.currentTarget));
    } catch (error) {
      const fields = error instanceof ApiError ? error.errors : {};
      const known = Object.entries(fields).filter(([name]) => ref.current?.elements.namedItem(name));
      setErrors(Object.fromEntries(known.map(([name, value]) => [name, firstText(value)])));
      setMessage(known.length ? "Please check the marked fields." : errorText(error));
    } finally {
      setPending(false);
    }
  };

  return (
    <form ref={ref} onSubmit={submit} className={cn("space-y-5", className)}>
      <ErrorsContext value={errors}>{children}</ErrorsContext>
      <Alert>{message}</Alert>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" variant={danger ? "danger" : "primary"} pending={pending}>
          {submitLabel}
        </Button>
        {onCancel && (
          <Button variant="secondary" onClick={onCancel}>
            Cancel
          </Button>
        )}
      </div>
    </form>
  );
}

export const controlClass =
  "w-full rounded-lg bg-a-surface px-3 text-base text-a-text ring-1 ring-inset ring-a-control placeholder:text-a-muted focus:ring-2 focus:ring-a-accent focus:outline-none aria-invalid:ring-2 aria-invalid:ring-a-bad md:text-[0.9375rem]";

interface FieldProps {
  name: string;
  label: string;
  hint?: ReactNode;
  className?: string;
}

function useField({ name, hint }: FieldProps) {
  const id = useId();
  const error = useContext(ErrorsContext)[name];
  return {
    id,
    error,
    props: {
      id,
      name,
      "aria-invalid": error ? (true as const) : undefined,
      "aria-describedby": error ? `${id}-error` : hint ? `${id}-hint` : undefined,
    },
  };
}

function Frame({ id, label, hint, error, optional, className, children }: Omit<FieldProps, "name"> & { id: string; error?: string; optional?: boolean; children: ReactNode }) {
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1 block text-sm font-semibold">
        {label}
        {optional && <span className="font-normal text-a-muted"> (optional)</span>}
      </label>
      {children}
      {hint && !error && (
        <p id={`${id}-hint`} className="mt-1 text-sm text-a-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="mt-1 flex items-center gap-1.5 text-sm font-medium text-a-bad">
          <CircleAlert aria-hidden className="size-4 shrink-0" />
          {error}
        </p>
      )}
    </div>
  );
}

export function TextField({ name, label, hint, className, ...input }: FieldProps & Omit<ComponentProps<"input">, "name" | "className">) {
  const { id, error, props } = useField({ name, label, hint });
  return (
    <Frame {...{ id, label, hint, error, className }} optional={!input.required && !input.readOnly}>
      <input {...props} className={cn(controlClass, "h-11")} {...input} />
    </Frame>
  );
}

export function TextArea({ name, label, hint, className, ...input }: FieldProps & Omit<ComponentProps<"textarea">, "name" | "className">) {
  const { id, error, props } = useField({ name, label, hint });
  return (
    <Frame {...{ id, label, hint, error, className }} optional={!input.required}>
      <textarea rows={4} {...props} className={cn(controlClass, "py-2.5")} {...input} />
    </Frame>
  );
}

export function SelectField({ name, label, hint, className, children, ...input }: FieldProps & Omit<ComponentProps<"select">, "name" | "className">) {
  const { id, error, props } = useField({ name, label, hint });
  return (
    <Frame {...{ id, label, hint, error, className }}>
      <select {...props} className={cn(controlClass, "h-11")} {...input}>
        {children}
      </select>
    </Frame>
  );
}

export function CheckField({ name, label, hint, className, ...input }: FieldProps & Omit<ComponentProps<"input">, "name" | "className" | "type">) {
  const { id, error, props } = useField({ name, label, hint });
  return (
    <div className={className}>
      <label className="flex min-h-9 w-fit items-center gap-3 font-semibold">
        <input type="checkbox" {...props} className="size-5 shrink-0 accent-brand-600" {...input} />
        {label}
      </label>
      {(error || hint) && (
        <p id={error ? `${id}-error` : `${id}-hint`} className={cn("pl-8 text-sm", error ? "font-medium text-a-bad" : "text-a-muted")}>
          {error || hint}
        </p>
      )}
    </div>
  );
}

/** A picture to upload. The current one stays unless another is chosen. */
export function ImageField({ name, label, hint = "JPG, PNG or WebP, up to 5 MB.", className, current, required }: FieldProps & { current?: string | null; required?: boolean }) {
  const { id, error, props } = useField({ name, label, hint });
  const [preview, setPreview] = useState<string>();
  useEffect(() => () => (preview ? URL.revokeObjectURL(preview) : undefined), [preview]);
  return (
    <Frame {...{ id, label, hint, error, className }} optional={!required}>
      <div className="flex items-center gap-4">
        {preview ? (
          // eslint-disable-next-line @next/next/no-img-element -- a file on this computer
          <img src={preview} alt="Chosen picture" className="size-20 shrink-0 rounded-lg bg-white object-contain ring-1 ring-a-line" />
        ) : (
          current && (
            <Image src={mediaUrl(current)} alt="Current picture" width={80} height={80} className="size-20 shrink-0 rounded-lg bg-white object-contain ring-1 ring-a-line" />
          )
        )}
        <input
          {...props}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          required={required && !current}
          onChange={(event) => {
            const file = event.target.files?.[0];
            setPreview(file && URL.createObjectURL(file));
          }}
          className="min-w-0 flex-1 text-sm file:mr-3 file:h-10 file:rounded-lg file:border-0 file:bg-a-accent-soft file:px-4 file:font-semibold file:text-a-accent"
        />
      </div>
    </Frame>
  );
}
