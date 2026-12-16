"use client";

import { useState } from "react";
import { adminHttp } from "@/lib/api/admin";
import { formatDateTime, formatPrice } from "@/lib/format";
import { useCan, useStaff } from "@/store/admin";
import { toast } from "@/store/toast";
import type { Payment } from "@/types/admin";
import { Dialog } from "../Dialog";
import { Form, TextField } from "../form";
import { paymentStatus } from "../labels";
import { Contact } from "../order-columns";
import { ResourceList } from "../ResourceList";
import { Button, Facts, Pill, TextLink } from "../ui";
import { orderFilters } from "./orders";

function PaymentDetails({ payment: initial, onChanged }: { payment: Payment; onChanged: () => void }) {
  const can = useCan();
  const [open, setOpen] = useState(false);
  const [changed, setChanged] = useState<Payment | null>(null);
  const [refunding, setRefunding] = useState(false);
  const payment = changed ?? initial;

  const save = async (action: string, data: FormData, message: string) => {
    setChanged(await adminHttp.post<Payment>(`/admin/payments/${payment.id}/${action}/`, Object.fromEntries(data)));
    toast.show(message);
    onChanged();
  };
  const close = () => {
    setOpen(false);
    setRefunding(false);
    setChanged(null);
  };
  const waiting = payment.paymentStatus === "pending" || payment.paymentStatus === "failed";

  return (
    <>
      <Button variant="secondary" small onClick={() => setOpen(true)} aria-label={`Open payment ${payment.orderNumber}`}>
        Open
      </Button>
      {open && (
        <Dialog title={`Payment for ${payment.orderNumber}`} onClose={close}>
          <div className="space-y-6">
            <Facts
              items={[
                ["Status", <Pill key="status" label={paymentStatus[payment.paymentStatus]} />],
                ["Amount", formatPrice(payment.totalAmount)],
                ["Method", payment.paymentMethod],
                ["Customer", payment.customer.fullName],
                ["Reference", payment.paymentReference || "None"],
              ]}
            />
            {payment.refunds.length > 0 && (
              <section>
                <h3 className="text-base">Refunds</h3>
                <ul className="mt-1 divide-y divide-a-line">
                  {payment.refunds.map((refund) => (
                    <li key={refund.id} className="flex justify-between gap-4 py-2">
                      <div className="min-w-0">
                        <p className="break-words">{refund.reason}</p>
                        <p className="text-sm text-a-muted">
                          {formatDateTime(refund.createdAt)}, {refund.createdBy}
                          {refund.reference && `, ${refund.reference}`}
                        </p>
                      </div>
                      <p className="font-semibold tabular-nums">{formatPrice(refund.amount)}</p>
                    </li>
                  ))}
                </ul>
              </section>
            )}
            {waiting && can("orders.change_payment") && (
              <section>
                <h3 className="mb-3 text-base">Record the payment</h3>
                <Form key="paid" submitLabel="Mark as paid" onSubmit={(data) => save("mark-paid", data, "Payment recorded")}>
                  <TextField name="reference" label="Receipt number" maxLength={100} />
                </Form>
              </section>
            )}
            {payment.refundable > 0 && can("orders.refund_payment") && !refunding && (
              <Button variant="danger" onClick={() => setRefunding(true)}>
                Refund
              </Button>
            )}
            {payment.refundable > 0 && refunding && (
              <section>
                <h3 className="text-base">Refund the customer</h3>
                <p className="mt-1 mb-3 text-sm text-a-muted">This records the refund. Return the money yourself, the way it was paid.</p>
                <Form
                  key="refund"
                  danger
                  submitLabel="Record refund"
                  onCancel={() => setRefunding(false)}
                  onSubmit={async (data) => {
                    await save("refund", data, "Refund recorded");
                    setRefunding(false);
                  }}
                >
                  <TextField
                    name="amount"
                    label="Amount"
                    type="number"
                    min="0.01"
                    max={payment.refundable}
                    step="0.01"
                    defaultValue={payment.refundable}
                    hint={`Up to ${formatPrice(payment.refundable)}.`}
                    required
                  />
                  <TextField name="reason" label="Reason" maxLength={300} required />
                  <TextField name="reference" label="Reference" maxLength={100} />
                </Form>
              </section>
            )}
          </div>
        </Dialog>
      )}
    </>
  );
}

export function PaymentsScreen() {
  const staff = useStaff();
  const ordersVisible = Boolean(staff && "orders" in staff.access);
  return (
    <ResourceList<Payment>
      title="Payments"
      noun="payment"
      path="/admin/payments/"
      searchHint="Order number, name, email or reference"
      filters={orderFilters.filter(({ name }) => name !== "status")}
      columns={[
        {
          header: "Order",
          cell: (row) =>
            ordersVisible ? <TextLink href={`/admin/orders/${row.id}`}>{row.orderNumber}</TextLink> : <span className="font-semibold">{row.orderNumber}</span>,
        },
        { header: "Customer", cell: (row) => <Contact person={row.customer} /> },
        { header: "Placed", cell: (row) => formatDateTime(row.createdAt) },
        { header: "Method", cell: (row) => row.paymentMethod },
        {
          header: "Amount",
          numeric: true,
          cell: (row) => {
            const refunded = row.refunds.reduce((sum, refund) => sum + refund.amount, 0);
            return (
              <>
                {formatPrice(row.totalAmount)}
                {refunded > 0 && <span className="block text-sm text-a-muted">{formatPrice(refunded)} refunded</span>}
              </>
            );
          },
        },
        { header: "Status", cell: (row) => <Pill label={paymentStatus[row.paymentStatus]} /> },
        { header: "Actions", actions: true, cell: (row, reload) => <PaymentDetails payment={row} onChanged={reload} /> },
      ]}
    />
  );
}
