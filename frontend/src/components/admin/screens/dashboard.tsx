"use client";

import { Boxes, Clock, FileText, IndianRupee, MessageSquare, Pill as PillIcon, ShoppingBag, Users, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useAdminData } from "@/hooks/useAdminData";
import { formatPrice } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useStaff } from "@/store/admin";
import type { Dashboard } from "@/types/admin";
import { DataTable } from "../DataTable";
import { orderStatus, stockLevel } from "../labels";
import { orderColumns } from "../order-columns";
import { SalesChart } from "../SalesChart";
import { Alert, Card, PageHeading, Pill, TextLink, Waiting } from "../ui";

const PERIODS = [7, 30, 90];

interface Tile {
  label: string;
  value?: number;
  money?: boolean;
  /** Something to deal with today. */
  task?: boolean;
  href: string;
  icon: LucideIcon;
}

function Tiles({ data }: { data: Dashboard }) {
  const tiles: Tile[] = [
    { label: "Revenue received", value: data.revenue, money: true, href: "/admin/payments?payment_status=paid", icon: IndianRupee },
    { label: "Total orders", value: data.totalOrders, href: "/admin/orders", icon: ShoppingBag },
    { label: "Customers", value: data.totalCustomers, href: "/admin/customers", icon: Users },
    { label: "Products on sale", value: data.totalProducts, href: "/admin/products?is_active=true", icon: PillIcon },
    { label: "Pending orders", value: data.pendingOrders, task: true, href: "/admin/orders?status=pending", icon: Clock },
    { label: "Prescriptions to review", value: data.pendingPrescriptions, task: true, href: "/admin/prescriptions?status=pending", icon: FileText },
    { label: "Low or out of stock", value: data.lowStockCount, task: true, href: "/admin/inventory", icon: Boxes },
    { label: "Open messages", value: data.openMessages, task: true, href: "/admin/messages?is_resolved=false", icon: MessageSquare },
  ];
  return (
    <ul className="grid grid-cols-2 gap-3 xl:grid-cols-4">
      {tiles.map(
        ({ label, value, money, task, href, icon: Icon }) =>
          value !== undefined && (
            <li key={label}>
              <Link href={href} className="flex h-full items-start justify-between gap-3 rounded-xl bg-a-surface p-4 ring-1 ring-a-line transition-shadow hover:ring-a-control sm:p-5">
                <span>
                  <span className="block text-sm font-medium text-a-muted">{label}</span>
                  <span className="mt-1 block font-display text-2xl font-bold sm:text-[1.75rem]">
                    {money ? formatPrice(value) : value.toLocaleString()}
                  </span>
                </span>
                <span aria-hidden className={cn("hidden size-10 shrink-0 place-items-center min-[26rem]:grid rounded-lg", task && value > 0 ? "bg-a-warn-soft text-a-warn" : "bg-a-accent-soft text-a-accent")}>
                  <Icon className="size-5" />
                </span>
              </Link>
            </li>
          ),
      )}
    </ul>
  );
}

function StatusBars({ rows }: { rows: NonNullable<Dashboard["ordersByStatus"]> }) {
  const most = Math.max(1, ...rows.map(({ count }) => count));
  return (
    <ul className="space-y-1">
      {rows.map(({ status, count }) => (
        <li key={status}>
          <Link href={`/admin/orders?status=${status}`} className="-mx-2 grid grid-cols-[6rem_1fr_2.5rem] items-center gap-3 rounded-lg px-2 py-2 hover:bg-a-raised">
            <span className="text-sm font-medium">{orderStatus[status][0]}</span>
            <span aria-hidden className="block h-2.5">
              <span className="block h-full rounded-r bg-a-chart" style={{ width: `${(count / most) * 100}%` }} />
            </span>
            <span className="text-right font-semibold tabular-nums">{count}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function DashboardScreen() {
  const staff = useStaff();
  const [days, setDays] = useState(30);
  const { data, error, loading, reload } = useAdminData<Dashboard>(`/admin/dashboard/?days=${days}`);
  const nothing = staff && !staff.isSuperuser && Object.keys(staff.access).length === 0;

  return (
    <>
      <PageHeading title="Dashboard" />
      {!data ? (
        <Waiting error={error} onRetry={reload} className="h-96" />
      ) : (
        <div className="space-y-5">
          <Alert>{error}</Alert>
          {nothing && (
            <Card>
              <p>Your account works, but nothing has been assigned to it yet. Ask a superuser to give you access under Staff.</p>
            </Card>
          )}
          <Tiles data={data} />
          <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-3">
            {data.sales && (
              <Card
                title="Sales by day"
                className={cn(data.ordersByStatus ? "xl:col-span-2" : "xl:col-span-3")}
                action={
                  <div role="group" aria-label="Period" className="flex rounded-lg bg-a-raised p-1">
                    {PERIODS.map((period) => (
                      <button
                        key={period}
                        type="button"
                        aria-pressed={days === period}
                        onClick={() => setDays(period)}
                        className={cn("min-h-9 rounded-md px-3 text-sm font-semibold", days === period ? "bg-brand-600 text-white" : "text-a-muted hover:text-a-text")}
                      >
                        {period} days
                      </button>
                    ))}
                  </div>
                }
              >
                <div aria-busy={loading} className={cn("transition-opacity", loading && "opacity-55")}>
                  <SalesChart days={data.sales} />
                </div>
              </Card>
            )}
            {data.ordersByStatus && (
              <Card title="Orders by status">
                <StatusBars rows={data.ordersByStatus} />
              </Card>
            )}
          </div>
          {data.recentOrders && (
            <Card title="Recent orders" flush action={<TextLink href="/admin/orders">All orders</TextLink>}>
              <DataTable caption="Recent orders" rows={data.recentOrders} columns={orderColumns} empty="No orders yet." />
            </Card>
          )}
          {data.lowStock && (
            <Card title="Low stock" flush action={<TextLink href="/admin/inventory">Inventory</TextLink>}>
              <DataTable
                caption="Products that are low or out of stock"
                rows={data.lowStock}
                empty="Every product has enough stock."
                columns={[
                  { header: "Product", cell: (row) => <span className="font-semibold">{row.name}</span> },
                  { header: "Category", cell: (row) => row.categoryName },
                  { header: "In stock", numeric: true, cell: (row) => row.stockQuantity },
                  { header: "Level", cell: (row) => <Pill label={stockLevel[row.stockLevel]} /> },
                ]}
              />
            </Card>
          )}
        </div>
      )}
    </>
  );
}
