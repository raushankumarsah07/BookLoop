import type { Metadata } from "next";
import { ArrowLeft, BookOpen } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

import { CheckoutForm } from "@/components/checkout/checkout-form";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Checkout",
  description: "Choose a delivery address and pay securely for your second-hand school books.",
};

export default function CheckoutPage() {
  return (
    <main className="min-h-screen bg-[#f6f3eb] text-[#17231c]">
      <header className="bg-[#173c30] px-5 py-5 text-white sm:px-8">
        <div className="mx-auto flex max-w-[1100px] items-center justify-between">
          <Link className="inline-flex items-center gap-2 text-lg font-semibold" href="/">
            <BookOpen aria-hidden="true" size={20} /> BookLoop
          </Link>
          <Link className="inline-flex items-center gap-2 text-sm text-white/80 hover:text-white" href="/cart">
            <ArrowLeft aria-hidden="true" size={16} /> Back to bag
          </Link>
        </div>
      </header>
      <Suspense fallback={<CheckoutLoading />}>
        <CheckoutContent />
      </Suspense>
    </main>
  );
}

async function CheckoutContent() {
  await connection();
  const supabase = await createClient();
  const { data: auth, error: authError } = await supabase.auth.getClaims();
  if (authError) throw new Error(`Unable to verify your BookLoop session: ${authError.message}`);
  const userId = auth?.claims?.sub;
  if (!userId) redirect("/auth/sign-in?next=/checkout");

  const [{ data: cartItems, error: cartError }, { data: addresses, error: addressError }] =
    await Promise.all([
      supabase
        .from("cart_items")
        .select("book_id")
        .eq("user_id", userId)
        .order("created_at", { ascending: false }),
      supabase
        .from("addresses")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false }),
    ]);

  if (cartError) throw new Error(`Unable to load your cart: ${cartError.message}`);
  if (addressError) throw new Error(`Unable to load your saved addresses: ${addressError.message}`);
  if (cartItems.length === 0) redirect("/cart");

  const { data: books, error: booksError } = await supabase
    .from("books")
    .select("id,title,author,price_paise")
    .in("id", cartItems.map(({ book_id }) => book_id));
  if (booksError) throw new Error(`Unable to load your cart books: ${booksError.message}`);
  if (books.length !== cartItems.length) redirect("/cart");

  return <CheckoutForm addresses={addresses} books={books} />;
}

function CheckoutLoading() {
  return (
    <div aria-busy="true" className="mx-auto mt-12 h-[32rem] max-w-[1100px] animate-pulse rounded-[1.7rem] bg-white" />
  );
}
