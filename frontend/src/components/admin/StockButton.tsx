"use client";

import { useState } from "react";
import { adminHttp } from "@/lib/api/admin";
import { useCan } from "@/store/admin";
import { toast } from "@/store/toast";
import type { ProductRow } from "@/types/admin";
import { Dialog } from "./Dialog";
import { Form, SelectField, TextField } from "./form";
import { Button } from "./ui";

/** Adds or removes units, so stock sold in the meantime still counts. */
export function StockButton({ product, onChanged }: { product: ProductRow; onChanged: () => void }) {
  const can = useCan();
  const [open, setOpen] = useState(false);
  if (!can("products.adjust_stock")) return null;
  return (
    <>
      <Button variant="secondary" small onClick={() => setOpen(true)} aria-label={`Change stock of ${product.name}`}>
        Change stock
      </Button>
      {open && (
        <Dialog title="Change stock" onClose={() => setOpen(false)}>
          <p className="mb-5">
            <span className="font-semibold">{product.name}</span>, {product.stockQuantity} in stock
          </p>
          <Form
            submitLabel="Save stock"
            onSubmit={async (data) => {
              const units = Number(data.get("change"));
              const changed = await adminHttp.post<ProductRow>(`/admin/products/${product.id}/stock/`, {
                change: data.get("direction") === "remove" ? -units : units,
              });
              toast.show(`Now ${changed.stockQuantity} in stock`);
              setOpen(false);
              onChanged();
            }}
          >
            <div className="grid gap-5 sm:grid-cols-2">
              <SelectField name="direction" label="What changed">
                <option value="add">Units arrived</option>
                <option value="remove">Units removed</option>
              </SelectField>
              <TextField name="change" label="Units" type="number" min={1} max={1000000} step={1} required />
            </div>
          </Form>
        </Dialog>
      )}
    </>
  );
}
