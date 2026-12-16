"use client";

import { CircleAlert, FileCheck2, FileUp, X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { SignInPrompt } from "@/components/account/SignInPrompt";
import { Button, ButtonLink } from "@/components/ui/Button";
import { siteConfig } from "@/config/site";
import { useForm } from "@/hooks/useForm";
import { useResetOnLeave } from "@/hooks/useResetOnLeave";
import { submitPrescription } from "@/lib/api/actions";
import { cn } from "@/lib/utils";
import { phone, required } from "@/lib/validation";
import { useUser } from "@/store/account";
import { useHydrated } from "@/store/create-store";
import type { PrescriptionRequest, User } from "@/types/commerce";
import { FormError, SelectField, TextArea, TextField } from "./fields";

const ACCEPTED = ["image/jpeg", "image/png", "application/pdf"];
const OTHER = "other";
const { maxFileSizeMb, reviewTime } = siteConfig.prescription;

function checkFile(file: File | null): string {
  if (!file) return "Add a photo or PDF of your prescription";
  if (!ACCEPTED.includes(file.type)) return "Use a JPG, PNG or PDF file";
  if (file.size > maxFileSizeMb * 1024 * 1024) return `Use a file smaller than ${maxFileSizeMb} MB`;
  return "";
}

interface PrescriptionFormProps {
  products: { slug: string; name: string }[];
  defaultProduct?: string;
}

export function PrescriptionForm(props: PrescriptionFormProps) {
  const hydrated = useHydrated();
  const user = useUser();
  if (!hydrated) return <div role="status" aria-label="Loading form" className="skeleton h-96 !rounded-panel" />;
  if (!user) {
    const { defaultProduct } = props;
    return (
      <SignInPrompt
        next={defaultProduct ? `/prescription?product=${defaultProduct}` : "/prescription"}
        title="Sign in to send a prescription"
        description="Prescriptions are private, so we keep them in your account."
      />
    );
  }
  return <PrescriptionFields {...props} user={user} />;
}

function PrescriptionFields({ products, defaultProduct, user }: PrescriptionFormProps & { user: User }) {
  const fileId = useId();
  const fileInput = useRef<HTMLInputElement>(null);
  const doneHeading = useRef<HTMLHeadingElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState("");
  const [dragging, setDragging] = useState(false);
  const [consent, setConsent] = useState(false);
  const [consentError, setConsentError] = useState("");
  const [request, setRequest] = useState<PrescriptionRequest | null>(null);
  useResetOnLeave(() => setRequest(null));

  const { field, pending, formError, formRef, handleSubmit } = useForm({
    initial: { product: defaultProduct ?? products[0]?.slug ?? OTHER, patientName: "", phone: user.phone, notes: "" },
    rules: { patientName: required("Enter the patient's name as written on the prescription"), phone },
    onSubmit: async (values) => {
      const product = products.find(({ slug }) => slug === values.product);
      const submitted = await submitPrescription({
        patientName: values.patientName,
        phone: values.phone,
        notes: values.notes,
        productSlug: product?.slug,
        file: file as File,
      });
      setRequest(submitted);
      setFile(null);
      setConsent(false);
    },
  });

  useEffect(() => {
    if (request) doneHeading.current?.focus();
  }, [request]);

  const chooseFile = (next: File | null) => {
    const error = checkFile(next);
    setFile(error ? null : next);
    setFileError(next ? error : "");
    if (fileInput.current) fileInput.current.value = "";
  };

  if (request) {
    return (
      <div className="rounded-panel bg-surface p-6 ring-1 ring-line md:p-8">
        <FileCheck2 aria-hidden className="size-9 text-brand-600" strokeWidth={1.6} />
        <h2 ref={doneHeading} tabIndex={-1} className="mt-3 text-2xl outline-none">
          Prescription received
        </h2>
        <p className="mt-2 text-ink-600">
          Your reference is <strong className="text-ink-900">{request.reference}</strong>. A pharmacist will review{" "}
          {request.productName} for {request.patientName} {reviewTime}. Check your account for the answer. Once it is approved you
          can order the medicine from its page.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <ButtonLink href="/account/prescriptions">See your requests</ButtonLink>
          <ButtonLink href="/shop" variant="secondary">
            Continue shopping
          </ButtonLink>
        </div>
      </div>
    );
  }

  return (
    <form
      ref={formRef}
      noValidate
      className="space-y-6"
      onSubmit={(event) => {
        const nextFileError = checkFile(file);
        setFileError(nextFileError);
        setConsentError(consent ? "" : "Please confirm before sending");
        if (nextFileError || !consent) {
          event.preventDefault();
          (nextFileError ? fileInput.current : formRef.current?.querySelector<HTMLElement>('[name="consent"]'))?.focus();
          return;
        }
        handleSubmit(event);
      }}
    >
      <SelectField label="Medicine" {...field("product")}>
        {products.map(({ slug, name }) => (
          <option key={slug} value={slug}>
            {name}
          </option>
        ))}
        <option value={OTHER}>Something else on my prescription</option>
      </SelectField>

      <div>
        <p id={`${fileId}-label`} className="mb-1.5 font-semibold">
          Prescription
        </p>
        <label
          htmlFor={fileId}
          onDragOver={(event) => {
            event.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(event) => {
            event.preventDefault();
            setDragging(false);
            chooseFile(event.dataTransfer.files[0] ?? null);
          }}
          className={cn(
            "flex cursor-pointer flex-col items-center rounded-card border-2 border-dashed px-4 py-8 text-center transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand-600",
            fileError ? "border-danger" : dragging ? "border-brand-600 bg-brand-100" : "border-line-strong hover:bg-brand-50",
          )}
        >
          <FileUp aria-hidden className="size-8 text-brand-600" strokeWidth={1.6} />
          <span className="mt-2 font-semibold">{file ? "Choose a different file" : "Take a photo or choose a file"}</span>
          <span id={`${fileId}-hint`} className="text-sm text-ink-600">
            JPG, PNG or PDF, up to {maxFileSizeMb} MB
          </span>
          <input
            ref={fileInput}
            id={fileId}
            type="file"
            accept={ACCEPTED.join(",")}
            aria-labelledby={`${fileId}-label`}
            aria-describedby={fileError ? `${fileId}-error` : `${fileId}-hint`}
            aria-invalid={fileError ? true : undefined}
            className="sr-only"
            onChange={(event) => chooseFile(event.target.files?.[0] ?? null)}
          />
        </label>
        {file && (
          <p role="status" className="mt-2 flex items-center gap-2 rounded-field bg-brand-50 pl-4">
            <FileCheck2 aria-hidden className="size-5 shrink-0 text-brand-600" />
            <span className="min-w-0 flex-1 truncate">{file.name}</span>
            <button type="button" aria-label={`Remove ${file.name}`} onClick={() => chooseFile(null)} className="grid size-11 place-items-center rounded-full hover:bg-brand-100">
              <X aria-hidden className="size-4" />
            </button>
          </p>
        )}
        {fileError && (
          <p id={`${fileId}-error`} role="alert" className="mt-1.5 flex items-center gap-1.5 text-sm font-medium text-danger">
            <CircleAlert aria-hidden className="size-4" />
            {fileError}
          </p>
        )}
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <TextField label="Patient's full name" {...field("patientName")} />
        <TextField label="Mobile number" type="tel" autoComplete="tel" hint="So a pharmacist can reach you" {...field("phone")} />
      </div>
      <TextArea label="Anything we should know" optional rows={3} hint="Allergies, other medicines or delivery notes" {...field("notes")} />

      <div>
        <label className="flex items-start gap-3">
          <input
            type="checkbox"
            name="consent"
            checked={consent}
            aria-invalid={consentError ? true : undefined}
            onChange={(event) => {
              setConsent(event.target.checked);
              setConsentError("");
            }}
            className="mt-0.5 size-5 shrink-0 accent-brand-600"
          />
          <span>
            This prescription is genuine, was issued for the patient named above, and may be reviewed by a pharmacist.
          </span>
        </label>
        {consentError && (
          <p role="alert" className="mt-1.5 text-sm font-medium text-danger">
            {consentError}
          </p>
        )}
      </div>

      <FormError>{formError}</FormError>
      <Button type="submit" size="lg" pending={pending} className="max-sm:w-full">
        {pending ? "Sending" : "Send for review"}
      </Button>
    </form>
  );
}
