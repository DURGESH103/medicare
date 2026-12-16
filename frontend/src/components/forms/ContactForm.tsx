"use client";

import { CircleCheck } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { useForm } from "@/hooks/useForm";
import { useResetOnLeave } from "@/hooks/useResetOnLeave";
import { sendContactMessage } from "@/lib/api/actions";
import { email, required } from "@/lib/validation";
import { FormError, SelectField, TextArea, TextField } from "./fields";

const topics = ["A question for a pharmacist", "An existing order", "A prescription", "A return or refund", "Something else"];

export function ContactForm() {
  const [sentTo, setSentTo] = useState("");
  useResetOnLeave(() => setSentTo(""));
  const { field, pending, formError, formRef, handleSubmit } = useForm({
    initial: { name: "", email: "", topic: topics[0], message: "" },
    rules: { name: required("Enter your name"), email, message: required("Write your message") },
    onSubmit: async (values) => {
      await sendContactMessage(values);
      setSentTo(values.email);
    },
  });

  if (sentTo) {
    return (
      <div role="status" className="rounded-panel bg-surface p-6 ring-1 ring-line md:p-8">
        <CircleCheck aria-hidden className="size-9 text-brand-600" strokeWidth={1.6} />
        <h2 className="mt-3 text-2xl">Message sent</h2>
        <p className="mt-2 text-ink-600">
          We will reply to <strong className="break-all text-ink-900">{sentTo}</strong>, usually by the next working day.
        </p>
        <Button variant="secondary" className="mt-5" onClick={() => setSentTo("")}>
          Write another message
        </Button>
      </div>
    );
  }

  return (
    <form ref={formRef} onSubmit={handleSubmit} noValidate className="space-y-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField label="Name" autoComplete="name" {...field("name")} />
        <TextField label="Email address" type="email" autoComplete="email" {...field("email")} />
      </div>
      <SelectField label="What is it about?" {...field("topic")}>
        {topics.map((topic) => (
          <option key={topic}>{topic}</option>
        ))}
      </SelectField>
      <TextArea label="Message" hint="Please leave out sensitive medical details. A pharmacist can call you instead." {...field("message")} />
      <FormError>{formError}</FormError>
      <Button type="submit" size="lg" pending={pending} className="max-sm:w-full">
        {pending ? "Sending" : "Send message"}
      </Button>
    </form>
  );
}
