import type { Metadata } from "next";
import { ArrowLeft, BookOpen, Check } from "lucide-react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

import { CancelOrderButton } from "@/components/checkout/cancel-order-button";
import { SellerReviewForm } from "@/components/orders/seller-review-form";
import { OrderLiveUpdates } from "@/components/orders/order-live-updates";
import { createClient } from "@/lib/supabase/server";
import type { Json, OrderStatus } from "@/types/database";

export const metadata: Metadata = {
  title: "Track your order",
  description: "See payment and delivery updates for your BookLoop order.",
};

const statusSteps: Array<{ status: OrderStatus; title: string; detail: string }> = [
  { status: "placed", title: "Order placed", detail: "Your books are reserved for you." },
  { status: "confirmed", title: "Confirmed", detail: "Payment received and your order is being prepared." },
  { status: "picked_up", title: "Picked up", detail: "Your books are on their way from the seller." },
  { status: "out_for_delivery", title: "Out for delivery", detail: "Your delivery partner is bringing the books to you." },
  { status: "delivered", title: "Delivered", detail: "Your books have found a new home." },
];

export default async function OrderDetailPage({
  params,
}: {
  params: Promise<{ orderId: string }>;
}) {
  return (
    <main className="min-h-screen bg-[#f6f3eb] text-[#17231c]">
      <Header />
      <Suspense fallback={<OrderLoading />}>
        <OrderContent params={params} />
      </Suspense>
    </main>
  );
}

async function OrderContent({ params }: { params: Promise<{ orderId: string }> }) {
  const { orderId } = await params;
  await connection();
  const supabase = await createClient();
  const { data: auth, error: authError } = await supabase.auth.getClaims();
  if (authError) throw new Error(`Unable to verify your BookLoop session: ${authError.message}`);
  const userId = auth?.claims?.sub;
  if (!userId) redirect(`/auth/sign-in?next=/orders/${orderId}`);

  const { data: order, error: orderError } = await supabase
    .from("orders")
    .select("*")
    .eq("id", orderId)
    .eq("buyer_id", userId)
    .maybeSingle();
  if (orderError) throw new Error(`Unable to load this order: ${orderError.message}`);
  if (!order) notFound();

  const [{ data: items, error: itemsError }, { data: events, error: eventsError }, { data: payment, error: paymentError }] =
    await Promise.all([
      supabase.from("order_items").select("id,seller_id,title_snapshot,author_snapshot,condition_snapshot,price_paise").eq("order_id", order.id),
      supabase.from("order_status_events").select("status,note,created_at").eq("order_id", order.id).order("created_at"),
      supabase.from("payments").select("status").eq("order_id", order.id).maybeSingle(),
    ]);

  if (itemsError) throw new Error(`Unable to load order books: ${itemsError.message}`);
  if (eventsError) throw new Error(`Unable to load order updates: ${eventsError.message}`);
  if (paymentError) throw new Error(`Unable to load payment status: ${paymentError.message}`);

  const { data: reviews, error: reviewsError } = items.length
    ? await supabase
        .from("reviews")
        .select("order_item_id,rating")
        .in("order_item_id", items.map(({ id }) => id))
    : { data: [], error: null };
  if (reviewsError) throw new Error(`Unable to load your seller reviews: ${reviewsError.message}`);
  const reviewByItem = new Map(reviews.map((review) => [review.order_item_id, review.rating]));

  const activeStep = statusSteps.findIndex((step) => step.status === order.status);
  const address = getAddress(order.buyer_address_snapshot);

  return (
    <div className="mx-auto max-w-[1000px] px-5 py-10 sm:px-8 sm:py-14">
      <OrderLiveUpdates orderId={order.id} />
      <Link className="inline-flex items-center gap-2 text-sm font-medium text-[#536958] hover:underline" href="/orders">
        <ArrowLeft aria-hidden="true" size={16} /> All orders
      </Link>
      <div className="mt-5 flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#71825c]">Order {order.id.slice(0, 8)}</p>
          <h1 className="mt-2 text-4xl font-medium tracking-[-0.06em] text-[#173c30]">
            {order.status === "cancelled" ? "Reservation cancelled." : "Your books are on their way."}
          </h1>
          <p className="mt-2 text-sm text-[#718071]">
            Placed {new Date(order.placed_at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}
          </p>
        </div>
        <p className="rounded-full bg-white px-4 py-2 text-sm font-semibold capitalize text-[#315844]">
          Payment {payment?.status ?? "pending"}
        </p>
      </div>

      {order.status === "cancelled" ? (
        <div className="mt-8 rounded-[1.7rem] border border-[#173c30]/10 bg-white/80 p-6">
          <p className="text-sm leading-6 text-[#718071]">This reservation was cancelled. Available books have been returned to your bag.</p>
          <Link className="mt-4 inline-flex rounded-full bg-[#173c30] px-5 py-3 text-sm font-semibold text-white" href="/cart">Return to bag</Link>
        </div>
      ) : (
        <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_330px]">
          <section className="rounded-[1.7rem] border border-[#173c30]/10 bg-white/80 p-5 sm:p-7">
            <h2 className="text-lg font-semibold text-[#23372a]">Delivery journey</h2>
            {payment?.status === "failed" && (
              <p className="mt-4 rounded-xl bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-900" role="status">
                The payment did not complete. You can cancel this reservation and try again from your bag.
              </p>
            )}
            <ol className="mt-6 space-y-0">
              {statusSteps.map((step, index) => {
                const isComplete = activeStep >= 0 && index <= activeStep;
                const event = events.find((candidate) => candidate.status === step.status);
                return (
                  <li className="relative flex gap-4 pb-7 last:pb-0" key={step.status}>
                    {index < statusSteps.length - 1 && <span aria-hidden="true" className={`absolute left-[15px] top-8 h-full w-px ${isComplete && index < activeStep ? "bg-[#8ea686]" : "bg-[#dfe5d8]"}`} />}
                    <span className={`relative z-10 grid h-8 w-8 shrink-0 place-items-center rounded-full ${isComplete ? "bg-[#315844] text-white" : "border border-[#cfd8ca] bg-white text-[#84917e]"}`}>
                      {isComplete ? <Check aria-hidden="true" size={15} /> : <span className="text-xs">{index + 1}</span>}
                    </span>
                    <div className="pt-1">
                      <p className={`font-semibold ${isComplete ? "text-[#173c30]" : "text-[#8b9488]"}`}>{step.title}</p>
                      <p className="mt-1 text-sm leading-6 text-[#718071]">{event?.note ?? step.detail}</p>
                      {event && <time className="mt-1 block text-xs text-[#98a092]" dateTime={event.created_at}>{new Date(event.created_at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</time>}
                    </div>
                  </li>
                );
              })}
            </ol>
          </section>

          <aside className="h-fit space-y-5">
            <section className="rounded-[1.7rem] border border-[#173c30]/10 bg-white/80 p-5">
              <h2 className="font-semibold text-[#23372a]">Books in this order</h2>
              <ul className="mt-4 divide-y divide-[#173c30]/10">
                {items.map((item) => (
                  <li className="py-3 first:pt-0 last:pb-0" key={item.id}>
                    <p className="font-medium text-[#173c30]">{item.title_snapshot}</p>
                    <p className="mt-1 text-xs capitalize text-[#718071]">{item.author_snapshot} · {item.condition_snapshot.replace("_", " ")}</p>
                    <p className="mt-1 text-sm font-semibold text-[#315844]">{money.format(item.price_paise / 100)}</p>
                    {order.status === "delivered" && (
                      <SellerReviewForm initialRating={reviewByItem.get(item.id)} orderItemId={item.id} />
                    )}
                  </li>
                ))}
              </ul>
              <div className="mt-4 flex justify-between border-t border-[#173c30]/10 pt-4 font-semibold text-[#173c30]">
                <span>Total</span><span>{money.format(order.total_paise / 100)}</span>
              </div>
            </section>
            <section className="rounded-[1.7rem] border border-[#173c30]/10 bg-white/80 p-5">
              <h2 className="font-semibold text-[#23372a]">Delivery address</h2>
              <p className="mt-3 text-sm font-medium text-[#315844]">{address.recipientName} · {address.phone}</p>
              <p className="mt-1 text-sm leading-6 text-[#718071]">{address.line1}{address.line2 ? `, ${address.line2}` : ""}<br />{address.area}, {address.city}, {address.state} {address.postalCode}</p>
            </section>
            {order.status === "placed" && payment?.status !== "captured" && (
              <CancelOrderButton orderId={order.id} />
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
      <div className="mx-auto flex max-w-[1000px] items-center justify-between">
        <Link className="inline-flex items-center gap-2 text-lg font-semibold" href="/"><BookOpen aria-hidden="true" size={20} /> BookLoop</Link>
        <Link className="rounded-full border border-white/20 px-4 py-2 text-sm text-white/80 hover:bg-white/10" href="/browse">Browse books</Link>
      </div>
    </header>
  );
}

function OrderLoading() {
  return <div aria-busy="true" className="mx-auto mt-12 h-[38rem] max-w-[1000px] animate-pulse rounded-[1.7rem] bg-white" />;
}

function getAddress(value: Json) {
  const address = typeof value === "object" && value !== null && !Array.isArray(value) ? value : {};
  const read = (key: string) => typeof address[key] === "string" ? address[key] : "";
  return {
    recipientName: read("recipient_name"),
    phone: read("phone"),
    line1: read("line1"),
    line2: read("line2"),
    area: read("area"),
    city: read("city"),
    state: read("state"),
    postalCode: read("postal_code"),
  };
}

const money = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
