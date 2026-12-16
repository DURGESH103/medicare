import { formatDateTime, formatPrice } from "@/lib/format";
import type { OrderRow, Person } from "@/types/admin";
import type { Column } from "./DataTable";
import { orderStatus, paymentStatus } from "./labels";
import { Pill, TextLink } from "./ui";

export const Contact = ({ person }: { person: Person }) => (
  <>
    <span className="block">{person.fullName}</span>
    <span className="block text-sm break-all text-a-muted">{person.email}</span>
  </>
);

/** Used by the order list, the dashboard and a customer's page. */
export const orderColumns: Column<OrderRow>[] = [
  { header: "Order", cell: (order) => <TextLink href={`/admin/orders/${order.id}`}>{order.orderNumber}</TextLink> },
  { header: "Customer", cell: (order) => <Contact person={order.customer} /> },
  { header: "Placed", cell: (order) => formatDateTime(order.createdAt) },
  { header: "Items", numeric: true, cell: (order) => order.itemCount },
  { header: "Total", numeric: true, cell: (order) => formatPrice(order.totalAmount) },
  { header: "Payment", cell: (order) => <Pill label={paymentStatus[order.paymentStatus]} /> },
  { header: "Status", cell: (order) => <Pill label={orderStatus[order.orderStatus]} /> },
];
