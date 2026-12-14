"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, MapPin, RotateCcw, Sparkles } from "lucide-react";
import { motion } from "framer-motion";

import { WishlistButton } from "@/components/books/book-actions";
import type { BookListing } from "@/lib/data/books";

const coverTones = [
  "from-[#d9e2c6] via-[#93a680] to-[#536f5b]",
  "from-[#f0d7b8] via-[#db9970] to-[#9b5946]",
  "from-[#d9e2e1] via-[#9aafab] to-[#506f70]",
  "from-[#e6d4bb] via-[#c6a37c] to-[#7c5c46]",
];

const conditionLabels = {
  new_like: "Like new",
  good: "Good",
  fair: "Fair",
} as const;

function formatPrice(paise: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(paise / 100);
}

export function BookCard({ listing }: { listing: BookListing }) {
  const { book, coverUrl } = listing;
  const coverTone = coverTones[book.class_level % coverTones.length];
  const savings = Math.round((1 - book.price_paise / book.mrp_paise) * 100);

  return (
    <motion.article
      className="group rounded-[1.55rem] border border-[#213e2f]/10 bg-white/80 p-3 shadow-[0_12px_42px_-35px_rgba(27,54,38,.45)] transition-shadow hover:shadow-[0_24px_70px_-38px_rgba(27,54,38,.42)]"
      initial={{ opacity: 0, y: 12 }}
      whileHover={{ rotateX: 1.5, rotateY: -1.5, y: -4 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ type: "spring", stiffness: 260, damping: 20 }}
      style={{ transformStyle: "preserve-3d" }}
    >
      <div className="flex items-start justify-between gap-2 px-2 pb-3 pt-1">
        <span className="rounded-full bg-[#edf1e6] px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#526c4d]">
          Class {book.class_level} · {book.board === "STATE" ? book.state_board_name : book.board}
        </span>
        <WishlistButton bookId={book.id} />
      </div>
      <Link
        aria-label={`${book.title}, Class ${book.class_level}, ${conditionLabels[book.condition]}`}
        className="block"
        href={`/books/${book.id}`}
      >
        <div className="book-cover-perspective overflow-hidden rounded-[1.15rem]">
          <div className="book-cover-flip relative aspect-[1.38/1]">
            <div className={`book-cover-face absolute inset-0 overflow-hidden rounded-[1.15rem] bg-gradient-to-br ${coverTone}`}>
              {coverUrl ? (
                <Image
                  alt=""
                  className="h-full w-full object-cover"
                  height={520}
                  src={coverUrl}
                  unoptimized
                  width={720}
                />
              ) : (
                <>
                  <span aria-hidden="true" className="absolute -right-2 -top-8 font-serif text-[130px] leading-none text-white/20">
                    {book.subject.slice(0, 1)}
                  </span>
                  <div className="absolute inset-y-4 left-4 w-px bg-white/30" />
                  <div className="relative flex h-full flex-col justify-between p-5 pl-7">
                    <div className="flex items-center justify-between text-[9px] font-semibold uppercase tracking-[0.18em] text-[#193d2d]/75">
                      <span>Another chapter</span>
                      <Sparkles aria-hidden="true" size={13} />
                    </div>
                    <div>
                      <p className="font-serif text-3xl italic leading-tight text-[#183b2d]">
                        {book.subject}
                      </p>
                      <p className="mt-1 text-xs text-[#193d2d]/75">{book.author}</p>
                    </div>
                  </div>
                </>
              )}
              <span className="absolute bottom-3 right-3 rounded-full bg-white/40 px-2.5 py-1 text-[10px] font-medium text-[#23372a] backdrop-blur">
                {conditionLabels[book.condition]}
              </span>
            </div>
            <div className="book-cover-face book-cover-back absolute inset-0 flex flex-col justify-between rounded-[1.15rem] bg-[#193f31] p-5 text-white">
              <div>
                <span className="text-[9px] font-semibold uppercase tracking-[0.18em] text-[#c6d7a8]">
                  A little more about this copy
                </span>
                <p className="mt-3 line-clamp-4 text-sm leading-6 text-white/80">
                  {book.description || "A second-hand school book, ready to help another student."}
                </p>
              </div>
              <div className="flex items-center justify-between border-t border-white/15 pt-3 text-xs text-white/65">
                <span>{conditionLabels[book.condition]} condition</span>
                <span className="inline-flex items-center gap-1 text-[#d5e0bb]">
                  View copy <ArrowUpRight aria-hidden="true" size={14} />
                </span>
              </div>
            </div>
          </div>
        </div>
      </Link>
      <div className="px-2 pb-2 pt-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <Link className="line-clamp-1 text-base font-semibold tracking-tight text-[#1c3527] hover:underline" href={`/books/${book.id}`}>
              {book.title}
            </Link>
            <p className="mt-1 text-xs text-[#808a7f]">{book.author} · {book.subject}</p>
          </div>
          <div className="shrink-0 text-right">
            <p className="font-semibold text-[#173c30]">{formatPrice(book.price_paise)}</p>
            <p className="text-[11px] text-[#969e93] line-through">{formatPrice(book.mrp_paise)}</p>
          </div>
        </div>
        <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#213e2f]/8 pt-3">
          <span className="inline-flex items-center gap-1.5 text-[11px] text-[#798578]">
            <MapPin aria-hidden="true" size={12} />
            {book.area}, {book.city}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-[#f7efe0] px-2.5 py-1 text-[10px] font-semibold text-[#9a6a37]">
            <RotateCcw aria-hidden="true" size={11} />
            Save {savings}%
          </span>
        </div>
      </div>
    </motion.article>
  );
}
