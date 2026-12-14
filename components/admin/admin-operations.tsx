"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import {
  assignOrderDelivery,
  inviteDeliveryPartner,
  markPayoutPaid,
  reviewBookListing,
  setDeliveryPartnerActive,
  updatePlatformCommission,
  type AdminActionResult,
} from "@/app/actions/admin";

export type AdminListing = {
  id: string;
  title: string;
  author: string;
  subject: string;
  class_level: number;
  board: string;
  price_paise: number;
  created_at: string;
};

export type AdminOrder = {
  id: string;
  status: string;
  total_paise: number;
  placed_at: string;
};

export type AdminPartner = {
  id: string;
  display_name: string;
  email: string;
  is_active: boolean;
};

export type AdminPayout = {
  id: string;
  seller_id: string;
  gross_paise: number;
  commission_paise: number;
  net_paise: number;
  status: "pending" | "paid" | "on_hold";
  created_at: string;
};

export function ListingReviewControls({ bookId }: { bookId: string }) {
  const router = useRouter();
  const [reason, setReason] = useState("");
  const [result, setResult] = useState<AdminActionResult | null>(null);
  const [isPending, setIsPending] = useState(false);

  async function review(decision: "approved" | "rejected") {
    setIsPending(true);
    setResult(null);
    try {
      const actionResult = await reviewBookListing(bookId, decision, reason);
      setResult(actionResult);
      if (actionResult.ok) router.refresh();
    } finally {
      setIsPending(false);
    }
  }

  return (
    <div className="mt-4 border-t border-[#173c30]/10 pt-4">
      <label className="block text-xs font-medium text-[#536958]">
        Review note (required when rejecting)
        <textarea
          className="mt-2 min-h-20 w-full rounded-xl border border-[#173c30]/15 bg-white p-3 text-sm outline-none focus:border-[#527760]"
          maxLength={500}
          onChange={(event) => setReason(event.target.value)}
          value={reason}
        />
      </label>
      <div className="mt-3 flex flex-wrap gap-2">
        <button
          className="min-h-10 rounded-full bg-[#173c30] px-4 text-sm font-semibold text-white disabled:opacity-50"
          disabled={isPending}
          onClick={() => review("approved")}
          type="button"
        >
          Approve listing
        </button>
        <button
          className="min-h-10 rounded-full border border-rose-200 px-4 text-sm font-semibold text-rose-700 disabled:opacity-50"
          disabled={isPending}
          onClick={() => review("rejected")}
          type="button"
        >
          Reject
        </button>
      </div>
      <ActionFeedback result={result} />
    </div>
  );
}

export function InviteDeliveryForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [result, setResult] = useState<AdminActionResult | null>(null);
  const [isPending, setIsPending] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsPending(true);
    setResult(null);
    try {
      const actionResult = await inviteDeliveryPartner(email, displayName);
      setResult(actionResult);
      if (actionResult.ok) {
        setEmail("");
        setDisplayName("");
        router.refresh();
      }
    } finally {
      setIsPending(false);
    }
  }

  return (
    <form className="mt-4 grid gap-3 sm:grid-cols-2" onSubmit={submit}>
      <label className="text-sm font-medium text-[#536958]">
        Partner name
        <input
          autoComplete="name"
          className="mt-2 min-h-11 w-full rounded-xl border border-[#173c30]/15 bg-white px-3 outline-none focus:border-[#527760]"
          maxLength={100}
          minLength={2}
          onChange={(event) => setDisplayName(event.target.value)}
          required
          value={displayName}
        />
      </label>
      <label className="text-sm font-medium text-[#536958]">
        Email address
        <input
          autoComplete="email"
          className="mt-2 min-h-11 w-full rounded-xl border border-[#173c30]/15 bg-white px-3 outline-none focus:border-[#527760]"
          onChange={(event) => setEmail(event.target.value)}
          required
          type="email"
          value={email}
        />
      </label>
      <button
        className="min-h-11 rounded-full bg-[#173c30] px-5 text-sm font-semibold text-white disabled:opacity-50 sm:col-span-2 sm:justify-self-start"
        disabled={isPending}
        type="submit"
      >
        {isPending ? "Adding partner…" : "Invite / activate partner"}
      </button>
      <div className="sm:col-span-2"><ActionFeedback result={result} /></div>
    </form>
  );
}

export function DeliveryPartnerToggle({ partner }: { partner: AdminPartner }) {
  const router = useRouter();
  const [result, setResult] = useState<AdminActionResult | null>(null);
  const [isPending, setIsPending] = useState(false);

  async function toggle() {
    setIsPending(true);
    setResult(null);
    try {
      const actionResult = await setDeliveryPartnerActive(partner.id, !partner.is_active);
      setResult(actionResult);
      if (actionResult.ok) router.refresh();
    } finally {
      setIsPending(false);
    }
  }

  return (
    <div className="text-right">
      <button
        className={`rounded-full px-3 py-2 text-xs font-semibold disabled:opacity-50 ${partner.is_active ? "border border-rose-200 text-rose-700" : "bg-[#173c30] text-white"}`}
        disabled={isPending}
        onClick={toggle}
        type="button"
      >
        {partner.is_active ? "Deactivate" : "Activate"}
      </button>
      {result && <p aria-live="polite" className={`mt-1 max-w-48 text-xs ${result.ok ? "text-emerald-800" : "text-rose-700"}`}>{result.message}</p>}
    </div>
  );
}

export function DeliveryAssignmentForm({
  orders,
  partners,
}: {
  orders: AdminOrder[];
  partners: AdminPartner[];
}) {
  const router = useRouter();
  const [orderId, setOrderId] = useState(orders[0]?.id ?? "");
  const [partnerId, setPartnerId] = useState(partners[0]?.id ?? "");
  const [result, setResult] = useState<AdminActionResult | null>(null);
  const [isPending, setIsPending] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsPending(true);
    setResult(null);
    try {
      const actionResult = await assignOrderDelivery(orderId, partnerId);
      setResult(actionResult);
      if (actionResult.ok) router.refresh();
    } finally {
      setIsPending(false);
    }
  }

  if (orders.length === 0 || partners.length === 0) {
    return (
      <p className="mt-3 rounded-xl bg-[#f5f6ef] p-4 text-sm leading-6 text-[#718071]">
        {orders.length === 0 ? "Paid, confirmed orders awaiting delivery assignment will appear here." : "Invite or activate a delivery partner before assigning an order."}
      </p>
    );
  }

  return (
    <form className="mt-4 grid gap-3 sm:grid-cols-2" onSubmit={submit}>
      <label className="text-sm font-medium text-[#536958]">
        Confirmed order
        <select className="mt-2 min-h-11 w-full rounded-xl border border-[#173c30]/15 bg-white px-3" onChange={(event) => setOrderId(event.target.value)} value={orderId}>
          {orders.map((order) => (
            <option key={order.id} value={order.id}>#{order.id.slice(0, 8)} · ₹{(order.total_paise / 100).toLocaleString("en-IN")}</option>
          ))}
        </select>
      </label>
      <label className="text-sm font-medium text-[#536958]">
        Delivery partner
        <select className="mt-2 min-h-11 w-full rounded-xl border border-[#173c30]/15 bg-white px-3" onChange={(event) => setPartnerId(event.target.value)} value={partnerId}>
          {partners.filter((partner) => partner.is_active).map((partner) => (
            <option key={partner.id} value={partner.id}>{partner.display_name} · {partner.email}</option>
          ))}
        </select>
      </label>
      <button className="min-h-11 rounded-full bg-[#173c30] px-5 text-sm font-semibold text-white disabled:opacity-50 sm:col-span-2 sm:justify-self-start" disabled={isPending} type="submit">
        {isPending ? "Assigning…" : "Assign pickup & delivery"}
      </button>
      <div className="sm:col-span-2"><ActionFeedback result={result} /></div>
    </form>
  );
}

export function PayoutPaymentControl({ payout }: { payout: AdminPayout }) {
  const router = useRouter();
  const [reference, setReference] = useState("");
  const [result, setResult] = useState<AdminActionResult | null>(null);
  const [isPending, setIsPending] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsPending(true);
    setResult(null);
    try {
      const actionResult = await markPayoutPaid(payout.id, reference);
      setResult(actionResult);
      if (actionResult.ok) router.refresh();
    } finally {
      setIsPending(false);
    }
  }

  return (
    <form className="mt-3 flex flex-wrap gap-2" onSubmit={submit}>
      <input
        aria-label="Payout reference (optional)"
        className="min-h-10 min-w-0 flex-1 rounded-xl border border-[#173c30]/15 bg-white px-3 text-xs"
        maxLength={120}
        onChange={(event) => setReference(event.target.value)}
        placeholder="Transfer reference (optional)"
        value={reference}
      />
      <button className="min-h-10 rounded-full bg-[#173c30] px-4 text-xs font-semibold text-white disabled:opacity-50" disabled={isPending} type="submit">
        {isPending ? "Saving…" : "Mark paid"}
      </button>
      <div className="w-full"><ActionFeedback result={result} /></div>
    </form>
  );
}

export function CommissionControl({ commissionBps }: { commissionBps: number }) {
  const router = useRouter();
  const [percentage, setPercentage] = useState((commissionBps / 100).toString());
  const [result, setResult] = useState<AdminActionResult | null>(null);
  const [isPending, setIsPending] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = Number(percentage);
    if (!Number.isFinite(parsed)) {
      setResult({ ok: false, message: "Enter a commission percentage between 0 and 100." });
      return;
    }
    setIsPending(true);
    setResult(null);
    try {
      const actionResult = await updatePlatformCommission(Math.round(parsed * 100));
      setResult(actionResult);
      if (actionResult.ok) router.refresh();
    } finally {
      setIsPending(false);
    }
  }

  return (
    <form className="mt-4 flex flex-wrap items-end gap-3" onSubmit={submit}>
      <label className="block text-sm font-medium text-[#536958]">
        Commission percentage
        <input
          className="mt-2 min-h-11 w-36 rounded-xl border border-[#173c30]/15 bg-white px-3"
          max="100"
          min="0"
          onChange={(event) => setPercentage(event.target.value)}
          required
          step="0.01"
          type="number"
          value={percentage}
        />
      </label>
      <button className="min-h-11 rounded-full bg-[#173c30] px-5 text-sm font-semibold text-white disabled:opacity-50" disabled={isPending} type="submit">
        {isPending ? "Saving…" : "Save commission"}
      </button>
      <div className="w-full"><ActionFeedback result={result} /></div>
    </form>
  );
}

function ActionFeedback({ result }: { result: AdminActionResult | null }) {
  if (!result) return null;
  return (
    <p aria-live="polite" className={`mt-2 text-sm ${result.ok ? "text-emerald-800" : "text-rose-700"}`} role={result.ok ? "status" : "alert"}>
      {result.message}
    </p>
  );
}
