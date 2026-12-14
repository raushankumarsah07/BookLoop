"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { updateDeliveryTask } from "@/app/actions/delivery";
import type { DeliveryRow } from "@/types/database";

export function DeliveryTaskActions({ task }: { task: DeliveryRow }) {
  const router = useRouter();
  const [message, setMessage] = useState("");
  const [isPending, setIsPending] = useState(false);

  async function update(status: "in_progress" | "completed" | "failed") {
    setMessage("");
    setIsPending(true);
    try {
      const result = await updateDeliveryTask(task.id, status);
      setMessage(result.message);
      if (result.ok) router.refresh();
    } finally {
      setIsPending(false);
    }
  }

  if (task.status === "completed" || task.status === "failed") {
    return (
      <p className={`mt-4 rounded-xl px-4 py-3 text-sm font-semibold capitalize ${task.status === "completed" ? "bg-emerald-50 text-emerald-800" : "bg-rose-50 text-rose-800"}`}>
        Task {task.status.replaceAll("_", " ")}
      </p>
    );
  }

  return (
    <div className="mt-4 flex flex-wrap gap-2">
      {task.status === "assigned" ? (
        <button
          className="min-h-11 rounded-full bg-[#173c30] px-5 text-sm font-semibold text-white hover:bg-[#285440] disabled:opacity-60"
          disabled={isPending}
          onClick={() => update("in_progress")}
          type="button"
        >
          Start {task.type}
        </button>
      ) : (
        <button
          className="min-h-11 rounded-full bg-[#173c30] px-5 text-sm font-semibold text-white hover:bg-[#285440] disabled:opacity-60"
          disabled={isPending}
          onClick={() => update("completed")}
          type="button"
        >
          Complete {task.type}
        </button>
      )}
      <button
        className="min-h-11 rounded-full border border-rose-200 px-5 text-sm font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-60"
        disabled={isPending}
        onClick={() => update("failed")}
        type="button"
      >
        Mark unable to complete
      </button>
      {message && <p aria-live="polite" className="w-full text-sm text-rose-700" role="status">{message}</p>}
    </div>
  );
}
