"use client";

import Image from "next/image";
import { useState } from "react";
import { adminHttp } from "@/lib/api/admin";
import { mediaUrl } from "@/lib/api/http";
import { useCan } from "@/store/admin";
import { toast } from "@/store/toast";
import type { AdminCategory } from "@/types/admin";
import { Dialog } from "../Dialog";
import { CheckField, Form, ImageField, TextField } from "../form";
import { ResourceList } from "../ResourceList";
import { DeleteButton } from "../RowActions";
import { Button, Pill } from "../ui";

function CategoryButton({ category, onSaved }: { category?: AdminCategory; onSaved: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant={category ? "secondary" : "primary"} small={Boolean(category)} onClick={() => setOpen(true)} aria-label={category && `Edit ${category.name}`}>
        {category ? "Edit" : "Add a category"}
      </Button>
      {open && (
        <Dialog title={category ? "Edit category" : "Add a category"} onClose={() => setOpen(false)}>
          <Form
            submitLabel={category ? "Save changes" : "Add category"}
            onSubmit={async (data) => {
              if (category) await adminHttp.patch(`/admin/categories/${category.id}/`, data);
              else await adminHttp.post("/admin/categories/", data);
              toast.show(category ? "Category saved" : "Category added");
              setOpen(false);
              onSaved();
            }}
          >
            <TextField name="name" label="Name" defaultValue={category?.name} maxLength={100} required />
            <TextField name="description" label="Description" defaultValue={category?.description} maxLength={255} required />
            <ImageField name="image" label="Picture" current={category?.image} required />
            <TextField name="image_alt" label="Picture description" hint="Read aloud by screen readers." defaultValue={category?.imageAlt} maxLength={255} required />
            <TextField name="position" label="Position" type="number" min={0} max={65535} hint="Lower numbers are shown first." defaultValue={category?.position ?? 0} required />
            <CheckField name="is_active" label="Show in the shop" hint="Hiding a category also hides its products." defaultChecked={category?.isActive ?? true} />
          </Form>
        </Dialog>
      )}
    </>
  );
}

export function CategoriesScreen() {
  const can = useCan();
  return (
    <ResourceList<AdminCategory>
      title="Categories"
      noun="category"
      nounPlural="categories"
      path="/admin/categories/"
      searchHint="Name"
      actions={(reload) => can("categories.add_category") && <CategoryButton onSaved={reload} />}
      columns={[
        {
          header: "Category",
          cell: (row) => (
            <div className="flex items-center gap-3">
              <Image src={mediaUrl(row.image)} alt="" width={44} height={44} className="size-11 shrink-0 rounded-lg object-cover" />
              <div>
                <span className="font-semibold">{row.name}</span>
                <span className="block text-sm text-a-muted">{row.description}</span>
              </div>
            </div>
          ),
        },
        { header: "Products", numeric: true, cell: (row) => row.productCount },
        { header: "Position", numeric: true, cell: (row) => row.position },
        { header: "In the shop", cell: (row) => <Pill label={row.isActive ? ["Shown", "good"] : ["Hidden", "quiet"]} /> },
        {
          header: "Actions",
          actions: true,
          cell: (row, reload) => (
            <>
              {can("categories.change_category") && <CategoryButton category={row} onSaved={reload} />}
              {can("categories.delete_category") && row.productCount === 0 && (
                <DeleteButton path={`/admin/categories/${row.id}/`} name={row.name} onDone={reload} />
              )}
            </>
          ),
        },
      ]}
    />
  );
}
