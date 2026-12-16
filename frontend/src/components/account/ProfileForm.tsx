"use client";

import { FormError, TextField } from "@/components/forms/fields";
import { Button } from "@/components/ui/Button";
import { useForm } from "@/hooks/useForm";
import { updateProfile } from "@/lib/api/actions";
import { phone, required } from "@/lib/validation";
import { account } from "@/store/account";
import { toast } from "@/store/toast";
import type { User } from "@/types/commerce";

export function ProfileForm({ user }: { user: User }) {
  const { field, pending, formError, formRef, handleSubmit } = useForm({
    initial: { fullName: user.fullName, phone: user.phone },
    rules: { fullName: required("Enter your name"), phone: (value) => (value.trim() ? phone(value) : undefined) },
    onSubmit: async (values) => {
      account.setUser(await updateProfile(values));
      toast.show("Your details are saved");
    },
  });

  return (
    <form ref={formRef} onSubmit={handleSubmit} noValidate className="mt-4 space-y-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField label="Full name" autoComplete="name" {...field("fullName")} />
        <TextField label="Mobile number" type="tel" autoComplete="tel" optional {...field("phone")} />
      </div>
      <FormError>{formError}</FormError>
      <Button type="submit" pending={pending} className="w-full sm:w-auto">
        Save details
      </Button>
    </form>
  );
}
