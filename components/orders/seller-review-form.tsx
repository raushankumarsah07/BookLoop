"use client";

import { Star } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { submitSellerReview } from "@/app/actions/reviews";

export function SellerReviewForm({
  orderItemId,
  initialRating,
}: {
  orderItemId: string;
  initialRating?: number;
}) {
  const router = useRouter();
  const [rating, setRating] = useState(initialRating ?? 5);
  const [comment, setComment] = useState("");
  const [message, setMessage] = useState("");
  const [isPending, setIsPending] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsPending(true);
    setMessage("");
    try {
      const result = await submitSellerReview(orderItemId, rating, comment);
      setMessage(result.message);
      if (result.ok) router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Your review could not be saved.");
    } finally {
      setIsPending(false);
    }
  }

  if (initialRating !== undefined) {
    return (
      <p className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-[#536958]">
        <Star aria-hidden="true" fill="currentColor" size={15} /> Your rating: {initialRating}/5
      </p>
    );
  }

  return (
    <form className="mt-4 border-t border-[#173c30]/10 pt-4" onSubmit={submit}>
      <p className="text-sm font-semibold text-[#314138]">How was this book hand-off?</p>
      <div aria-label="Seller rating" className="mt-2 flex gap-1">
        {[1, 2, 3, 4, 5].map((value) => (
          <button
            aria-label={`${value} star${value === 1 ? "" : "s"}`}
            aria-pressed={rating === value}
            className="rounded-md p-1 text-amber-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#315844]"
            key={value}
            onClick={() => setRating(value)}
            type="button"
          >
            <Star aria-hidden="true" fill={value <= rating ? "currentColor" : "none"} size={20} />
          </button>
        ))}
      </div>
      <label className="mt-3 block text-xs font-medium text-[#536958]">
        Note for the next student (optional)
        <textarea
          className="mt-2 min-h-20 w-full rounded-xl border border-[#173c30]/15 bg-white p-3 text-sm outline-none focus:border-[#527760]"
          maxLength={800}
          onChange={(event) => setComment(event.target.value)}
          value={comment}
        />
      </label>
      <button className="mt-3 min-h-10 rounded-full bg-[#173c30] px-4 text-sm font-semibold text-white disabled:opacity-50" disabled={isPending} type="submit">
        {isPending ? "Saving…" : "Share review"}
      </button>
      {message && <p aria-live="polite" className="mt-2 text-sm text-[#536958]" role="status">{message}</p>}
    </form>
  );
}
