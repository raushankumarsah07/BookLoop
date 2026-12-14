"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight, ShieldCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { CancelOrderButton } from "@/components/checkout/cancel-order-button";
import type { AddressRow } from "@/types/database";
import { checkoutFormSchema } from "@/lib/validations/checkout";

type CheckoutBook = {
  id: string;
  title: string;
  author: string;
  price_paise: number;
};

type CheckoutFormValues = z.input<typeof checkoutFormSchema>;

const checkoutOrderResponseSchema = z.object({
  orderId: z.uuid(),
  razorpayOrderId: z.string().min(1),
  keyId: z.string().min(1),
  amountPaise: z.number().int().positive(),
  recipientName: z.string(),
  phone: z.string(),
});

const checkoutVerifyResponseSchema = z.object({
  redirectTo: z.string().startsWith("/orders/"),
});

type RazorpaySuccess = {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
};

type RazorpayPaymentFailure = {
  error?: { description?: string };
};

type RazorpayOptions = {
  key: string;
  amount: number;
  currency: "INR";
  name: string;
  description: string;
  order_id: string;
  prefill: { name: string; contact: string };
  theme: { color: string };
  handler: (response: RazorpaySuccess) => void;
  modal: { ondismiss: () => void };
};

type RazorpayCheckout = {
  open: () => void;
  on: (event: "payment.failed", handler: (response: RazorpayPaymentFailure) => void) => void;
};

declare global {
  interface Window {
    Razorpay?: new (options: RazorpayOptions) => RazorpayCheckout;
  }
}

const money = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

export function CheckoutForm({
  addresses,
  books,
}: {
  addresses: AddressRow[];
  books: CheckoutBook[];
}) {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [pendingOrderId, setPendingOrderId] = useState("");
  const savedAddress = addresses.find(
    (address) => address.id === useFormValuePlaceholder
  );
  const subtotal = books.reduce((total, book) => total + book.price_paise, 0);
  const form = useForm<CheckoutFormValues>({
    resolver: zodResolver(checkoutFormSchema),
    defaultValues: {
      savedAddressId: addresses[0]?.id ?? "",
      recipientName: "",
      phone: "",
      line1: "",
      line2: "",
      area: "",
      city: "",
      state: "",
      postalCode: "",
    },
  });
  const selectedAddressId = form.watch("savedAddressId");
  const selectedAddress = addresses.find((address) => address.id === selectedAddressId);

  async function onSubmit(values: CheckoutFormValues) {
    setErrorMessage("");
    setIsSubmitting(true);

    try {
      await loadRazorpayScript();
      const requestBody = values.savedAddressId
        ? { savedAddressId: values.savedAddressId }
        : {
            address: {
              recipientName: values.recipientName,
              phone: values.phone,
              line1: values.line1,
              line2: values.line2,
              area: values.area,
              city: values.city,
              state: values.state,
              postalCode: values.postalCode,
            },
          };
      const orderResponse = await fetch("/api/checkout/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(requestBody),
      });
      const orderPayload: unknown = await orderResponse.json();
      if (!orderResponse.ok) throw new Error(readErrorMessage(orderPayload));

      const order = checkoutOrderResponseSchema.safeParse(orderPayload);
      if (!order.success || !window.Razorpay) {
        throw new Error("Checkout could not be opened. Please try again.");
      }

      setPendingOrderId(order.data.orderId);
      const checkout = new window.Razorpay({
        key: order.data.keyId,
        amount: order.data.amountPaise,
        currency: "INR",
        name: "BookLoop",
        description: "Second-hand school books",
        order_id: order.data.razorpayOrderId,
        prefill: {
          name: order.data.recipientName,
          contact: order.data.phone,
        },
        theme: { color: "#173c30" },
        handler: async (payment) => {
          const verifyResponse = await fetch("/api/checkout/verify", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payment),
          });
          const verifyPayload: unknown = await verifyResponse.json();
          if (!verifyResponse.ok) {
            setErrorMessage(readErrorMessage(verifyPayload));
            return;
          }
          const verified = checkoutVerifyResponseSchema.safeParse(verifyPayload);
          if (!verified.success) {
            setErrorMessage("Payment was received, but we could not open your order.");
            return;
          }
          router.push(verified.data.redirectTo);
        },
        modal: {
          ondismiss: () => setErrorMessage("Checkout was closed. Cancel the reservation to return the books to your bag."),
        },
      });

      checkout.on("payment.failed", (payment) => {
        setErrorMessage(payment.error?.description ?? "Payment did not complete. You can cancel this reservation and try again.");
      });
      checkout.open();
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "Checkout could not be started.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-[1100px] px-5 py-10 sm:px-8 sm:py-14">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#71825c]">A little more learning</p>
      <h1 className="mt-3 text-4xl font-medium tracking-[-0.06em] text-[#173c30]">Delivery & payment.</h1>
      <form className="mt-8 grid gap-6 lg:grid-cols-[1fr_360px]" onSubmit={form.handleSubmit(onSubmit)}>
        <section className="rounded-[1.7rem] border border-[#173c30]/10 bg-white/80 p-5 sm:p-7">
          <h2 className="text-xl font-semibold text-[#23372a]">Where should your books go?</h2>
          {addresses.length > 0 && (
            <label className="mt-5 block text-sm font-medium text-[#314138]">
              Saved address
              <select
                className="mt-2 min-h-12 w-full rounded-xl border border-[#173c30]/15 bg-white px-3 outline-none focus:border-[#527760]"
                {...form.register("savedAddressId")}
              >
                {addresses.map((address) => (
                  <option key={address.id} value={address.id}>
                    {address.label} · {address.area}, {address.city}
                  </option>
                ))}
                <option value="">Use a new delivery address</option>
              </select>
            </label>
          )}

          {selectedAddress ? (
            <div className="mt-5 rounded-2xl bg-[#eff3e8] p-4 text-sm leading-6 text-[#3b4e3d]">
              <p className="font-semibold">{selectedAddress.recipient_name} · {selectedAddress.phone}</p>
              <p>{selectedAddress.line1}{selectedAddress.line2 ? `, ${selectedAddress.line2}` : ""}</p>
              <p>{selectedAddress.area}, {selectedAddress.city}, {selectedAddress.state} {selectedAddress.postal_code}</p>
            </div>
          ) : (
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <CheckoutField error={form.formState.errors.recipientName?.message} label="Recipient name" name="recipientName" register={form.register} />
              <CheckoutField error={form.formState.errors.phone?.message} label="Phone (e.g. +919876543210)" name="phone" register={form.register} type="tel" />
              <CheckoutField className="sm:col-span-2" error={form.formState.errors.line1?.message} label="Address line 1" name="line1" register={form.register} />
              <CheckoutField className="sm:col-span-2" error={form.formState.errors.line2?.message} label="Address line 2 (optional)" name="line2" register={form.register} />
              <CheckoutField error={form.formState.errors.area?.message} label="Area" name="area" register={form.register} />
              <CheckoutField error={form.formState.errors.city?.message} label="City" name="city" register={form.register} />
              <CheckoutField error={form.formState.errors.state?.message} label="State" name="state" register={form.register} />
              <CheckoutField error={form.formState.errors.postalCode?.message} label="6-digit PIN code" name="postalCode" register={form.register} inputMode="numeric" />
            </div>
          )}
          {form.formState.errors.savedAddressId?.message && (
            <p className="mt-2 text-sm text-rose-700" role="alert">{form.formState.errors.savedAddressId.message}</p>
          )}
          <div className="mt-7 flex items-start gap-3 rounded-xl bg-[#f4f4ed] p-4 text-sm leading-6 text-[#718071]">
            <ShieldCheck aria-hidden="true" className="mt-0.5 shrink-0 text-[#507258]" size={18} />
            <p>Your payment is secured by Razorpay. BookLoop calculates the order total from the live listings before payment.</p>
          </div>
        </section>

        <aside className="h-fit rounded-[1.7rem] border border-[#173c30]/10 bg-white/80 p-5 sm:p-6">
          <h2 className="text-lg font-semibold text-[#23372a]">Order summary</h2>
          <ul className="mt-4 max-h-64 space-y-3 overflow-y-auto">
            {books.map((book) => (
              <li className="flex justify-between gap-3 text-sm" key={book.id}>
                <span className="min-w-0 text-[#718071]">{book.title}<span className="block text-xs">{book.author}</span></span>
                <span className="shrink-0 font-medium text-[#173c30]">{money.format(book.price_paise / 100)}</span>
              </li>
            ))}
          </ul>
          <div className="mt-5 flex justify-between border-t border-[#173c30]/10 pt-4 text-sm text-[#718071]">
            <span>Books ({books.length})</span><span>{money.format(subtotal / 100)}</span>
          </div>
          <div className="mt-3 flex justify-between text-sm text-[#718071]">
            <span>Delivery</span><span>Free</span>
          </div>
          <div className="mt-4 flex justify-between border-t border-[#173c30]/10 pt-4 font-semibold text-[#173c30]">
            <span>Total</span><span>{money.format(subtotal / 100)}</span>
          </div>
          <button
            className="mt-5 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-[#173c30] px-5 text-sm font-semibold text-white hover:bg-[#285440] disabled:cursor-wait disabled:opacity-60"
            disabled={isSubmitting}
            type="submit"
          >
            {isSubmitting ? "Preparing secure checkout…" : "Pay securely"}
            {!isSubmitting && <ArrowRight aria-hidden="true" size={16} />}
          </button>
          {errorMessage && (
            <p className="mt-4 text-sm leading-6 text-rose-700" role="alert">{errorMessage}</p>
          )}
          {pendingOrderId && (
            <div className="mt-4">
              <CancelOrderButton orderId={pendingOrderId} />
            </div>
          )}
        </aside>
      </form>
    </div>
  );
}

function CheckoutField({
  className = "",
  error,
  inputMode,
  label,
  name,
  register,
  type = "text",
}: {
  className?: string;
  error?: string;
  inputMode?: "numeric";
  label: string;
  name: "recipientName" | "phone" | "line1" | "line2" | "area" | "city" | "state" | "postalCode";
  register: ReturnType<typeof useForm<CheckoutFormValues>>["register"];
  type?: string;
}) {
  return (
    <label className={`block text-sm font-medium text-[#314138] ${className}`}>
      {label}
      <input
        autoComplete={name === "postalCode" ? "postal-code" : name === "recipientName" ? "name" : name === "phone" ? "tel" : "street-address"}
        className="mt-2 min-h-12 w-full rounded-xl border border-[#173c30]/15 bg-white px-3 outline-none focus:border-[#527760]"
        inputMode={inputMode}
        type={type}
        {...register(name)}
      />
      {error && <span className="mt-1 block text-xs text-rose-700">{error}</span>}
    </label>
  );
}

function readErrorMessage(value: unknown) {
  if (
    typeof value === "object" &&
    value !== null &&
    "error" in value &&
    typeof value.error === "string"
  ) {
    return value.error;
  }
  return "The request could not be completed. Please try again.";
}

async function loadRazorpayScript() {
  if (window.Razorpay) return;
  await new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Secure checkout could not be loaded. Check your connection and try again."));
    document.body.appendChild(script);
  });
}

const useFormValuePlaceholder = "";
