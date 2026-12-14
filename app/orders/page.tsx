import type { Metadata } from "next";
import { BookOpen, PackageCheck } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Your orders",
  description: "Follow your BookLoop second-hand school book orders.",
};

export default function OrdersPage() {
  return (
    <main className="min-h-screen bg-[#f6f3eb] text-[#17231c]">
      <Header />
      <Suspense fallback={<OrdersLoading />}>
        <OrdersContent />
      </Suspense>
    </main>
  );
}

async function OrdersContent() {
  await connection();
  const supabase = await createClient();
  const { data: auth, error: authError } = await supabase.auth.getClaims();
  if (authError) throw new Error(`Unable to verify your BookLoop session: ${authError.message}`);
  const userId = auth?.claims?.sub;
  if (!userId) redirect("/auth/sign-in?next=/orders");

  const { data: orders, error } = await supabase
    .from("orders")
    .select("id,status,total_paise,placed_at")
    .eq("buyer_id", userId)
    .order("placed_at", { ascending: false });
  if (error) throw new Error(`Unable to load your orders: ${error.message}`);

  const orderIds = orders.map((order) => order.id);
  const { data: orderItems, error: itemsError } = orderIds.length
    ? await supabase.from("order_items").select("order_id,title_snapshot").in("order_id", orderIds)
    : { data: [], error: null };
  if (itemsError) throw new Error(`Unable to load order items: ${itemsError.message}`);

  const itemsByOrder = new Map<string, string[]>();
  for (const item of orderItems) {
    const titles = itemsByOrder.get(item.order_id) ?? [];
    titles.push(item.title_snapshot);
    itemsByOrder.set(item.order_id, titles);
  }

  return (
    <div className="mx-auto max-w-[1000px] px-5 py-10 sm:px-8 sm:py-14">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#71825c]">Your next chapters</p>
      <h1 className="mt-3 text-4xl font-medium tracking-[-0.06em] text-[#173c30]">Your orders.</h1>
      {orders.length === 0 ? (
        <div className="mt-8 rounded-[1.7rem] border border-dashed border-[#173c30]/20 bg-white/70 px-6 py-16 text-center">
          <PackageCheck aria-hidden="true" className="mx-auto text-[#8c9b82]" size={30} />
          <h2 className="mt-4 text-xl font-semibold text-[#173c30]">Your story starts with a book.</h2>
          <p className="mt-2 text-sm text-[#718071]">Orders and delivery updates will find their way here.</p>
          <Link className="mt-5 inline-flex rounded-full bg-[#173c30] px-5 py-3 text-sm font-semibold text-white" href="/browse">Find a book</Link>
        </div>
      ) : (
        <ul className="mt-8 space-y-4">
          {orders.map((order) => (
            <li className="rounded-[1.5rem] border border-[#173c30]/10 bg-white/80 p-5 sm:p-6" key={order.id}>
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="text-xs uppercase tracking-[0.12em] text-[#718071]">Order {order.id.slice(0, 8)}</p>
                  <h2 className="mt-2 font-semibold text-[#173c30]">{(itemsByOrder.get(order.id) ?? []).join(", ") || "School books"}</h2>
                  <p className="mt-1 text-sm text-[#718071]">{new Date(order.placed_at).toLocaleDateString("en-IN", { dateStyle: "medium" })}</p>
                </div>
                <div className="text-right">
                  <p className="font-semibold text-[#173c30]">{money.format(order.total_paise / 100)}</p>
                  <p className="mt-1 text-sm capitalize text-[#718071]">{order.status.replaceAll("_", " ")}</p>
                </div>
              </div>
              <Link className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-[#315844] hover:underline" href={`/orders/${order.id}`}>
                Track order <span aria-hidden="true">→</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Header() {
  return (
    <header className="bg-[#173c30] px-5 py-5 text-white sm:px-8">
      <div className="mx-auto flex max-w-[1000px] items-center justify-between">
        <Link className="inline-flex items-center gap-2 text-lg font-semibold" href="/"><BookOpen aria-hidden="true" size={20} /> BookLoop</Link>
        <Link className="rounded-full border border-white/20 px-4 py-2 text-sm text-white/80 hover:bg-white/10" href="/browse">Browse books</Link>
      </div>
    </header>
  );
}

function OrdersLoading() {
  return <div aria-busy="true" className="mx-auto mt-12 h-96 max-w-[1000px] animate-pulse rounded-[1.7rem] bg-white" />;
}

const money = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
