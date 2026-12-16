"use client";

import { useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { validate, type FieldErrors } from "@/lib/validation";

interface FormOptions<T extends Record<string, string>> {
  initial: T;
  rules: Parameters<typeof validate<T>>[1];
  onSubmit: (values: T) => Promise<void>;
}

/**
 * Shared form behaviour: validates on submit, clears each error as it is
 * corrected, focuses the first invalid field and reports request failures.
 */
export function useForm<T extends Record<string, string>>({ initial, rules, onSubmit }: FormOptions<T>) {
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState<FieldErrors<T>>({});
  const [pending, setPending] = useState(false);
  const [formError, setFormError] = useState<string>();
  const formRef = useRef<HTMLFormElement>(null);

  const field = (name: keyof T & string) => ({
    name,
    value: values[name],
    error: errors[name],
    onChange: (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
      const { value } = event.target;
      setValues((current) => ({ ...current, [name]: value }));
      if (errors[name]) setErrors((current) => ({ ...current, [name]: rules[name]?.(value) }));
    },
  });

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pending) return;
    const nextErrors = validate(values, rules);
    setErrors(nextErrors);
    setFormError(undefined);
    const firstInvalid = Object.keys(nextErrors)[0];
    if (firstInvalid) {
      formRef.current?.querySelector<HTMLElement>(`[name="${firstInvalid}"]`)?.focus();
      return;
    }
    setPending(true);
    try {
      await onSubmit(values);
      // Never leave submitted details, such as passwords, in a hidden form.
      setValues(initial);
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Something went wrong. Please try again.");
    } finally {
      setPending(false);
    }
  };

  return { values, setValues, field, pending, formError, formRef, handleSubmit };
}
