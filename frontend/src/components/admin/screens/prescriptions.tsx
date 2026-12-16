"use client";

import { ExternalLink } from "lucide-react";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useAdminData } from "@/hooks/useAdminData";
import { adminHttp } from "@/lib/api/admin";
import { errorText } from "@/lib/api/http";
import { formatDate, formatDateTime } from "@/lib/format";
import { useCan } from "@/store/admin";
import { toast } from "@/store/toast";
import type { PrescriptionDetail, PrescriptionRow } from "@/types/admin";
import { Form, SelectField, TextArea, TextField } from "../form";
import { History } from "../History";
import { optionsOf, prescriptionStatus } from "../labels";
import { Contact } from "../order-columns";
import { ResourceList } from "../ResourceList";
import { Alert, Button, Card, Facts, PageHeading, Pill, TextLink, Waiting } from "../ui";

export function PrescriptionsScreen() {
  return (
    <ResourceList<PrescriptionRow>
      title="Prescriptions"
      noun="prescription"
      path="/admin/prescriptions/"
      searchHint="Reference, patient, email or phone"
      filters={[{ name: "status", label: "Status", options: optionsOf(prescriptionStatus) }]}
      columns={[
        { header: "Reference", cell: (row) => <TextLink href={`/admin/prescriptions/${row.id}`}>{row.reference}</TextLink> },
        { header: "Patient", cell: (row) => row.patientName },
        { header: "Medicine", cell: (row) => row.productName },
        { header: "Customer", cell: (row) => <Contact person={row.customer} /> },
        { header: "Received", cell: (row) => formatDateTime(row.createdAt) },
        { header: "Status", cell: (row) => <Pill label={prescriptionStatus[row.status]} /> },
      ]}
    />
  );
}

/** Private, so it is fetched with the session. Each opening is logged by the API. */
function PrescriptionFile({ prescription }: { prescription: PrescriptionDetail }) {
  const [url, setUrl] = useState<string>();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  useEffect(() => () => (url ? URL.revokeObjectURL(url) : undefined), [url]);

  const open = async () => {
    setPending(true);
    setError("");
    try {
      setUrl(URL.createObjectURL(await adminHttp.blob(`/admin/prescriptions/${prescription.id}/file/`)));
    } catch (problem) {
      setError(errorText(problem));
    } finally {
      setPending(false);
    }
  };

  return (
    <Card
      title="Prescription file"
      action={
        url && (
          <a href={url} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 font-semibold text-a-accent hover:underline">
            Full size
            <ExternalLink aria-hidden className="size-4" />
            <span className="sr-only">(opens in a new tab)</span>
          </a>
        )
      }
    >
      {url ? (
        prescription.isPdf ? (
          <iframe src={url} title={`Prescription ${prescription.reference}`} className="h-[34rem] w-full rounded-lg bg-white ring-1 ring-a-line" />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element -- a private file held in memory
          <img src={url} alt={`Prescription ${prescription.reference}`} className="max-h-[40rem] w-full rounded-lg bg-white object-contain ring-1 ring-a-line" />
        )
      ) : (
        <div className="space-y-3">
          <p className="break-all text-a-muted">{prescription.fileName}</p>
          <Alert>{error}</Alert>
          <Button variant="secondary" pending={pending} onClick={open}>
            Open file
          </Button>
        </div>
      )}
    </Card>
  );
}

function ReviewCard({ prescription, onReviewed }: { prescription: PrescriptionDetail; onReviewed: (data: PrescriptionDetail) => void }) {
  const { data: medicines, error } = useAdminData<{ id: number; name: string }[]>("/admin/prescriptions/medicines/");
  const [status, setStatus] = useState(prescription.status === "rejected" ? "rejected" : "approved");
  const [today] = useState(() => new Intl.DateTimeFormat("en-CA").format(new Date()));
  const reviewed = prescription.status !== "pending";
  if (!medicines) return <Waiting error={error} />;

  return (
    <Card title={reviewed ? "Change the decision" : "Review"}>
      <Form
        submitLabel={status === "approved" ? "Approve prescription" : "Reject prescription"}
        danger={status === "rejected"}
        onSubmit={async (data) => {
          const { product, approved_quantity, valid_until, ...rest } = Object.fromEntries(data);
          const body = status === "approved" ? { ...rest, product, approved_quantity, valid_until } : rest;
          onReviewed(await adminHttp.post<PrescriptionDetail>(`/admin/prescriptions/${prescription.id}/review/`, body));
          toast.show(status === "approved" ? "Prescription approved" : "Prescription rejected");
        }}
      >
        <fieldset>
          <legend className="mb-1 text-sm font-semibold">Decision</legend>
          <div className="flex flex-wrap gap-x-6">
            {(["approved", "rejected"] as const).map((value) => (
              <label key={value} className="flex min-h-10 items-center gap-2.5">
                <input type="radio" name="status" value={value} checked={status === value} onChange={() => setStatus(value)} className="size-5 accent-brand-600" />
                {value === "approved" ? "Approve" : "Reject"}
              </label>
            ))}
          </div>
        </fieldset>
        {status === "approved" && (
          <>
            <SelectField name="product" label="Medicine" defaultValue={prescription.product ?? ""} hint="The customer can order only this one." required>
              <option value="">Choose the medicine</option>
              {medicines.map(({ id, name }) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </SelectField>
            <div className="grid gap-5 sm:grid-cols-2">
              <TextField name="approved_quantity" label="Packs allowed" type="number" min={1} max={1000} defaultValue={prescription.approvedQuantity} required />
              <TextField name="valid_until" label="Valid until" type="date" min={today} defaultValue={prescription.validUntil} required />
            </div>
          </>
        )}
        <TextArea
          key={status}
          name="reviewer_note"
          label={status === "approved" ? "Message to the customer" : "Reason for the customer"}
          rows={3}
          maxLength={300}
          required={status === "rejected"}
          defaultValue={prescription.reviewerNote}
        />
      </Form>
    </Card>
  );
}

export function PrescriptionScreen() {
  const { id } = useParams<{ id: string }>();
  const can = useCan();
  const { data: prescription, error, reload, setData } = useAdminData<PrescriptionDetail>(`/admin/prescriptions/${id}/`);
  const back = { href: "/admin/prescriptions", label: "Prescriptions" };

  if (!prescription) {
    return (
      <>
        <PageHeading title="Prescription" back={back} />
        <Waiting error={error} onRetry={reload} className="h-96" />
      </>
    );
  }

  const approved = prescription.status === "approved";
  return (
    <>
      <PageHeading title={prescription.reference} back={back} note={<Pill label={prescriptionStatus[prescription.status]} />} />
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-2">
        <div className="space-y-5">
          <PrescriptionFile prescription={prescription} />
          <Card title="Request">
            <Facts
              items={[
                ["Patient", prescription.patientName],
                ["Phone", prescription.phone],
                ["Medicine", prescription.productName],
                ["Sent by", `${prescription.customer.fullName}, ${prescription.customer.email}`],
                ["Received", formatDateTime(prescription.createdAt)],
                ...(approved
                  ? ([
                      ["Packs ordered", `${prescription.orderedQuantity} of ${prescription.approvedQuantity}`],
                      ["Valid until", formatDate(prescription.validUntil)],
                    ] as [string, string][])
                  : []),
              ]}
            />
            {prescription.notes && (
              <>
                <h3 className="mt-4 text-base">Customer&apos;s notes</h3>
                <p className="mt-1 break-words whitespace-pre-line">{prescription.notes}</p>
              </>
            )}
          </Card>
        </div>
        <div className="space-y-5">
          {can("pharmacy.review_prescription") && (
            <ReviewCard key={prescription.history.length} prescription={prescription} onReviewed={setData} />
          )}
          <Card title="Status history">
            <History entries={prescription.history} labels={prescriptionStatus} automatic="automatic" />
          </Card>
        </div>
      </div>
    </>
  );
}
