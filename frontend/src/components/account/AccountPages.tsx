"use client";

import { ChevronRight, FileUp } from "lucide-react";
import Link from "next/link";
import { FormError } from "@/components/forms/fields";
import { ButtonLink } from "@/components/ui/Button";
import { useOrders, usePrescriptions, useUser } from "@/store/account";
import { useWishlist } from "@/store/wishlist";
import { AddressBook } from "./AddressBook";
import { OrderList } from "./OrderList";
import { PrescriptionList } from "./PrescriptionList";
import { ProfileForm } from "./ProfileForm";
import { card } from "./styles";
import { useAccountData } from "./useAccountData";

const title = "text-2xl md:text-3xl";
const heading = "text-xl md:text-2xl";
const RECENT = 3;

function Tile({ href, label, value }: { href: string; label: string; value?: number }) {
  return (
    <li>
      <Link
        href={href}
        className="flex h-full flex-col rounded-card bg-white p-3 ring-1 ring-line transition-shadow max-[22rem]:p-2.5 hover:shadow-card hover:ring-brand-300 sm:p-5"
      >
        <span className="font-display text-2xl font-bold text-brand-700 tabular-nums sm:text-3xl">{value ?? "–"}</span>
        <span className="mt-0.5 text-sm leading-snug text-ink-600">{label}</span>
      </Link>
    </li>
  );
}

function SectionHeading({ id, href, linkLabel, children }: { id: string; href?: string; linkLabel: string; children: string }) {
  return (
    <div className="flex min-h-11 items-center justify-between gap-4">
      <h2 id={id} className={heading}>
        {children}
      </h2>
      {href && (
        <Link
          href={href}
          className="-mr-2 flex min-h-11 shrink-0 items-center gap-1 rounded-full px-2 text-sm font-semibold text-brand-700 hover:underline"
        >
          {linkLabel}
          <ChevronRight aria-hidden className="size-4" />
        </Link>
      )}
    </div>
  );
}

function UploadLink() {
  return (
    <Link
      href="/prescription"
      className="flex items-center gap-4 rounded-card bg-brand-50 p-4 transition-colors hover:bg-brand-100 sm:p-5"
    >
      <span className="grid size-12 shrink-0 place-items-center rounded-full bg-white text-brand-700">
        <FileUp aria-hidden className="size-5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold">Upload a prescription</span>
        <span className="block text-sm text-ink-600">A photo or PDF. We check it and tell you the result.</span>
      </span>
      <ChevronRight aria-hidden className="size-5 shrink-0 text-brand-700" />
    </Link>
  );
}

export function AccountOverview() {
  const loadError = useAccountData();
  const orders = useOrders();
  const prescriptions = usePrescriptions();
  const saved = useWishlist().length;
  const activeOrders = orders?.filter(({ orderStatus }) => orderStatus !== "delivered" && orderStatus !== "cancelled").length;
  const readyToOrder = prescriptions?.filter(({ remainingQuantity }) => remainingQuantity > 0).length;
  return (
    <div className="space-y-8 md:space-y-10">
      <div>
        {/* On phones the card above already says whose account this is. */}
        <h1 className={`${title} sr-only lg:not-sr-only lg:mb-5`}>Your account</h1>
        <ul className="grid grid-cols-3 gap-2.5 sm:gap-4">
          <Tile href="/account/orders" label="Active orders" value={activeOrders} />
          <Tile href="/account/prescriptions" label="Medicines approved" value={readyToOrder} />
          <Tile href="/wishlist" label="In your wishlist" value={saved} />
        </ul>
      </div>
      <FormError>{loadError}</FormError>
      <section aria-labelledby="orders-heading">
        <SectionHeading
          id="orders-heading"
          href={orders && orders.length > RECENT ? "/account/orders" : undefined}
          linkLabel={`See all ${orders?.length} orders`}
        >
          Recent orders
        </SectionHeading>
        <OrderList orders={orders?.slice(0, RECENT)} failed={Boolean(loadError)} />
      </section>
      <section aria-labelledby="prescriptions-heading">
        <SectionHeading
          id="prescriptions-heading"
          href={prescriptions && prescriptions.length > RECENT ? "/account/prescriptions" : undefined}
          linkLabel={`See all ${prescriptions?.length}`}
        >
          Prescription requests
        </SectionHeading>
        <PrescriptionList requests={prescriptions?.slice(0, RECENT)} failed={Boolean(loadError)} />
        <div className="mt-4">
          <UploadLink />
        </div>
      </section>
    </div>
  );
}

export function AccountOrders() {
  const loadError = useAccountData();
  const orders = useOrders();
  return (
    <>
      <h1 className={title}>Orders</h1>
      <h2 className="sr-only">Orders you have placed</h2>
      <FormError>{loadError}</FormError>
      <OrderList orders={orders} failed={Boolean(loadError)} />
      {orders?.length === 0 && (
        <ButtonLink href="/shop" className="mt-5 w-full sm:w-auto">
          Start shopping
        </ButtonLink>
      )}
    </>
  );
}

export function AccountPrescriptions() {
  const loadError = useAccountData();
  const prescriptions = usePrescriptions();
  return (
    <>
      <h1 className={title}>Prescription requests</h1>
      <div className="mt-4">
        <UploadLink />
      </div>
      <FormError>{loadError}</FormError>
      <PrescriptionList requests={prescriptions} failed={Boolean(loadError)} />
    </>
  );
}

export function AccountProfile() {
  const user = useUser();
  if (!user) return null;
  return (
    <div className="space-y-8 md:space-y-10">
      <h1 className={`${title} mb-4 md:mb-6`}>Profile</h1>
      <section aria-labelledby="details-heading" className={card}>
        <h2 id="details-heading" className={heading}>
          Your details
        </h2>
        <ProfileForm key={`${user.fullName}|${user.phone}`} user={user} />
      </section>
      <section aria-labelledby="addresses-heading">
        <h2 id="addresses-heading" className={heading}>
          Delivery addresses
        </h2>
        <AddressBook user={user} />
      </section>
    </div>
  );
}
