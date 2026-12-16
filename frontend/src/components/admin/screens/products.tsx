"use client";

import Image from "next/image";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { useAdminData } from "@/hooks/useAdminData";
import { adminHttp } from "@/lib/api/admin";
import { errorText, mediaUrl } from "@/lib/api/http";
import { formatPrice } from "@/lib/format";
import { useCan } from "@/store/admin";
import { toast } from "@/store/toast";
import type { AdminCategory, Page, ProductDetail, ProductRow } from "@/types/admin";
import { Dialog } from "../Dialog";
import { CheckField, Form, ImageField, SelectField, TextArea, TextField } from "../form";
import { optionsOf, stockLevel } from "../labels";
import { ResourceList } from "../ResourceList";
import { StockButton } from "../StockButton";
import { Button, ButtonLink, Card, PageHeading, Pill, TextLink, Waiting } from "../ui";

/** Every category, for choosing one. */
export const useCategories = () => useAdminData<Page<AdminCategory>>("/admin/categories/?page_size=100");

export const yesNo = (yes: string, no: string) => [
  { value: "true", label: yes },
  { value: "false", label: no },
];

export function ProductName({ product }: { product: ProductRow }) {
  return (
    <div className="flex items-center gap-3">
      <Image src={mediaUrl(product.productImage)} alt="" width={44} height={44} className="size-11 shrink-0 rounded-lg bg-white object-contain ring-1 ring-a-line" />
      <div className="min-w-0">
        <TextLink href={`/admin/products/${product.id}`}>{product.name}</TextLink>
        <span className="block text-sm text-a-muted">
          {product.sku}, {product.packSize}
        </span>
      </div>
    </div>
  );
}

export function ProductsScreen() {
  const can = useCan();
  const categories = useCategories();
  return (
    <ResourceList<ProductRow>
      title="Products"
      noun="product"
      path="/admin/products/"
      searchHint="Name, SKU or brand"
      actions={can("products.add_product") && <ButtonLink href="/admin/products/new">Add a product</ButtonLink>}
      filters={[
        { name: "category", label: "Category", options: (categories.data?.results ?? []).map(({ id, name }) => ({ value: String(id), label: name })) },
        { name: "stock", label: "Stock", options: optionsOf(stockLevel) },
        { name: "requires_prescription", label: "Prescription", options: yesNo("Needed", "Not needed") },
        { name: "is_active", label: "In the shop", options: yesNo("Shown", "Hidden") },
      ]}
      columns={[
        { header: "Product", cell: (row) => <ProductName product={row} /> },
        { header: "Category", cell: (row) => row.categoryName },
        {
          header: "Price",
          numeric: true,
          cell: (row) =>
            row.discountPrice === null ? (
              formatPrice(row.price)
            ) : (
              <>
                {formatPrice(row.discountPrice)}
                <span className="block text-sm text-a-muted">
                  <span className="sr-only">normally </span>
                  <s>{formatPrice(row.price)}</s>
                </span>
              </>
            ),
        },
        {
          header: "Stock",
          cell: (row) => (
            <span className="inline-flex items-center gap-2">
              <span className="tabular-nums">{row.stockQuantity}</span>
              {row.stockLevel !== "ok" && <Pill label={stockLevel[row.stockLevel]} />}
            </span>
          ),
        },
        { header: "Prescription", cell: (row) => (row.requiresPrescription ? <Pill label={["Needed", "info"]} /> : "No") },
        { header: "In the shop", cell: (row) => <Pill label={row.isActive ? ["Shown", "good"] : ["Hidden", "quiet"]} /> },
      ]}
    />
  );
}

const lines = (text: FormDataEntryValue | null) =>
  String(text ?? "")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

/** The form shows lists as plain lines. The API stores them as JSON. */
function withLists(data: FormData) {
  data.set("highlights", JSON.stringify(lines(data.get("highlights"))));
  data.set(
    "details",
    JSON.stringify(
      lines(data.get("details")).map((line) => {
        const [label, ...value] = line.split(":");
        return { label: label.trim(), value: value.join(":").trim() };
      }),
    ),
  );
  return data;
}

function ProductForm({ product, onSave }: { product?: ProductDetail; onSave: (data: FormData) => Promise<void> }) {
  const { data: categories, error, reload } = useCategories();
  if (!categories) return <Waiting error={error} onRetry={reload} className="h-96" />;
  return (
    <Form submitLabel={product ? "Save changes" : "Add product"} onSubmit={(data) => onSave(withLists(data))}>
      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-2">
        <Card title="Basics">
          <div className="grid gap-5 sm:grid-cols-2">
            <TextField name="name" label="Name" defaultValue={product?.name} maxLength={150} required className="sm:col-span-2" />
            <TextField name="brand" label="Brand" defaultValue={product?.brand} maxLength={100} required />
            <TextField name="sku" label="SKU" hint="Your own stock code." defaultValue={product?.sku} maxLength={40} required />
            <SelectField name="category" label="Category" defaultValue={product?.category ?? ""} required>
              <option value="">Choose a category</option>
              {categories.results.map(({ id, name }) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </SelectField>
            <TextField name="pack_size" label="Pack size" placeholder="20 tablets" defaultValue={product?.packSize} maxLength={60} required />
            <TextField name="summary" label="Short summary" defaultValue={product?.summary} maxLength={255} required className="sm:col-span-2" />
          </div>
        </Card>
        <div className="space-y-5">
          <Card title="Price">
            <div className="grid gap-5 sm:grid-cols-2">
              <TextField name="price" label="Normal price" type="number" min="0.01" step="0.01" defaultValue={product?.price} required />
              <TextField name="discount_price" label="Offer price" type="number" min="0.01" step="0.01" hint="Leave empty when not on offer." defaultValue={product?.discountPrice ?? ""} />
              {!product && <TextField name="stock_quantity" label="Units in stock" type="number" min={0} step={1} defaultValue={0} required />}
            </div>
          </Card>
          <Card title="Availability">
            <div className="space-y-3">
              <CheckField name="is_active" label="Show in the shop" defaultChecked={product?.isActive ?? true} />
              <CheckField
                name="requires_prescription"
                label="Prescription needed"
                hint="Customers can order it only after a pharmacist approves their prescription."
                defaultChecked={product?.requiresPrescription}
              />
              <CheckField name="is_featured" label="Featured on the homepage" defaultChecked={product?.isFeatured} />
              <CheckField name="is_best_seller" label="Best seller" defaultChecked={product?.isBestSeller} />
            </div>
          </Card>
          <Card title="Main picture">
            <ImageField name="product_image" label="Picture" current={product?.productImage} required />
          </Card>
        </div>
        <Card title="Product information" className="xl:col-span-2">
          <div className="grid gap-5 lg:grid-cols-2">
            <TextArea name="description" label="Description" rows={6} defaultValue={product?.description} required />
            <TextArea name="highlights" label="Highlights" rows={6} hint="One on each line." defaultValue={product?.highlights.join("\n")} />
            <TextArea name="directions" label="Directions" rows={5} defaultValue={product?.directions} required />
            <TextArea name="safety" label="Safety information" rows={5} defaultValue={product?.safety} required />
            <TextArea
              name="details"
              label="Details"
              rows={5}
              hint="One on each line, like “Form: Tablet”."
              defaultValue={product?.details.map(({ label, value }) => `${label}: ${value}`).join("\n")}
            />
          </div>
        </Card>
      </div>
    </Form>
  );
}

const back = { href: "/admin/products", label: "Products" };

export function NewProductScreen() {
  const router = useRouter();
  return (
    <>
      <PageHeading title="Add a product" back={back} />
      <ProductForm
        onSave={async (data) => {
          const { id } = await adminHttp.post<ProductDetail>("/admin/products/", data);
          toast.show("Product added");
          router.replace(`/admin/products/${id}`);
        }}
      />
    </>
  );
}

function MorePictures({ product, reload }: { product: ProductDetail; reload: () => void }) {
  const can = useCan();
  const [adding, setAdding] = useState(false);
  const remove = async (id: number) => {
    if (!window.confirm("Remove this picture?")) return;
    try {
      await adminHttp.delete(`/admin/products/${product.id}/images/${id}/`);
      toast.show("Picture removed");
      reload();
    } catch (error) {
      toast.show(errorText(error));
    }
  };
  return (
    <Card
      title="More pictures"
      action={
        can("products.add_productimage") && (
          <Button variant="secondary" small onClick={() => setAdding(true)}>
            Add a picture
          </Button>
        )
      }
    >
      {product.additionalImages.length === 0 && <p className="text-a-muted">Only the main picture is shown.</p>}
      <ul className="flex flex-wrap gap-4">
        {product.additionalImages.map(({ id, image, alt }) => (
          <li key={id} className="w-28">
            <Image src={mediaUrl(image)} alt={alt} width={112} height={112} className="size-28 rounded-lg bg-white object-contain ring-1 ring-a-line" />
            {can("products.delete_productimage") && (
              <Button variant="quiet" small className="mt-1 w-full" onClick={() => remove(id)} aria-label={`Remove picture: ${alt}`}>
                Remove
              </Button>
            )}
          </li>
        ))}
      </ul>
      {adding && (
        <Dialog title="Add a picture" onClose={() => setAdding(false)}>
          <Form
            submitLabel="Add picture"
            onSubmit={async (data) => {
              await adminHttp.post(`/admin/products/${product.id}/images/`, data);
              toast.show("Picture added");
              setAdding(false);
              reload();
            }}
          >
            <ImageField name="image" label="Picture" required />
            <TextField name="alt" label="Description" hint="Read aloud by screen readers." maxLength={255} required />
          </Form>
        </Dialog>
      )}
    </Card>
  );
}

export function ProductScreen() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const can = useCan();
  const { data: product, error, reload, setData } = useAdminData<ProductDetail>(`/admin/products/${id}/`);

  if (!product) {
    return (
      <>
        <PageHeading title="Product" back={back} />
        <Waiting error={error} onRetry={reload} className="h-96" />
      </>
    );
  }

  const remove = async () => {
    if (!window.confirm(`Delete ${product.name}? This cannot be undone.`)) return;
    try {
      await adminHttp.delete(`/admin/products/${id}/`);
      toast.show("Product deleted");
      router.replace("/admin/products");
    } catch (problem) {
      toast.show(errorText(problem));
    }
  };

  return (
    <>
      <PageHeading title={product.name} back={back} note={<Pill label={product.isActive ? ["Shown in the shop", "good"] : ["Hidden", "quiet"]} />}>
        {product.isActive && (
          <a href={`/product/${product.slug}`} target="_blank" rel="noreferrer" className="flex min-h-11 items-center px-3 font-semibold text-a-accent hover:underline">
            See in the shop<span className="sr-only"> (opens in a new tab)</span>
          </a>
        )}
        {can("products.delete_product") && (
          <Button variant="danger" onClick={remove}>
            Delete
          </Button>
        )}
      </PageHeading>
      <div className="space-y-5">
        <Card>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <p className="flex flex-wrap items-center gap-3">
              <span>
                <strong>{product.stockQuantity}</strong> in stock
              </span>
              <Pill label={stockLevel[product.stockLevel]} />
            </p>
            <StockButton product={product} onChanged={reload} />
          </div>
        </Card>
        {can("products.change_product") ? (
          <>
            <ProductForm
              product={product}
              onSave={async (data) => {
                setData(await adminHttp.patch<ProductDetail>(`/admin/products/${id}/`, data));
                toast.show("Product saved. The shop shows it within a minute.");
              }}
            />
            <MorePictures product={product} reload={reload} />
          </>
        ) : (
          <Card title="Product information">
            <p className="font-semibold">
              {product.brand}, {product.packSize}, {formatPrice(product.discountPrice ?? product.price)}
            </p>
            <p className="mt-2 whitespace-pre-line">{product.description}</p>
          </Card>
        )}
      </div>
    </>
  );
}
