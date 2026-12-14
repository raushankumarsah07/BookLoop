import type { Metadata } from "next";
import { Suspense } from "react";
import { ArrowRight, BookOpen, ShoppingBag } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";

import { CartRemoveButton } from "@/components/books/book-actions";
import { createClient } from "@/lib/supabase/server";
import type { BookRow } from "@/types/database";

export const metadata: Metadata = {
  title: "Your book bag",
  description: "Review your second-hand school books before checkout.",
};

export default function CartPage() {
  return (
    <main className="min-h-screen bg-[#f6f3eb] text-[#17231c]">
      <Header />
      <Suspense fallback={<CartLoading />}>
        <CartContent />
      </Suspense>
    </main>
  );
}

async function CartContent() {
  await connection();
  const supabase = await createClient();
  const { data: auth, error: authError } = await supabase.auth.getClaims();
  if (authError) throw new Error(`Unable to verify your BookLoop session: ${authError.message}`);
  const userId = auth?.claims?.sub;
  if (!userId) redirect("/auth/sign-in?next=/cart");

  const { data: cartItems, error: cartError } = await supabase
    .from("cart_items")
    .select("book_id")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });
  if (cartError) throw new Error(`Unable to load your cart: ${cartError.message}`);

  const ids = cartItems.map(({ book_id }) => book_id);
  let books: BookRow[] = [];
  if (ids.length > 0) {
    const { data, error } = await supabase.from("books").select("*").in("id", ids);
    if (error) throw new Error(`Unable to load books in your cart: ${error.message}`);
    books = data;
  }

  const bookById = new Map(books.map((book) => [book.id, book]));
  const unavailableIds = ids.filter((id) => !bookById.has(id));
  const total = books.reduce((sum, book) => sum + book.price_paise, 0);
  const money = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });

  return (
    <div className="mx-auto max-w-[1100px] px-5 py-10 sm:px-8 sm:py-14">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#71825c]">Your next chapter</p>
      <h1 className="mt-3 text-4xl font-medium tracking-[-0.06em] text-[#173c30]">Your book bag.</h1>
      {ids.length === 0 ? (
        <EmptyCart />
      ) : (
        <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_340px]">
          <section className="rounded-[1.7rem] border border-[#173c30]/10 bg-white/80 p-5 sm:p-7">
            <ul className="divide-y divide-[#173c30]/10">
              {ids.map((id) => {
                const book = bookById.get(id);
                return (
                  <li className="flex items-start justify-between gap-4 py-4 first:pt-0 last:pb-0" key={id}>
                    <div className="min-w-0">
                      <p className="font-semibold text-[#23372a]">{book?.title ?? "This book is no longer available"}</p>
                      {book ? (
                        <p className="mt-1 text-xs text-[#818a80]">
                          Class {book.class_level} · {book.subject} · {book.condition.replace("_", " ")}
                        </p>
                      ) : (
                        <p className="mt-1 text-xs text-rose-700">Remove it to continue to checkout.</p>
                      )}
                      <div className="mt-3"><CartRemoveButton bookId={id} /></div>
                    </div>
                    {book && <p className="shrink-0 font-semibold text-[#173c30]">{money.format(book.price_paise / 100)}</p>}
                  </li>
                );
              })}
            </ul>
          </section>

          <aside className="h-fit rounded-[1.7rem] border border-[#173c30]/10 bg-white/80 p-5 sm:p-6">
            <h2 className="text-lg font-semibold text-[#23372a]">Order summary</h2>
            <div className="mt-5 flex justify-between text-sm text-[#718071]">
              <span>Books ({books.length})</span><span>{money.format(total / 100)}</span>
            </div>
            <div className="mt-3 flex justify-between text-sm text-[#718071]">
              <span>Delivery</span><span>Calculated at checkout</span>
            </div>
            <div className="mt-5 flex justify-between border-t border-[#173c30]/10 pt-4 font-semibold text-[#173c30]">
              <span>Subtotal</span><span>{money.format(total / 100)}</span>
            </div>
            {unavailableIds.length > 0 && (
              <p className="mt-4 rounded-xl bg-rose-50 px-3 py-2 text-xs leading-5 text-rose-800" role="alert">
                Remove unavailable books before continuing.
              </p>
            )}
            {unavailableIds.length === 0 ? (
              <Link className="mt-5 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-[#173c30] px-5 text-sm font-semibold text-white hover:bg-[#285440]" href="/checkout">
                Continue to checkout <ArrowRight aria-hidden="true" size={16} />
              </Link>
            ) : (
              <button className="mt-5 min-h-12 w-full rounded-full bg-stone-300 px-5 text-sm font-semibold text-stone-600" disabled type="button">
                Continue to checkout
              </button>
            )}
          </aside>
        </div>
      )}
    </div>
  );
}

function Header() {
  return (
    <header className="bg-[#173c30] px-5 py-5 text-white sm:px-8">
      <div className="mx-auto flex max-w-[1100px] items-center justify-between">
        <Link className="inline-flex items-center gap-2 text-lg font-semibold" href="/"><BookOpen aria-hidden="true" size={20} /> BookLoop</Link>
        <Link className="rounded-full border border-white/20 px-4 py-2 text-sm text-white/80 hover:bg-white/10" href="/browse">Keep browsing</Link>
      </div>
    </header>
  );
}

function EmptyCart() {
  return (
    <div className="mt-8 rounded-[1.7rem] border border-dashed border-[#173c30]/20 bg-white/60 px-6 py-16 text-center">
      <ShoppingBag aria-hidden="true" className="mx-auto text-[#8c9b82]" size={30} />
      <h2 className="mt-4 text-xl font-semibold text-[#173c30]">Your book bag is taking a breather.</h2>
      <p className="mt-2 text-sm text-[#718071]">Find a second-hand book and add it here when you&apos;re ready.</p>
      <Link className="mt-5 inline-flex rounded-full bg-[#173c30] px-5 py-3 text-sm font-semibold text-white" href="/browse">Browse books</Link>
    </div>
  );
}

function CartLoading() {
  return <div aria-busy="true" className="mx-auto mt-12 h-96 max-w-[1100px] animate-pulse rounded-[1.7rem] bg-white" />;
}
