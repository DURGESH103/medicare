"use client";

import { MapPin, Plus } from "lucide-react";
import { useEffect, useState } from "react";
import { FormError, TextField } from "@/components/forms/fields";
import { Button } from "@/components/ui/Button";
import { siteConfig } from "@/config/site";
import { useForm } from "@/hooks/useForm";
import { deleteAddress, fetchAddresses, saveAddress } from "@/lib/api/actions";
import { errorText } from "@/lib/api/http";
import { phone, postalCode, required } from "@/lib/validation";
import { toast } from "@/store/toast";
import type { SavedAddress, User } from "@/types/commerce";
import { empty } from "./styles";

interface AddressFormProps {
  address?: SavedAddress;
  user: User;
  onDone: (changed: boolean) => void;
}

function AddressForm({ address, user, onDone }: AddressFormProps) {
  const { field, pending, formError, formRef, handleSubmit } = useForm({
    initial: {
      label: address?.label ?? "",
      fullName: address?.fullName ?? user.fullName,
      line1: address?.line1 ?? "",
      line2: address?.line2 ?? "",
      city: address?.city ?? "",
      region: address?.region ?? "",
      postalCode: address?.postalCode ?? "",
      phone: address?.phone ?? user.phone,
    },
    rules: {
      fullName: required("Enter the full name"),
      line1: required("Enter the house number and street"),
      city: required("Enter the city"),
      region: required("Enter the state"),
      postalCode,
      phone,
    },
    onSubmit: async (values) => {
      await saveAddress(values, address?.id);
      toast.show("Address saved");
      onDone(true);
    },
  });
  return (
    <form ref={formRef} onSubmit={handleSubmit} noValidate className="space-y-5 rounded-card bg-surface p-4 ring-1 ring-line">
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField label="Name for this address" optional hint="For example Home or Work" maxLength={40} {...field("label")} />
        <TextField label="Full name" autoComplete="name" {...field("fullName")} />
        <TextField label="House number and street" autoComplete="address-line1" {...field("line1")} />
        <TextField label="Area or landmark" autoComplete="address-line2" optional {...field("line2")} />
        <TextField label="City" autoComplete="address-level2" {...field("city")} />
        <TextField label="State" autoComplete="address-level1" {...field("region")} />
        <TextField label={siteConfig.validation.postalCode.label} inputMode="numeric" autoComplete="postal-code" {...field("postalCode")} />
        <TextField label="Mobile number" type="tel" autoComplete="tel" {...field("phone")} />
      </div>
      <FormError>{formError}</FormError>
      <div className="flex gap-3">
        <Button type="submit" size="sm" pending={pending}>
          Save address
        </Button>
        <Button variant="secondary" size="sm" onClick={() => onDone(false)}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

const linkButton = "first:-ml-3 min-h-11 rounded-full px-3 text-sm font-semibold text-brand-700 hover:bg-brand-50";

export function AddressBook({ user }: { user: User }) {
  const [addresses, setAddresses] = useState<SavedAddress[] | null>(null);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState<number | "new" | null>(null);
  const [version, setVersion] = useState(0);
  const reload = () => setVersion((current) => current + 1);

  useEffect(() => {
    fetchAddresses().then(
      (list) => {
        setAddresses(list);
        setError("");
      },
      (problem) => setError(errorText(problem)),
    );
  }, [version]);

  const change = async (action: Promise<unknown>, message: string) => {
    try {
      await action;
      toast.show(message);
    } catch (problem) {
      toast.show(errorText(problem));
    }
    reload();
  };
  const done = (changed: boolean) => {
    setEditing(null);
    if (changed) reload();
  };

  if (!addresses) {
    return (
      <div className="mt-4">
        {error ? <FormError>{error}</FormError> : <div role="status" aria-label="Loading addresses" className="skeleton h-28" />}
      </div>
    );
  }

  return (
    <div className="mt-4 space-y-5">
      <FormError>{error}</FormError>
      {addresses.length === 0 && editing === null && (
        <p className={empty}>
          <MapPin aria-hidden className="size-5 shrink-0" /> Save an address to fill in checkout faster.
        </p>
      )}
      {addresses.length > 0 && (
        <ul className="grid gap-4 md:grid-cols-2">
          {addresses.map((address) => {
            const name = address.label || address.line1;
            if (editing === address.id) {
              return (
                <li key={address.id} className="md:col-span-2">
                  <AddressForm address={address} user={user} onDone={done} />
                </li>
              );
            }
            return (
              <li key={address.id} className="flex flex-col rounded-card bg-white p-4 pb-2 ring-1 ring-line sm:p-5 sm:pb-2">
                <p className="flex flex-wrap items-center gap-2 font-semibold">
                  <MapPin aria-hidden className="size-5 text-brand-600" />
                  {address.label || address.fullName}
                  {address.isDefault && <span className="rounded-full bg-brand-100 px-2.5 py-0.5 text-sm text-brand-700">Default</span>}
                </p>
                <address className="mt-1 flex-1 text-ink-600 not-italic">
                  {[address.label && address.fullName, address.line1, address.line2, address.city, address.region].filter(Boolean).join(", ")}{" "}
                  {address.postalCode}
                  <span className="block">{address.phone}</span>
                </address>
                <div className="mt-3 flex flex-wrap border-t border-line pt-2">
                  <button type="button" className={linkButton} onClick={() => setEditing(address.id)} aria-label={`Edit ${name}`}>
                    Edit
                  </button>
                  {!address.isDefault && (
                    <button
                      type="button"
                      className={linkButton}
                      aria-label={`Make ${name} the default`}
                      onClick={() => change(saveAddress({ isDefault: true }, address.id), "Default address changed")}
                    >
                      Make default
                    </button>
                  )}
                  <button
                    type="button"
                    className={linkButton}
                    aria-label={`Remove ${name}`}
                    onClick={() => window.confirm("Remove this address?") && change(deleteAddress(address.id), "Address removed")}
                  >
                    Remove
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {editing === "new" ? (
        <AddressForm user={user} onDone={done} />
      ) : (
        <Button variant="secondary" className="w-full sm:w-auto" onClick={() => setEditing("new")}>
          <Plus aria-hidden className="size-4" />
          Add an address
        </Button>
      )}
    </div>
  );
}
