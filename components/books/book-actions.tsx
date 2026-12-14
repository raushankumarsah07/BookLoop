"use client";

import { Heart, ShoppingBag } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { addBookToCart, removeBookFromCart, toggleWishlist } from "@/app/actions/books";

export function WishlistButton({
  bookId,
  initialSaved = false,
}: {
  bookId: string;
  initialSaved?: boolean;
}) {
  const [saved, setSaved] = useState(initialSaved);
  const [message, setMessage] = useState("");
  const [isPending, startTransition] = useTransition();

  function onSave() {
    setMessage("");
    startTransition(async () => {
      const result = await toggleWishlist(bookId);
      setMessage(result.message);
      if (result.ok && result.saved !== undefined) setSaved(result.saved);
    });
  }

  return (
    <div>
      <button
        aria-label={saved ? "Remove from wishlist" : "Add to wishlist"}
        aria-pressed={saved}
        className={`grid h-10 w-10 place-items-center rounded-full border transition ${
          saved
            ? "border-rose-200 bg-rose-50 text-rose-600"
            : "border-stone-200 bg-white/80 text-stone-600 hover:border-rose-200 hover:text-rose-600"
        }`}
        disabled={isPending}
        onClick={onSave}
        type="button"
      >
        <Heart aria-hidden="true" fill={saved ? "currentColor" : "none"} size={17} />
      </button>
      <span aria-live="polite" className="sr-only">{message}</span>
    </div>
  );
}

export function AddToCartButton({
  bookId,
  compact = false,
}: {
  bookId: string;
  compact?: boolean;
}) {
  const [message, setMessage] = useState("");
  const [needsSignIn, setNeedsSignIn] = useState(false);
  const [isPending, startTransition] = useTransition();

  function onAdd() {
    setMessage("");
    setNeedsSignIn(false);
    startTransition(async () => {
      const result = await addBookToCart(bookId);
      setMessage(result.message);
      setNeedsSignIn(result.message.startsWith("Sign in"));
    });
  }

  return (
    <div>
      <button
        className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-[#173c30] px-4 text-sm font-semibold text-white transition hover:bg-[#285440] disabled:opacity-60 ${
          compact ? "w-11 px-0" : "w-full px-5"
        }`}
        disabled={isPending}
        onClick={onAdd}
        type="button"
      >
        <ShoppingBag aria-hidden="true" size={16} />
        {!compact && (isPending ? "Adding…" : "Add to cart")}
      </button>
      {message && (
        <p aria-live="polite" className="mt-2 text-xs text-stone-600">
          {needsSignIn ? (
            <Link className="font-semibold text-emerald-900 underline" href="/auth/sign-in">
              Sign in to add this book
            </Link>
          ) : (
            message
          )}
        </p>
      )}
    </div>
  );
}

export function CartRemoveButton({ bookId }: { bookId: string }) {
  const router = useRouter();
  const [message, setMessage] = useState("");
  const [isPending, startTransition] = useTransition();

  function onRemove() {
    setMessage("");
    startTransition(async () => {
      const result = await removeBookFromCart(bookId);
      setMessage(result.message);
      if (result.ok) router.refresh();
    });
  }

  return (
    <div>
      <button
        className="text-sm font-medium text-[#7b8178] underline-offset-4 hover:text-rose-700 hover:underline disabled:opacity-60"
        disabled={isPending}
        onClick={onRemove}
        type="button"
      >
        {isPending ? "Removing…" : "Remove"}
      </button>
      <span aria-live="polite" className="sr-only">{message}</span>
    </div>
  );
}
