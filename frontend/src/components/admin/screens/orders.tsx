"use client";

import { useParams } from "next/navigation";
import { useState } from "react";
import { useAdminData } from "@/hooks/useAdminData";
import { adminHttp } from "@/lib/api/admin";
import { formatDateTime, formatPrice } from "@/lib/format";
import { useCan, useStaff } from "@/store/admin";
import { toast } from "@/store/toast";
import type { OrderDetail, OrderRow } from "@/types/admin";
import type { OrderStatus } from "@/types/commerce";
import { Dialog } from "../Dialog";
import { Form, SelectField, TextField } from "../form";
import { History } from "../History";
import { optionsOf, orderStatus, paymentStatus } from "../labels";
import { orderColumns } from "../order-columns";
import { ResourceList, type Filter } from "../ResourceList";
import { Button, Card, Facts, PageHeading, Pill, TextLink, Waiting } from "../ui";

export const orderFilters: Filter[] = [
  { name: "status", label: "Status", options: optionsOf(orderStatus) },
  { name: "payment_status", label: "Payment", options: optionsOf(paymentStatus) },
  { name: "date_from", label: "From" },
  { name: "date_to", label: "To" },
];

export function OrdersScreen() {
  return (
    <ResourceList<OrderRow>
      title="Orders"
      noun="order"
      path="/admin/orders/"
      searchHint="Order number, name, email or phone"
      filters={orderFilters}
      columns={orderColumns}
    />
  );
}

const verbs: Partial<Record<OrderStatus, string>> = {
  confirmed: "Confirm order",
  packed: "Mark as packed",
  shipped: "Mark as dispatched",
  delivered: "Mark as delivered",
};

function StatusDialog({ order, status, onClose, onChanged }: { order: OrderDetail; status: OrderStatus; onClose: () => void; onChanged: (order: OrderDetail) => void }) {
  const cancelling = status === "cancelled";
  const choices = order.nextStatuses.filter((item) => item !== "cancelled");
  return (
    <Dialog title={cancelling ? `Cancel ${order.orderNumber}` : `Update ${order.orderNumber}`} onClose={onClose}>
      <Form
        submitLabel={cancelling ? "Cancel this order" : "Save status"}
        danger={cancelling}
        onSubmit={async (data) => {
          const changed = await adminHttp.post<OrderDetail>(`/admin/orders/${order.id}/status/`, { status, ...Object.fromEntries(data) });
          onChanged(changed);
          toast.show(`Order is now ${orderStatus[changed.orderStatus][0].toLowerCase()}`);
          onClose();
        }}
      >
        {cancelling ? (
          <p>The products go back into stock. A cancelled order cannot be opened again.</p>
        ) : (
          <SelectField name="status" label="New status" defaultValue={status}>
            {choices.map((choice) => (
              <option key={choice} value={choice}>
                {orderStatus[choice][0]}
              </option>
            ))}
          </SelectField>
        )}
        <TextField
          name="note"
          label={cancelling ? "Reason" : "Note"}
          required={cancelling}
          maxLength={300}
          hint={cancelling ? "The customer sees this." : "The customer sees this with the tracking, for example a courier number."}
        />
      </Form>
    </Dialog>
  );
}

export function OrderScreen() {
  const { id } = useParams<{ id: string }>();
  const can = useCan();
  const staff = useStaff();
  const { data: order, error, reload, setData } = useAdminData<OrderDetail>(`/admin/orders/${id}/`);
  const [changing, setChanging] = useState<OrderStatus | null>(null);
  const back = { href: "/admin/orders", label: "Orders" };

  if (!order) {
    return (
      <>
        <PageHeading title="Order" back={back} />
        <Waiting error={error} onRetry={reload} className="h-96" />
      </>
    );
  }

  const next = order.nextStatuses.find((status) => status !== "cancelled");
  const { deliveryAddress: to, customer } = order;
  return (
    <>
      <PageHeading title={order.orderNumber} back={back} note={<Pill label={orderStatus[order.orderStatus]} />}>
        {can("orders.change_order") && (
          <>
            {order.nextStatuses.includes("cancelled") && (
              <Button variant="danger" onClick={() => setChanging("cancelled")}>
                Cancel order
              </Button>
            )}
            {next && <Button onClick={() => setChanging(next)}>{verbs[next]}</Button>}
          </>
        )}
      </PageHeading>
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_21rem]">
        <div className="space-y-5">
          <Card title="Products">
            <ul className="divide-y divide-a-line">
              {order.items.map((item) => (
                <li key={item.id} className="flex flex-wrap justify-between gap-x-6 gap-y-1 py-3">
                  <div className="min-w-0 flex-1 basis-48">
                    <p className="font-semibold">{item.productName}</p>
                    <p className="text-sm text-a-muted">
                      {item.quantity} × {formatPrice(item.unitPrice)}
                      {item.prescription && `, prescription ${item.prescription}`}
                    </p>
                  </div>
                  <p className="font-semibold tabular-nums">{formatPrice(item.totalPrice)}</p>
                </li>
              ))}
            </ul>
            <Facts
              className="border-t border-a-line pt-4"
              items={[
                ["Products", formatPrice(order.subtotal)],
                ["Delivery", order.deliveryFee ? formatPrice(order.deliveryFee) : "Free"],
                ["Total", <strong key="total">{formatPrice(order.totalAmount)}</strong>],
              ]}
            />
          </Card>
          <Card title="Status history">
            <History entries={order.history} labels={orderStatus} automatic="automatic" />
          </Card>
        </div>
        <div className="space-y-5">
          <Card title="Customer">
            <p className="font-semibold">{customer.fullName}</p>
            <p className="break-all text-a-muted">{customer.email}</p>
            <p className="text-a-muted">{customer.phone}</p>
            {staff && "customers" in staff.access && (
              <TextLink href={`/admin/customers/${customer.id}`} className="mt-2 inline-block">
                See customer
              </TextLink>
            )}
          </Card>
          <Card title="Delivery address">
            <address className="break-words not-italic">
              <span className="block font-semibold">{to.fullName}</span>
              {[to.line1, to.line2, `${to.city}, ${to.region} ${to.postalCode}`].filter(Boolean).map((line) => (
                <span key={line} className="block">
                  {line}
                </span>
              ))}
              <span className="mt-1 block text-a-muted">{to.phone}</span>
            </address>
          </Card>
          <Card title="Payment">
            <Facts
              items={[
                ["Placed", formatDateTime(order.createdAt)],
                ["Method", order.paymentMethod],
                ["Status", <Pill key="status" label={paymentStatus[order.paymentStatus]} />],
              ]}
            />
            {staff && "payments" in staff.access && (
              <TextLink href={`/admin/payments?search=${order.orderNumber}`} className="mt-3 inline-block">
                Open payment
              </TextLink>
            )}
          </Card>
        </div>
      </div>
      {changing && <StatusDialog order={order} status={changing} onClose={() => setChanging(null)} onChanged={setData} />}
    </>
  );
}
