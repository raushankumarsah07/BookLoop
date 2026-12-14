import type { Metadata } from "next";
import { Suspense } from "react";
import { ArrowUpRight, BookOpen, Clock3, PackageCheck, Sparkles } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";

import { ListingWizard, EnableSellerButton, RemoveListingButton } from "@/components/seller/seller-actions";
import { createClient } from "@/lib/supabase/server";
import type { ListingStatus } from "@/types/database";

export const metadata: Metadata = {
  title: "Sell a school book",
  description: "Pass your second-hand school books on to another student through BookLoop.",
};

const listingStatus: Record<ListingStatus, { label: string; className: string }> = {
  pending: { label: "Pending approval", className: "bg-amber-50 text-amber-800" },
  approved: { label: "Live on BookLoop", className: "bg-emerald-50 text-emerald-800" },
  rejected: { label: "Needs an update", className: "bg-rose-50 text-rose-800" },
};

export default function SellPage() {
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
      <Suspense fallback={<SellLoading />}>
        <SellerContent />
      </Suspense>
    </main>
  );
}

async function SellerContent() {
  await connection();
  const supabase = await createClient();
  const { data: auth, error: authError } = await supabase.auth.getClaims();
  if (authError) {
    throw new Error(`Unable to verify your BookLoop session: ${authError.message}`);
  }
  const userId = auth?.claims?.sub;
  if (!userId) redirect("/auth/sign-in?next=/sell");

  const { data: roles, error: roleError } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", userId);
  if (roleError) {
    throw new Error(`Unable to load your BookLoop roles: ${roleError.message}`);
  }

  if (!roles.some(({ role }) => role === "seller")) {
    return (
      <div className="mx-auto max-w-3xl px-5 py-14 sm:px-8">
        <section className="rounded-[2rem] border border-white bg-white/80 p-8 shadow-xl shadow-emerald-950/5 sm:p-12">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#71825c]">Become a BookLoop seller</p>
          <h1 className="mt-4 text-4xl font-medium tracking-[-0.06em] text-[#173c30]">
            Your shelf could help someone else.
          </h1>
          <p className="mt-4 max-w-xl text-sm leading-6 text-[#707b70]">
            Add seller access to your account, then list a school book in a few simple steps. You can still shop as a buyer, too.
          </p>
          <div className="mt-7"><EnableSellerButton /></div>
        </section>
      </div>
    );
  }

  const [
    { data: subjects, error: subjectError },
    { data: books, error: booksError },
    { data: payouts, error: payoutsError },
  ] =
    await Promise.all([
      supabase.from("categories").select("name").eq("type", "subject").order("name"),
      supabase
        .from("books")
        .select("id,title,class_level,board,status,is_available,price_paise,created_at")
        .eq("seller_id", userId)
        .order("created_at", { ascending: false })
        .limit(50),
      supabase
        .from("payouts")
        .select("id,net_paise,status,created_at,paid_at")
        .eq("seller_id", userId)
        .order("created_at", { ascending: false })
        .limit(50),
    ]);

  if (subjectError) {
    throw new Error(`Unable to load book subjects: ${subjectError.message}`);
  }
  if (booksError) {
    throw new Error(`Unable to load your listings: ${booksError.message}`);
  }
  if (payoutsError) {
    throw new Error(`Unable to load your seller earnings: ${payoutsError.message}`);
  }

  const totalListings = books.length;
  const waiting = books.filter((book) => book.status === "pending").length;
  const live = books.filter((book) => book.status === "approved" && book.is_available).length;
  const pendingEarnings = payouts
    .filter(({ status }) => status === "pending")
    .reduce((total, payout) => total + payout.net_paise, 0);
  const paidEarnings = payouts
    .filter(({ status }) => status === "paid")
    .reduce((total, payout) => total + payout.net_paise, 0);

  return (
    <div className="mx-auto max-w-[1320px] px-5 py-10 sm:px-8 sm:py-14">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#71825c]">Seller studio</p>
          <h1 className="mt-3 text-4xl font-medium tracking-[-0.06em] text-[#173c30] sm:text-5xl">
            Pass a good book on.
          </h1>
          <p className="mt-3 max-w-xl text-sm leading-6 text-[#707b70]">
            List a second-hand school book. Once approved, we help it find the next student.
          </p>
        </div>
        <Link className="inline-flex items-center gap-2 text-sm font-semibold text-[#173c30] hover:underline" href="/dashboard">
          Your account <ArrowUpRight aria-hidden="true" size={15} />
        </Link>
      </div>

      <div className="mt-8 grid gap-3 sm:grid-cols-3">
        <SellerStat icon={BookOpen} label="Books listed" value={totalListings} />
        <SellerStat icon={Clock3} label="Awaiting approval" value={waiting} />
        <SellerStat icon={PackageCheck} label="Live listings" value={live} />
      </div>

      <section className="mt-5 grid gap-4 rounded-[1.7rem] border border-[#173c30]/10 bg-white/80 p-5 sm:grid-cols-[1fr_auto_auto] sm:items-center sm:p-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#71825c]">Seller earnings</p>
          <h2 className="mt-2 text-2xl font-semibold tracking-tight text-[#173c30]">₹{(pendingEarnings / 100).toLocaleString("en-IN")} pending</h2>
          <p className="mt-1 text-sm text-[#718071]">Your share is recorded after payment capture and settled manually by BookLoop.</p>
        </div>
        <EarningStat label="Paid out" value={paidEarnings} />
        <EarningStat label="Payout records" value={payouts.length} isCount />
      </section>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        <section>
          <div className="mb-4 flex items-center gap-2">
            <Sparkles aria-hidden="true" className="text-[#71825c]" size={17} />
            <h2 className="text-lg font-semibold text-[#23372a]">List a book</h2>
          </div>
          <ListingWizard subjects={subjects.map(({ name }) => name)} />
        </section>

        <section className="rounded-[1.7rem] border border-[#173c30]/10 bg-white/70 p-5 sm:p-6">
          <h2 className="text-lg font-semibold text-[#23372a]">Your recent listings</h2>
          {books.length === 0 ? (
            <div className="mt-4 rounded-2xl bg-[#f5f6ef] p-5 text-sm leading-6 text-[#718071]">
              Your first listing will appear here after you submit it.
            </div>
          ) : (
            <ul className="mt-4 divide-y divide-[#173c30]/10">
              {books.map((book) => (
                <li className="flex items-start justify-between gap-3 py-4 first:pt-0" key={book.id}>
                  <div>
                    <p className="font-semibold text-[#23372a]">{book.title}</p>
                    <p className="mt-1 text-xs text-[#818a80]">
                      Class {book.class_level} · {book.board} · ₹{(book.price_paise / 100).toLocaleString("en-IN")}
                    </p>
                    {(book.status === "pending" || book.status === "rejected") && (
                      <RemoveListingButton bookId={book.id} />
                    )}
                  </div>
                  <span className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-semibold ${listingStatus[book.status].className}`}>
                    {book.status === "approved" && !book.is_available ? "Reserved / sold" : listingStatus[book.status].label}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="mt-8 rounded-[1.7rem] border border-[#173c30]/10 bg-white/70 p-5 sm:p-6">
        <h2 className="text-lg font-semibold text-[#23372a]">Payout history</h2>
        {payouts.length === 0 ? (
          <p className="mt-3 rounded-xl bg-[#f5f6ef] p-4 text-sm leading-6 text-[#718071]">
            When a buyer&apos;s payment is captured, your share and platform fee will appear here.
          </p>
        ) : (
          <ul className="mt-4 divide-y divide-[#173c30]/10">
            {payouts.map((payout) => (
              <li className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0" key={payout.id}>
                <div>
                  <p className="text-sm font-semibold text-[#315844]">₹{(payout.net_paise / 100).toLocaleString("en-IN")}</p>
                  <p className="mt-1 text-xs text-[#818a80]">{new Date(payout.paid_at ?? payout.created_at).toLocaleDateString("en-IN", { dateStyle: "medium" })}</p>
                </div>
                <span className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${payout.status === "paid" ? "bg-emerald-50 text-emerald-800" : payout.status === "on_hold" ? "bg-amber-50 text-amber-800" : "bg-stone-100 text-stone-700"}`}>
                  {payout.status.replaceAll("_", " ")}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function EarningStat({ label, value, isCount = false }: { label: string; value: number; isCount?: boolean }) {
  return (
    <div className="min-w-32 rounded-2xl bg-[#f4f4ed] p-4">
      <p className="text-xs text-[#718071]">{label}</p>
      <p className="mt-2 text-lg font-semibold text-[#173c30]">
        {isCount ? value : `₹${(value / 100).toLocaleString("en-IN")}`}
      </p>
    </div>
  );
}

function SellerStat({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof BookOpen;
  label: string;
  value: number;
}) {
  return (
    <div className="rounded-2xl border border-[#173c30]/10 bg-white/75 p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-[#718071]">{label}</p>
        <Icon aria-hidden="true" className="text-[#71825c]" size={18} />
      </div>
      <p className="mt-4 text-3xl font-semibold tracking-tight text-[#173c30]">{value}</p>
    </div>
  );
}

function SellLoading() {
  return (
    <div aria-busy="true" className="mx-auto max-w-[1320px] animate-pulse px-5 py-12 sm:px-8">
      <div className="h-10 w-96 max-w-full rounded bg-stone-200" />
      <div className="mt-8 grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="h-[620px] rounded-[1.7rem] bg-white" />
        <div className="h-80 rounded-[1.7rem] bg-white" />
      </div>
    </div>
  );
}
