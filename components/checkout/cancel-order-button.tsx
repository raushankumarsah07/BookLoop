"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function CancelOrderButton({ orderId }: { orderId: string }) {
  const router = useRouter();
  const [isCancelling, setIsCancelling] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  async function cancelOrder() {
    setIsCancelling(true);
    setErrorMessage("");
    try {
      const response = await fetch("/api/checkout/cancel", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId }),
      });
      const result: unknown = await response.json();
      if (!response.ok) {
        setErrorMessage(readErrorMessage(result));
        return;
      }
      router.push("/cart");
      router.refresh();
    } catch {
      setErrorMessage("We could not cancel this reservation. Please try again.");
    } finally {
      setIsCancelling(false);
    }
  }

  return (
    <div>
      <button
        className="w-full rounded-full border border-[#173c30]/20 px-4 py-3 text-sm font-semibold text-[#425448] hover:bg-[#f4f4ed] disabled:opacity-60"
        disabled={isCancelling}
        onClick={cancelOrder}
        type="button"
      >
        {isCancelling ? "Returning books…" : "Cancel reservation & return books to bag"}
      </button>
      {errorMessage && <p className="mt-2 text-sm text-rose-700" role="alert">{errorMessage}</p>}
    </div>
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
  return "The order could not be cancelled.";
}
