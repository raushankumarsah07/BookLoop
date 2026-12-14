import type { Metadata } from "next";
import { Suspense } from "react";
import { BookOpen, Heart } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";

import { BookCard } from "@/components/books/book-card";
import { createClient } from "@/lib/supabase/server";
import type { BookRow } from "@/types/database";

export const metadata: Metadata = {
  title: "Your wishlist",
  description: "Your saved second-hand school books on BookLoop.",
};

export default function WishlistPage() {
  return (
    <main className="min-h-screen bg-[#f6f3eb] text-[#17231c]">
      <header className="bg-[#173c30] px-5 py-5 text-white sm:px-8">
        <div className="mx-auto flex max-w-[1100px] items-center justify-between">
          <Link className="inline-flex items-center gap-2 text-lg font-semibold" href="/"><BookOpen aria-hidden="true" size={20} /> BookLoop</Link>
          <Link className="rounded-full border border-white/20 px-4 py-2 text-sm text-white/80 hover:bg-white/10" href="/browse">Browse books</Link>
        </div>
      </header>
      <Suspense fallback={<div aria-busy="true" className="mx-auto mt-12 h-80 max-w-[1100px] animate-pulse rounded-3xl bg-white" />}>
        <WishlistContent />
      </Suspense>
    </main>
  );
}

async function WishlistContent() {
  await connection();
  const supabase = await createClient();
  const { data: auth, error: authError } = await supabase.auth.getClaims();
  if (authError) throw new Error(`Unable to verify your BookLoop session: ${authError.message}`);
  const userId = auth?.claims?.sub;
  if (!userId) redirect("/auth/sign-in?next=/wishlist");

  const { data: saved, error: savedError } = await supabase
    .from("wishlist")
    .select("book_id")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });
  if (savedError) throw new Error(`Unable to load your wishlist: ${savedError.message}`);

  let books: BookRow[] = [];
  if (saved.length > 0) {
    const { data, error } = await supabase
      .from("books")
      .select("*")
      .in("id", saved.map(({ book_id }) => book_id))
      .eq("status", "approved")
      .eq("is_available", true);
    if (error) throw new Error(`Unable to load saved books: ${error.message}`);
    books = data;
  }

  const { data: images, error: imagesError } = books.length
    ? await supabase
        .from("book_images")
        .select("book_id,storage_path,sort_order")
        .in("book_id", books.map(({ id }) => id))
        .order("sort_order")
    : { data: [], error: null };
  if (imagesError) throw new Error(`Unable to load saved book photos: ${imagesError.message}`);

  const imageByBook = new Map<string, string>();
  for (const image of images ?? []) {
    if (!imageByBook.has(image.book_id)) imageByBook.set(image.book_id, image.storage_path);
  }

  return (
    <div className="mx-auto max-w-[1100px] px-5 py-10 sm:px-8 sm:py-14">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#71825c]">For later</p>
      <h1 className="mt-3 text-4xl font-medium tracking-[-0.06em] text-[#173c30]">Your wishlist.</h1>
      {books.length === 0 ? (
        <div className="mt-8 rounded-[1.7rem] border border-dashed border-[#173c30]/20 bg-white/60 px-6 py-16 text-center">
          <Heart aria-hidden="true" className="mx-auto text-[#8c9b82]" size={30} />
          <h2 className="mt-4 text-xl font-semibold text-[#173c30]">A shelf for books you love.</h2>
          <p className="mt-2 text-sm text-[#718071]">Save books while browsing and come back when you&apos;re ready.</p>
          <Link className="mt-5 inline-flex rounded-full bg-[#173c30] px-5 py-3 text-sm font-semibold text-white" href="/browse">Find books</Link>
        </div>
      ) : (
        <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {books.map((book) => {
            const path = imageByBook.get(book.id);
            const coverUrl = path
              ? supabase.storage.from("book-images").getPublicUrl(path).data.publicUrl
              : null;
            return <BookCard key={book.id} listing={{ book, coverUrl, photoUrls: coverUrl ? [coverUrl] : [] }} />;
          })}
        </div>
      )}
    </div>
  );
}
