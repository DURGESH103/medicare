import { siteConfig } from "@/config/site";

export type FieldErrors<T> = Partial<Record<keyof T, string>>;
type Validator = (value: string) => string | undefined;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const { phone: phoneRule, postalCode: postalRule } = siteConfig.validation;

export const required =
  (message: string): Validator =>
  (value) =>
    value.trim() ? undefined : message;

export const email: Validator = (value) =>
  EMAIL.test(value.trim()) ? undefined : "Enter an email address, like name@example.com";

export const phone: Validator = (value) =>
  new RegExp(phoneRule.pattern).test(value.trim()) ? undefined : phoneRule.message;

export const postalCode: Validator = (value) =>
  new RegExp(postalRule.pattern).test(value.trim()) ? undefined : postalRule.message;

export const password: Validator = (value) =>
  value.length >= 8 ? undefined : "Use at least 8 characters";

export function validate<T extends Record<string, string>>(
  values: T,
  rules: Partial<Record<keyof T, Validator>>,
): FieldErrors<T> {
  const errors: FieldErrors<T> = {};
  for (const key of Object.keys(rules) as (keyof T)[]) {
    const message = rules[key]?.(values[key]);
    if (message) errors[key] = message;
  }
  return errors;
}
