"use client";

import { useParams } from "next/navigation";
import { useState } from "react";
import { useAdminData } from "@/hooks/useAdminData";
import { adminHttp } from "@/lib/api/admin";
import { errorText } from "@/lib/api/http";
import { formatDate, formatDateTime, formatPrice } from "@/lib/format";
import { useCan, useStaff } from "@/store/admin";
import { toast } from "@/store/toast";
import type { CustomerDetail, CustomerRow, OrderRow, Page } from "@/types/admin";
import { DataTable } from "../DataTable";
import type { Label } from "../labels";
import { orderColumns } from "../order-columns";
import { ResourceList } from "../ResourceList";
import { Button, Card, Facts, PageHeading, Pill, TextLink, Waiting } from "../ui";

const accountStatus = (active: boolean): Label => (active ? ["Active", "good"] : ["Blocked", "bad"]);

export function CustomersScreen() {
  return (
    <ResourceList<CustomerRow>
      title="Customers"
      noun="customer"
      path="/admin/customers/"
      searchHint="Name, email or phone"
      filters={[
        {
          name: "is_active",
          label: "Account",
          options: [
            { value: "true", label: "Active" },
            { value: "false", label: "Blocked" },
          ],
        },
      ]}
      columns={[
        {
          header: "Customer",
          cell: (row) => (
            <>
              <TextLink href={`/admin/customers/${row.id}`}>{row.fullName}</TextLink>
              <span className="block text-sm break-all text-a-muted">{row.email}</span>
            </>
          ),
        },
        { header: "Phone", cell: (row) => <span className="whitespace-nowrap">{row.phone || "None"}</span> },
        { header: "Joined", cell: (row) => <span className="whitespace-nowrap">{formatDate(row.createdAt)}</span> },
        { header: "Orders", numeric: true, cell: (row) => row.orderCount },
        { header: "Total ordered", numeric: true, cell: (row) => formatPrice(row.totalSpent) },
        { header: "Account", cell: (row) => <Pill label={accountStatus(row.isActive)} /> },
      ]}
    />
  );
}

function OrderHistory({ customer }: { customer: number }) {
  const { data, error, reload } = useAdminData<Page<OrderRow>>(`/admin/orders/?customer=${customer}`);
  return (
    <Card title="Order history" flush action={data && data.count > data.results.length && <span className="text-sm text-a-muted">Latest {data.results.length} of {data.count}</span>}>
      {data ? (
        <DataTable caption="Order history" rows={data.results} columns={orderColumns.filter(({ header }) => header !== "Customer")} empty="No orders yet." />
      ) : (
        <div className="p-5">
          <Waiting error={error} onRetry={reload} className="h-32" />
        </div>
      )}
    </Card>
  );
}

export function CustomerScreen() {
  const { id } = useParams<{ id: string }>();
  const can = useCan();
  const staff = useStaff();
  const { data: customer, error, reload, setData } = useAdminData<CustomerDetail>(`/admin/customers/${id}/`);
  const [pending, setPending] = useState(false);
  const back = { href: "/admin/customers", label: "Customers" };

  if (!customer) {
    return (
      <>
        <PageHeading title="Customer" back={back} />
        <Waiting error={error} onRetry={reload} className="h-96" />
      </>
    );
  }

  const toggle = async () => {
    const block = customer.isActive;
    if (block && !window.confirm(`Block ${customer.fullName}? They will be signed out and cannot order until you unblock them.`)) return;
    setPending(true);
    try {
      setData(await adminHttp.patch<CustomerDetail>(`/admin/customers/${id}/`, { isActive: !block }));
      toast.show(block ? "Customer blocked" : "Customer unblocked");
    } catch (problem) {
      toast.show(errorText(problem));
    } finally {
      setPending(false);
    }
  };

  return (
    <>
      <PageHeading title={customer.fullName} back={back} note={<Pill label={accountStatus(customer.isActive)} />}>
        {can("accounts.manage_customers") && (
          <Button variant={customer.isActive ? "danger" : "primary"} pending={pending} onClick={toggle}>
            {customer.isActive ? "Block customer" : "Unblock customer"}
          </Button>
        )}
      </PageHeading>
      <div className="space-y-5">
        <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-2">
          <Card title="Profile">
            <Facts
              items={[
                ["Email", customer.email],
                ["Phone", customer.phone || "None"],
                ["Joined", formatDate(customer.createdAt)],
                ["Last sign-in", customer.lastLogin ? formatDateTime(customer.lastLogin) : "Never"],
                ["Orders", customer.orderCount],
                ["Total ordered", formatPrice(customer.totalSpent)],
              ]}
            />
          </Card>
          <Card title="Saved addresses">
            {customer.addresses.length === 0 && <p className="text-a-muted">None saved.</p>}
            <ul className="divide-y divide-a-line">
              {customer.addresses.map((address) => (
                <li key={address.id} className="py-3 first:pt-0 last:pb-0">
                  <p className="font-semibold">
                    {address.label || address.fullName}
                    {address.isDefault && <span className="font-normal text-a-muted"> (default)</span>}
                  </p>
                  <address className="text-a-muted not-italic">
                    {[address.line1, address.line2, address.city, address.region].filter(Boolean).join(", ")} {address.postalCode}
                  </address>
                </li>
              ))}
            </ul>
          </Card>
        </div>
        {staff && "orders" in staff.access && <OrderHistory customer={customer.id} />}
      </div>
    </>
  );
}
