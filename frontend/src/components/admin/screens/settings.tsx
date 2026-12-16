"use client";

import { useState } from "react";
import { useAdminData } from "@/hooks/useAdminData";
import { adminHttp } from "@/lib/api/admin";
import { useCan } from "@/store/admin";
import { toast } from "@/store/toast";
import { CheckField, Form, ImageField, TextArea, TextField } from "../form";
import { Card, Facts, PageHeading, Waiting } from "../ui";

type Settings = Record<string, string | number | null>;

/** [API name, name in the answer, label, required] */
const contact = [
  ["phone", "phone", "Phone", true],
  ["email", "email", "Email", true],
  ["address_line1", "addressLine1", "Address", true],
  ["address_line2", "addressLine2", "Address, second line", false],
  ["city", "city", "City", true],
  ["region", "region", "State", true],
  ["postal_code", "postalCode", "PIN code", true],
  ["country", "country", "Country", true],
] as const;
const social = [
  ["instagram_url", "instagramUrl", "Instagram"],
  ["facebook_url", "facebookUrl", "Facebook"],
  ["x_url", "xUrl", "X"],
  ["youtube_url", "youtubeUrl", "YouTube"],
  ["linkedin_url", "linkedinUrl", "LinkedIn"],
] as const;

export function SettingsScreen() {
  const can = useCan();
  const { data, error, reload, setData } = useAdminData<Settings>("/admin/settings/");
  if (!data) {
    return (
      <>
        <PageHeading title="Pharmacy settings" />
        <Waiting error={error} onRetry={reload} className="h-96" />
      </>
    );
  }
  const value = (name: string) => data[name] ?? "";

  if (!can("pharmacy.change_pharmacysettings")) {
    return (
      <>
        <PageHeading title="Pharmacy settings" />
        <Card>
          <Facts
            items={[
              ["Pharmacy name", value("pharmacyName")],
              ...contact.map(([, name, label]) => [label, value(name) || "None"] as [string, string | number]),
              ["Delivery charge", value("deliveryFee")],
              ["Free delivery from", value("freeDeliveryAbove")],
            ]}
          />
        </Card>
      </>
    );
  }

  return (
    <>
      <PageHeading title="Pharmacy settings" />
      <Form
        submitLabel="Save settings"
        onSubmit={async (form) => {
          if (form.get("remove_logo") === "true") form.set("logo", "");
          form.delete("remove_logo");
          setData(await adminHttp.patch<Settings>("/admin/settings/", form));
          toast.show("Settings saved");
        }}
      >
        <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-2">
          <Card title="Pharmacy">
            <p className="mb-5 text-sm text-a-muted">The shop shows changes to the name, logo, contact details and hours after it is rebuilt or restarted.</p>
            <div className="space-y-5">
              <TextField name="pharmacy_name" label="Pharmacy name" defaultValue={value("pharmacyName")} maxLength={100} required />
              {/* The key empties the file box after saving. */}
              <ImageField key={String(data.logo)} name="logo" label="Logo" current={data.logo as string | null} />
              {data.logo && <CheckField name="remove_logo" label="Remove the logo" />}
              <TextArea name="opening_hours" label="Opening hours" rows={3} hint="One line each, like “Sunday: 9:00 am – 8:00 pm”." defaultValue={value("openingHours")} required />
            </div>
          </Card>
          <div className="space-y-5">
            <Card title="Delivery">
              <div className="grid gap-5 sm:grid-cols-2">
                <TextField name="delivery_fee" label="Delivery charge" type="number" min={0} step="0.01" defaultValue={value("deliveryFee")} required />
                <TextField name="free_delivery_above" label="Free delivery from" type="number" min={0} step="0.01" defaultValue={value("freeDeliveryAbove")} required />
                <TextField name="delivery_information" label="Delivery time" hint="Shown after “Delivered in”." defaultValue={value("deliveryInformation")} maxLength={100} required className="sm:col-span-2" />
              </div>
            </Card>
            <Card title="Social links">
              <div className="grid gap-5 sm:grid-cols-2">
                {social.map(([name, key, label]) => (
                  <TextField key={name} name={name} label={label} type="url" placeholder="https://" defaultValue={value(key)} />
                ))}
              </div>
            </Card>
          </div>
          <Card title="Contact details" className="xl:col-span-2">
            <div className="grid gap-5 sm:grid-cols-2">
              {contact.map(([name, key, label, required]) => (
                <TextField key={name} name={name} label={label} type={name === "email" ? "email" : "text"} defaultValue={value(key)} required={required} />
              ))}
            </div>
          </Card>
        </div>
      </Form>
    </>
  );
}

export function PasswordScreen() {
  const [saved, setSaved] = useState(0);
  return (
    <>
      <PageHeading title="Change your password" />
      <Card className="max-w-xl">
        <p className="mb-5 text-a-muted">You stay signed in here. Other browsers are signed out.</p>
        <Form
          key={saved}
          submitLabel="Change password"
          onSubmit={async (data) => {
            await adminHttp.post("/admin/auth/password/", Object.fromEntries(data));
            toast.show("Password changed");
            setSaved((count) => count + 1);
          }}
        >
          <TextField name="current_password" label="Current password" type="password" autoComplete="current-password" required />
          <TextField name="new_password" label="New password" type="password" autoComplete="new-password" minLength={8} hint="At least 8 characters, and not a common password." required />
        </Form>
      </Card>
    </>
  );
}
