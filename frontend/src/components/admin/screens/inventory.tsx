"use client";

import { useStaff } from "@/store/admin";
import type { ProductRow } from "@/types/admin";
import { optionsOf, stockLevel } from "../labels";
import { ResourceList } from "../ResourceList";
import { StockButton } from "../StockButton";
import { Pill } from "../ui";
import { ProductName, useCategories, yesNo } from "./products";

export function InventoryScreen() {
  const staff = useStaff();
  const categories = useCategories();
  const linked = Boolean(staff && "products" in staff.access);
  return (
    <ResourceList<ProductRow>
      title="Inventory"
      noun="product"
      path="/admin/products/"
      searchHint="Name, SKU or brand"
      filters={[
        { name: "stock", label: "Stock", options: optionsOf(stockLevel) },
        { name: "category", label: "Category", options: (categories.data?.results ?? []).map(({ id, name }) => ({ value: String(id), label: name })) },
        { name: "is_active", label: "In the shop", options: yesNo("Shown", "Hidden") },
      ]}
      columns={[
        {
          header: "Product",
          cell: (row) =>
            linked ? (
              <ProductName product={row} />
            ) : (
              <>
                <span className="font-semibold">{row.name}</span>
                <span className="block text-sm text-a-muted">{row.sku}</span>
              </>
            ),
        },
        { header: "Category", cell: (row) => row.categoryName },
        { header: "In stock", numeric: true, cell: (row) => <span className="font-semibold">{row.stockQuantity}</span> },
        { header: "Level", cell: (row) => <Pill label={stockLevel[row.stockLevel]} /> },
        { header: "Actions", actions: true, cell: (row, reload) => <StockButton product={row} onChanged={reload} /> },
      ]}
    />
  );
}
