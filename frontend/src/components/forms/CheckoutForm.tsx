"use client";

import { CircleCheck, ShoppingBag } from "lucide-react";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { SignInPrompt } from "@/components/account/SignInPrompt";
import { OrderTotals } from "@/components/cart/OrderTotals";
import { Button, ButtonLink } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { siteConfig } from "@/config/site";
import { useForm } from "@/hooks/useForm";
import { useResetOnLeave } from "@/hooks/useResetOnLeave";
import { fetchAddresses, placeOrder, saveAddress } from "@/lib/api/actions";
import { ApiError } from "@/lib/api/http";
import { formatPrice } from "@/lib/format";
import { email, phone, postalCode, required } from "@/lib/validation";
import { useUser } from "@/store/account";
import { cart, useCart } from "@/store/cart";
import { useHydrated } from "@/store/create-store";
import type { Address, Order, SavedAddress, User } from "@/types/commerce";
import type { PaymentMethodId } from "@/types/site";
import { FormError, SelectField, TextField } from "./fields";

function Confirmation({ order }: { order: Order }) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus();
    window.scrollTo(0, 0);
  }, []);
  return (
    <div className="mx-auto max-w-xl py-6 text-center">
      <span className="mx-auto grid h-16 w-24 place-items-center rounded-full bg-brand-100 text-brand-700">
        <CircleCheck aria-hidden className="size-8" />
      </span>
      <h2 ref={heading} tabIndex={-1} className="mt-5 text-3xl outline-none">
        Thank you, {order.deliveryAddress.fullName.split(" ")[0]}
      </h2>
      <p className="mt-2 text-ink-600">
        Your order <strong className="text-ink-900">{order.orderNumber}</strong> has been received. It should arrive in{" "}
        {siteConfig.delivery.estimate}.
      </p>
      <div className="mt-6 rounded-panel bg-surface p-6 text-left ring-1 ring-line">
        <ul className="mb-4 space-y-2 border-b border-line pb-4">
          {order.items.map((item) => (
            <li key={item.id} className="flex justify-between gap-4">
              <span>
                {item.quantity} × {item.productName}
              </span>
              <span className="tabular-nums">{formatPrice(item.totalPrice)}</span>
            </li>
          ))}
        </ul>
        <OrderTotals subtotal={order.subtotal} deliveryFee={order.deliveryFee} total={order.totalAmount} />
      </div>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <ButtonLink href="/shop">Continue shopping</ButtonLink>
        <ButtonLink href="/account/orders" variant="secondary">
          View your orders
        </ButtonLink>
      </div>
    </div>
  );
}

export function CheckoutForm() {
  const hydrated = useHydrated();
  const user = useUser();
  const { items } = useCart();
  const [order, setOrder] = useState<Order | null>(null);
  useResetOnLeave(() => setOrder(null));

  if (order) return <Confirmation order={order} />;
  if (!hydrated) return <div role="status" aria-label="Loading checkout" className="skeleton h-96 !rounded-panel" />;
  if (items.length === 0) {
    return (
      <EmptyState icon={ShoppingBag} title="There is nothing to check out" description="Add a product to your cart first.">
        <ButtonLink href="/shop">Browse the shop</ButtonLink>
      </EmptyState>
    );
  }
  if (!user) {
    return (
      <SignInPrompt next="/checkout" title="Sign in to check out" description="Your cart comes with you, and you can follow your order from your account." />
    );
  }
  return <CheckoutWithAddresses user={user} onPlaced={setOrder} />;
}

/** Waits for the saved addresses, so the form can start filled in. Checkout works without them. */
function CheckoutWithAddresses(props: { user: User; onPlaced: (order: Order) => void }) {
  const [addresses, setAddresses] = useState<SavedAddress[] | null>(null);
  useEffect(() => {
    fetchAddresses().then(setAddresses, () => setAddresses([]));
  }, []);
  if (!addresses) return <div role="status" aria-label="Loading checkout" className="skeleton h-96 !rounded-panel" />;
  return <CheckoutFields {...props} addresses={addresses} />;
}

const toFields = ({ fullName, phone, line1, line2 = "", city, region, postalCode }: Omit<Address, "email">) => ({
  fullName,
  phone,
  line1,
  line2,
  city,
  region,
  postalCode,
});
const noAddress = { line1: "", line2: "", city: "", region: "", postalCode: "" };

interface CheckoutFieldsProps {
  user: User;
  addresses: SavedAddress[];
  onPlaced: (order: Order) => void;
}

function CheckoutFields({ user, addresses, onPlaced }: CheckoutFieldsProps) {
  const { items, subtotal, deliveryFee, total } = useCart();
  const [payment, setPayment] = useState<PaymentMethodId>(siteConfig.payments[0].id);
  const [addressId, setAddressId] = useState<number | undefined>(addresses[0]?.id);
  const [remember, setRemember] = useState(false);
  const { validation, payments } = siteConfig;
  const contact = { fullName: user.fullName, phone: user.phone };

  const { setValues, field, pending, formError, formRef, handleSubmit } = useForm({
    initial: { ...contact, email: user.email, ...(addresses[0] ? toFields(addresses[0]) : noAddress) },
    rules: {
      fullName: required("Enter your full name"),
      phone,
      email,
      line1: required("Enter your house number and street"),
      city: required("Enter your city"),
      region: required("Enter your state"),
      postalCode,
    },
    onSubmit: async (address) => {
      await cart.settled();
      let order: Order;
      try {
        order = await placeOrder({ deliveryAddress: address, paymentMethod: payment, expectedTotal: Number(total.toFixed(2)) });
      } catch (error) {
        // Show the new price or stock next to the message that explains it.
        if (error instanceof ApiError && error.status > 0) await cart.refresh();
        throw error;
      }
      // The order stands even if the address cannot be saved.
      if (addressId === undefined && remember) await saveAddress(toFields(address)).catch(() => undefined);
      onPlaced(order);
      cart.reset();
    },
  });

  const chooseAddress = (id?: number) => {
    const address = addresses.find((item) => item.id === id);
    setAddressId(id);
    setValues((current) => ({ ...current, ...(address ? toFields(address) : { ...contact, ...noAddress }) }));
  };

  return (
    <form ref={formRef} onSubmit={handleSubmit} noValidate className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_24rem] lg:gap-14">
      <div className="space-y-10">
        <fieldset>
          <legend className="font-display text-2xl font-bold">Contact</legend>
          <div className="mt-4 grid gap-5 sm:grid-cols-2">
            <TextField label="Full name" autoComplete="name" className="sm:col-span-2" {...field("fullName")} />
            <TextField label="Mobile number" type="tel" autoComplete="tel" hint={`For delivery updates, like ${validation.phone.example}`} {...field("phone")} />
            <TextField label="Email address" type="email" autoComplete="email" {...field("email")} />
          </div>
        </fieldset>
        <fieldset>
          <legend className="font-display text-2xl font-bold">Delivery address</legend>
          <div className="mt-4 grid gap-5 sm:grid-cols-2">
            {addresses.length > 0 && (
              <SelectField
                label="Deliver to"
                className="sm:col-span-2"
                value={addressId ?? ""}
                onChange={(event) => chooseAddress(event.target.value ? Number(event.target.value) : undefined)}
              >
                {addresses.map((address) => (
                  <option key={address.id} value={address.id}>
                    {[address.label, address.line1, address.city].filter(Boolean).join(", ")}
                  </option>
                ))}
                <option value="">A new address</option>
              </SelectField>
            )}
            <TextField label="House number and street" autoComplete="address-line1" className="sm:col-span-2" {...field("line1")} />
            <TextField label="Area or landmark" autoComplete="address-line2" optional className="sm:col-span-2" {...field("line2")} />
            <TextField label="City" autoComplete="address-level2" {...field("city")} />
            <TextField label="State" autoComplete="address-level1" {...field("region")} />
            <TextField label={validation.postalCode.label} inputMode="numeric" autoComplete="postal-code" {...field("postalCode")} />
          </div>
          {addressId === undefined && (
            <label className="mt-4 flex min-h-11 w-fit items-center gap-3">
              <input
                type="checkbox"
                checked={remember}
                onChange={(event) => setRemember(event.target.checked)}
                className="size-5 accent-brand-600"
              />
              Save this address for next time
            </label>
          )}
        </fieldset>
        <fieldset>
          <legend className="font-display text-2xl font-bold">Payment</legend>
          <div className="mt-4 space-y-3">
            {payments.map(({ id, label, description }) => (
              <label
                key={id}
                className="flex items-start gap-3 rounded-card p-4 ring-1 ring-line-strong has-checked:bg-brand-50 has-checked:ring-2 has-checked:ring-brand-600"
              >
                <input
                  type="radio"
                  name="payment"
                  value={id}
                  checked={payment === id}
                  onChange={() => setPayment(id)}
                  className="mt-0.5 size-5 accent-brand-600"
                />
                <span>
                  <span className="block font-semibold">{label}</span>
                  <span className="text-sm text-ink-600">{description}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>
      </div>

      <section aria-labelledby="checkout-summary" className="self-start rounded-panel bg-surface p-5 ring-1 ring-line md:p-7 lg:sticky lg:top-28">
        <h2 id="checkout-summary" className="text-2xl">
          Your order
        </h2>
        <ul className="my-5 space-y-4 border-b border-line pb-5">
          {items.map((item) => (
            <li key={item.id} className="flex items-center gap-3">
              <Image src={item.image} alt="" width={56} height={56} className="size-14 rounded-field object-cover" />
              <span className="flex-1 text-sm leading-snug">
                <span className="block font-semibold">{item.name}</span>
                <span className="text-ink-600">Quantity: {item.quantity}</span>
              </span>
              <span className="font-semibold tabular-nums">{formatPrice(item.price * item.quantity)}</span>
            </li>
          ))}
        </ul>
        <OrderTotals subtotal={subtotal} deliveryFee={deliveryFee} total={total} />
        <div className="mt-5 space-y-3">
          <FormError>{formError}</FormError>
          <Button type="submit" size="lg" pending={pending} className="w-full">
            {pending ? "Placing order" : `Place order for ${formatPrice(total)}`}
          </Button>
        </div>
      </section>
    </form>
  );
}
