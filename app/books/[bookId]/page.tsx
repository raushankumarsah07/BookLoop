import type { Metadata } from "next";
import { Suspense } from "react";
import { ArrowLeft, BookOpen, MapPin, ShieldCheck, Star } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";

import { AddToCartButton, WishlistButton } from "@/components/books/book-actions";
import { BookGallery } from "@/components/books/book-gallery";
import { getPublicBookById, getSellerPublicProfile } from "@/lib/data/books";
import type { BookCondition } from "@/types/database";

export const metadata: Metadata = {
  title: "Book details",
  description: "See the condition, savings, and seller details for this second-hand school book.",
};

const conditionCopy: Record<BookCondition, string> = {
  new_like: "Very lightly used with pages and cover in excellent shape.",
  good: "Gently used with clean pages and some signs of a previous reader.",
  fair: "Shows visible use, but every page is intact and ready to learn from.",
};

export default function BookDetailPage({
  params,
}: {
  params: Promise<{ bookId: string }>;
}) {
  return (
    <main className="min-h-screen bg-[#f6f3eb] text-[#17231c]">
      <header className="bg-[#173c30] px-5 py-5 text-white sm:px-8">
        <div className="mx-auto flex max-w-[1320px] items-center justify-between">
          <Link className="inline-flex items-center gap-2 text-lg font-semibold" href="/">
            <BookOpen aria-hidden="true" size={20} /> BookLoop
          </Link>
          <Link className="rounded-full border border-white/20 px-4 py-2 text-sm text-white/80 hover:bg-white/10" href="/browse">
            Browse books
          </Link>
        </div>
      </header>
      <Suspense fallback={<BookDetailLoading />}>
        <BookDetail params={params} />
      </Suspense>
    </main>
  );
}

async function BookDetail({ params }: { params: Promise<{ bookId: string }> }) {
  const { bookId } = await params;
  const listing = await getPublicBookById(bookId);
  if (!listing) notFound();

  const { book, photoUrls } = listing;
  const seller = await getSellerPublicProfile(book.seller_id);
  const savings = Math.round((1 - book.price_paise / book.mrp_paise) * 100);
  const price = new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  });

  return (
    <div className="mx-auto max-w-[1200px] px-5 py-8 sm:px-8 sm:py-12">
      <Link className="mb-7 inline-flex items-center gap-2 text-sm font-medium text-[#69776a] hover:text-[#173c30]" href="/browse">
        <ArrowLeft aria-hidden="true" size={16} /> Back to books
      </Link>
      <div className="grid gap-8 lg:grid-cols-[1.05fr_0.95fr] lg:gap-14">
        <BookGallery images={photoUrls} title={book.subject} />
        <div>
          <div className="flex flex-wrap gap-2">
            <span className="rounded-full bg-[#e7eddd] px-3 py-1.5 text-xs font-semibold text-[#4c6946]">
              Class {book.class_level}
            </span>
            <span className="rounded-full bg-[#e7eddd] px-3 py-1.5 text-xs font-semibold text-[#4c6946]">
              {book.board === "STATE" ? book.state_board_name : book.board}
            </span>
            <span className="rounded-full bg-[#f7ead8] px-3 py-1.5 text-xs font-semibold text-[#906837]">
              {book.condition === "new_like" ? "Like new" : book.condition === "good" ? "Good" : "Fair"}
            </span>
          </div>
          <h1 className="mt-5 text-4xl font-medium leading-[1.06] tracking-[-0.06em] text-[#173c30] sm:text-5xl">
            {book.title}
          </h1>
          <p className="mt-3 text-base text-[#788276]">
            {book.author} <span className="px-1 text-[#b3bbae]">·</span> {book.subject}
            {book.edition ? <><span className="px-1 text-[#b3bbae]">·</span>{book.edition}</> : null}
          </p>

          <div className="mt-7 rounded-[1.6rem] border border-[#173c30]/10 bg-white/80 p-5 sm:p-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-3xl font-semibold tracking-tight text-[#173c30]">{price.format(book.price_paise / 100)}</p>
                <p className="mt-1 text-sm text-[#889286]">
                  MRP <span className="line-through">{price.format(book.mrp_paise / 100)}</span>
                  <span className="ml-2 font-semibold text-[#55724e]">Save {savings}%</span>
                </p>
              </div>
              <span className="rounded-full bg-[#edf1e6] px-3 py-1.5 text-xs font-semibold text-[#58704f]">
                One copy available
              </span>
            </div>
            <div className="mt-5 grid gap-2 sm:grid-cols-[1fr_auto]">
              <AddToCartButton bookId={book.id} />
              <WishlistButton bookId={book.id} />
            </div>
            <p className="mt-4 flex items-center gap-2 text-xs leading-5 text-[#778276]">
              <ShieldCheck aria-hidden="true" className="shrink-0 text-[#5b7a52]" size={15} />
              Secure checkout and order tracking from pickup to delivery.
            </p>
          </div>

          <div className="mt-7">
            <h2 className="text-lg font-semibold text-[#23372a]">Condition notes</h2>
            <p className="mt-2 text-sm leading-6 text-[#707b70]">{conditionCopy[book.condition]}</p>
            {book.description && <p className="mt-2 text-sm leading-6 text-[#707b70]">{book.description}</p>}
          </div>

          <div className="mt-7 border-t border-[#173c30]/10 pt-6">
            <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-[#7b887b]">From a fellow reader</h2>
            <div className="mt-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="grid h-11 w-11 place-items-center rounded-full bg-[#dce4ce] font-serif text-lg italic text-[#34543b]">
                  {seller?.display_name?.slice(0, 1) || "B"}
                </span>
                <div>
                  <p className="font-semibold text-[#23372a]">{seller?.display_name || "BookLoop reader"}</p>
                  <p className="mt-0.5 text-xs text-[#8a9389]">
                    {seller?.review_count
                      ? `${seller.review_count} verified buyer reviews`
                      : "A student sharing a good book"}
                  </p>
                </div>
              </div>
              {seller?.average_rating ? (
                <span className="inline-flex items-center gap-1 text-sm font-semibold text-[#906837]">
                  <Star aria-hidden="true" fill="currentColor" size={15} /> {seller.average_rating}
                </span>
              ) : null}
            </div>
            <p className="mt-4 flex items-center gap-2 text-sm text-[#798578]">
              <MapPin aria-hidden="true" size={15} /> Pickup in {book.area}, {book.city}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

function BookDetailLoading() {
  return (
    <div aria-busy="true" className="mx-auto grid max-w-[1200px] animate-pulse gap-8 px-5 py-12 lg:grid-cols-2 sm:px-8">
      <div className="aspect-square rounded-[1.8rem] bg-[#e7e9df]" />
      <div>
        <div className="h-8 w-40 rounded bg-[#e7e9df]" />
        <div className="mt-5 h-12 w-4/5 rounded bg-[#e7e9df]" />
        <div className="mt-4 h-6 w-1/2 rounded bg-[#e7e9df]" />
        <div className="mt-8 h-40 rounded-[1.6rem] bg-white" />
      </div>
    </div>
  );
}
