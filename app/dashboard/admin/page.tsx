import type { Metadata } from "next";
import { ArrowLeft, BookOpen, ClipboardCheck, Coins, PackageCheck, Users } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { z } from "zod";

import {
  CommissionControl,
  CategoryManager,
  DeliveryAssignmentForm,
  DeliveryPartnerToggle,
  InviteDeliveryForm,
  ListingReviewControls,
  PayoutPaymentControl,
  ReassignFailedTaskForm,
  type AdminFailedDelivery,
  type AdminListing,
  type AdminOrder,
  type AdminPartner,
  type AdminPayout,
} from "@/components/admin/admin-operations";
import { AdminAnalyticsChart } from "@/components/admin/admin-analytics-chart";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Admin control room",
  description: "Manage BookLoop listings, orders, delivery partners, payouts, and platform settings.",
};

const analyticsSchema = z.object({
  revenue_paise: z.number(),
  orders_total: z.number(),
  active_users: z.number(),
  captured_payments: z.number(),
  failed_payments: z.number(),
  orders_by_status: z.array(z.object({ status: z.string(), count: z.number() })),
  top_subjects: z.array(z.object({ subject: z.string(), count: z.number() })),
});

export default function AdminDashboardPage() {
  return (
    <main className="min-h-screen bg-[#f6f3eb] text-[#17231c]">
      <Header />
      <Suspense fallback={<AdminLoading />}>
        <AdminDashboardContent />
      </Suspense>
    </main>
  );
}

async function AdminDashboardContent() {
  await connection();
  const supabase = await createClient();
  const { data: auth, error: authError } = await supabase.auth.getClaims();
  if (authError) throw new Error(`Unable to verify your BookLoop session: ${authError.message}`);
  const userId = auth?.claims?.sub;
  if (!userId) redirect("/auth/sign-in?next=/dashboard/admin");

  const { data: adminRole, error: roleError } = await supabase
    .from("user_roles")
    .select("user_id")
    .eq("user_id", userId)
    .eq("role", "admin")
    .eq("is_active", true)
    .maybeSingle();
  if (roleError) throw new Error(`Unable to verify admin access: ${roleError.message}`);
  if (!adminRole) redirect("/dashboard");

  const [
    { data: analyticsData, error: analyticsError },
    { data: pendingBooks, error: booksError },
    { data: recentOrders, error: ordersError },
    { data: deliveryRoles, error: partnerError },
    { data: openPayouts, error: payoutsError },
    { data: deliveryRows, error: deliveryError },
    { data: settings, error: settingsError },
    { data: categories, error: categoriesError },
    { data: users, error: usersError },
  ] = await Promise.all([
    supabase.rpc("get_admin_analytics"),
    supabase
      .from("books")
      .select("id,title,author,subject,class_level,board,price_paise,created_at")
      .eq("status", "pending")
      .order("created_at", { ascending: true })
      .limit(50),
    supabase
      .from("orders")
      .select("id,status,total_paise,placed_at")
      .order("placed_at", { ascending: false })
      .limit(50),
    supabase
      .from("user_roles")
      .select("user_id,is_active")
      .eq("role", "delivery")
      .order("created_at", { ascending: false })
      .limit(100),
    supabase
      .from("payouts")
      .select("id,seller_id,gross_paise,commission_paise,net_paise,status,created_at")
      .in("status", ["pending", "on_hold"])
      .order("created_at", { ascending: false })
      .limit(50),
    supabase.from("deliveries").select("id,order_id,type,assigned_to,status").limit(1000),
    supabase.from("platform_settings").select("commission_bps").eq("id", 1).maybeSingle(),
    supabase.from("categories").select("id,type,name").order("type").order("name"),
    supabase.from("profiles").select("id,display_name,email,created_at").order("created_at", { ascending: false }).limit(100),
  ]);

  if (analyticsError) throw new Error(`Unable to load admin analytics: ${analyticsError.message}`);
  if (booksError) throw new Error(`Unable to load pending listings: ${booksError.message}`);
  if (ordersError) throw new Error(`Unable to load orders: ${ordersError.message}`);
  if (partnerError) throw new Error(`Unable to load delivery partners: ${partnerError.message}`);
  if (payoutsError) throw new Error(`Unable to load seller payouts: ${payoutsError.message}`);
  if (deliveryError) throw new Error(`Unable to load delivery assignments: ${deliveryError.message}`);
  if (settingsError) throw new Error(`Unable to load platform settings: ${settingsError.message}`);
  if (categoriesError) throw new Error(`Unable to load categories: ${categoriesError.message}`);
  if (usersError) throw new Error(`Unable to load accounts: ${usersError.message}`);

  const analyticsResult = analyticsSchema.safeParse(analyticsData);
  if (!analyticsResult.success) throw new Error("Admin analytics returned an unexpected data shape.");
  const analytics = analyticsResult.data;

  const partnerIds = [...new Set(deliveryRoles.map(({ user_id }) => user_id))];
  const sellerIds = [...new Set(openPayouts.map(({ seller_id }) => seller_id))];
  const profileIds = [...new Set([...partnerIds, ...sellerIds])];
  const { data: profiles, error: profilesError } = profileIds.length
    ? await supabase.from("profiles").select("id,display_name,email").in("id", profileIds)
    : { data: [], error: null };
  if (profilesError) throw new Error(`Unable to load partner and seller profiles: ${profilesError.message}`);

  const profileById = new Map(profiles.map((profile) => [profile.id, profile]));
  const partners: AdminPartner[] = deliveryRoles.map((role) => ({
    id: role.user_id,
    display_name: profileById.get(role.user_id)?.display_name || "BookLoop partner",
    email: profileById.get(role.user_id)?.email || "Email unavailable",
    is_active: role.is_active,
  }));
  const assignedOrderIds = new Set(deliveryRows.map(({ order_id }) => order_id));
  const failedTasks: AdminFailedDelivery[] = deliveryRows
    .filter((task) => task.status === "failed")
    .map(({ id, order_id, type, assigned_to }) => ({ id, order_id, type, assigned_to }));
  const assignableOrders: AdminOrder[] = recentOrders
    .filter((order) => order.status === "confirmed" && !assignedOrderIds.has(order.id))
    .map((order) => ({ ...order }));
  const payouts: AdminPayout[] = openPayouts.map((payout) => ({ ...payout }));
  const listings: AdminListing[] = pendingBooks.map((book) => ({ ...book }));

  return (
    <div className="mx-auto max-w-[1320px] px-5 py-10 sm:px-8 sm:py-14">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#71825c]">BookLoop operations</p>
      <h1 className="mt-3 text-4xl font-medium tracking-[-0.06em] text-[#173c30] sm:text-5xl">Admin control room.</h1>
      <p className="mt-3 max-w-2xl text-sm leading-6 text-[#707b70]">Keep the bookshelf moving: review listings, coordinate delivery, and settle seller earnings.</p>

      <div className="mt-8 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <AdminStat icon={Coins} label="Captured revenue" value={`₹${(analytics.revenue_paise / 100).toLocaleString("en-IN")}`} />
        <AdminStat icon={PackageCheck} label="All orders" value={analytics.orders_total.toLocaleString("en-IN")} />
        <AdminStat icon={Users} label="BookLoop accounts" value={analytics.active_users.toLocaleString("en-IN")} />
        <AdminStat icon={ClipboardCheck} label="Waiting for review" value={listings.length.toLocaleString("en-IN")} />
      </div>
      <p className="mt-3 text-xs text-[#818a80]">
        Payments: {analytics.captured_payments} captured · {analytics.failed_payments} failed
      </p>

      <div className="mt-8 grid gap-5 lg:grid-cols-2">
        <section className="rounded-[1.7rem] border border-[#173c30]/10 bg-white/80 p-5 sm:p-6">
          <h2 className="text-lg font-semibold text-[#23372a]">Orders by status</h2>
          <AdminAnalyticsChart
            data={analytics.orders_by_status.map(({ status, count }) => ({ label: status.replaceAll("_", " "), count }))}
            label="BookLoop order counts by status"
          />
        </section>
        <section className="rounded-[1.7rem] border border-[#173c30]/10 bg-white/80 p-5 sm:p-6">
          <h2 className="text-lg font-semibold text-[#23372a]">Most listed subjects</h2>
          <AdminAnalyticsChart
            data={analytics.top_subjects.map(({ subject, count }) => ({ label: subject, count }))}
            label="Most listed school book subjects"
          />
        </section>
      </div>

      <section className="mt-8 rounded-[1.7rem] border border-[#173c30]/10 bg-white/80 p-5 sm:p-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#71825c]">Marketplace quality</p>
            <h2 className="mt-2 text-xl font-semibold text-[#23372a]">Listings waiting for approval</h2>
          </div>
          <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800">{listings.length}</span>
        </div>
        {listings.length === 0 ? (
          <p className="mt-4 rounded-xl bg-[#f5f6ef] p-4 text-sm text-[#718071]">No pending listings right now.</p>
        ) : (
          <ul className="mt-5 grid gap-4 md:grid-cols-2">
            {listings.map((book) => (
              <li className="rounded-2xl border border-[#173c30]/10 p-4" key={book.id}>
                <p className="text-xs text-[#8a9487]">Class {book.class_level} · {book.board} · {book.subject}</p>
                <h3 className="mt-2 font-semibold text-[#173c30]">{book.title}</h3>
                <p className="mt-1 text-sm text-[#718071]">{book.author} · ₹{(book.price_paise / 100).toLocaleString("en-IN")}</p>
                <p className="mt-2 text-xs text-[#8a9487]">Submitted {new Date(book.created_at).toLocaleDateString("en-IN", { dateStyle: "medium" })}</p>
                <ListingReviewControls bookId={book.id} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="mt-8 grid gap-5 lg:grid-cols-2">
        <section className="rounded-[1.7rem] border border-[#173c30]/10 bg-white/80 p-5 sm:p-6">
          <h2 className="text-lg font-semibold text-[#23372a]">Assign delivery</h2>
          <p className="mt-2 text-sm leading-6 text-[#718071]">Assign one partner to the order. The system creates one pickup task per seller address plus the buyer delivery.</p>
          <DeliveryAssignmentForm orders={assignableOrders} partners={partners} />
        </section>
        <section className="rounded-[1.7rem] border border-[#173c30]/10 bg-white/80 p-5 sm:p-6">
          <h2 className="text-lg font-semibold text-[#23372a]">Delivery partner roster</h2>
          <InviteDeliveryForm />
          {partners.length > 0 && (
            <ul className="mt-5 divide-y divide-[#173c30]/10">
              {partners.map((partner) => (
                <li className="flex items-center justify-between gap-4 py-3" key={partner.id}>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[#314138]">{partner.display_name}</p>
                    <p className="truncate text-xs text-[#818a80]">{partner.email}</p>
                    <p className={`mt-1 text-xs ${partner.is_active ? "text-emerald-800" : "text-rose-700"}`}>{partner.is_active ? "Active" : "Inactive"}</p>
                  </div>
                  <DeliveryPartnerToggle partner={partner} />
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {failedTasks.length > 0 && (
        <section className="mt-8 rounded-[1.7rem] border border-rose-200 bg-rose-50/60 p-5 sm:p-6">
          <h2 className="text-lg font-semibold text-rose-950">Delivery tasks needing help</h2>
          <ul className="mt-4 divide-y divide-rose-200">
            {failedTasks.map((task) => (
              <li className="py-4 first:pt-0" key={task.id}>
                <p className="text-sm font-semibold capitalize text-rose-950">{task.type} · Order #{task.order_id.slice(0, 8)}</p>
                <ReassignFailedTaskForm partners={partners} task={task} />
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="mt-8 grid gap-5 lg:grid-cols-[0.8fr_1.2fr]">
        <section className="rounded-[1.7rem] border border-[#173c30]/10 bg-white/80 p-5 sm:p-6">
          <h2 className="text-lg font-semibold text-[#23372a]">Platform commission</h2>
          <p className="mt-2 text-sm leading-6 text-[#718071]">Applied to orders created after the setting is changed.</p>
          <CommissionControl commissionBps={settings?.commission_bps ?? 1000} />
        </section>
        <section className="rounded-[1.7rem] border border-[#173c30]/10 bg-white/80 p-5 sm:p-6">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-lg font-semibold text-[#23372a]">Seller payouts to settle</h2>
            <span className="rounded-full bg-[#f4f4ed] px-3 py-1 text-xs font-semibold text-[#536958]">{payouts.length}</span>
          </div>
          {payouts.length === 0 ? (
            <p className="mt-4 rounded-xl bg-[#f5f6ef] p-4 text-sm text-[#718071]">Captured orders will add pending seller payouts here.</p>
          ) : (
            <ul className="mt-4 divide-y divide-[#173c30]/10">
              {payouts.map((payout) => (
                <li className="py-4 first:pt-0" key={payout.id}>
                  <div className="flex flex-wrap justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-[#173c30]">₹{(payout.net_paise / 100).toLocaleString("en-IN")} to {profileById.get(payout.seller_id)?.display_name ?? "Seller"}</p>
                      <p className="mt-1 text-xs text-[#818a80]">Gross ₹{(payout.gross_paise / 100).toLocaleString("en-IN")} · Fee ₹{(payout.commission_paise / 100).toLocaleString("en-IN")} · {payout.status.replaceAll("_", " ")}</p>
                    </div>
                  </div>
                  {payout.status === "pending" && <PayoutPaymentControl payout={payout} />}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <div className="mt-8 grid gap-5 lg:grid-cols-2">
        <CategoryManager categories={categories} />
        <section className="rounded-[1.7rem] border border-[#173c30]/10 bg-white/80 p-5 sm:p-6">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-lg font-semibold text-[#23372a]">Recent accounts</h2>
            <span className="text-xs text-[#818a80]">Latest {users.length}</span>
          </div>
          {users.length === 0 ? (
            <p className="mt-4 text-sm text-[#718071]">No accounts to show.</p>
          ) : (
            <ul className="mt-4 max-h-[28rem] divide-y divide-[#173c30]/10 overflow-y-auto">
              {users.map((user) => (
                <li className="py-3 first:pt-0" key={user.id}>
                  <p className="text-sm font-semibold text-[#314138]">{user.display_name || "BookLoop reader"}</p>
                  <p className="mt-1 text-xs text-[#818a80]">{user.email ?? "No email address"}</p>
                  <p className="mt-1 text-[11px] text-[#98a092]">Joined {new Date(user.created_at).toLocaleDateString("en-IN", { dateStyle: "medium" })}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="mt-8 rounded-[1.7rem] border border-[#173c30]/10 bg-white/80 p-5 sm:p-6">
        <h2 className="text-lg font-semibold text-[#23372a]">Recent orders</h2>
        {recentOrders.length === 0 ? (
          <p className="mt-3 text-sm text-[#718071]">Orders will appear here after the first checkout.</p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead className="text-xs uppercase tracking-wide text-[#84917e]">
                <tr><th className="pb-3 pr-4 font-medium">Order</th><th className="pb-3 pr-4 font-medium">Placed</th><th className="pb-3 pr-4 font-medium">Status</th><th className="pb-3 text-right font-medium">Total</th></tr>
              </thead>
              <tbody className="divide-y divide-[#173c30]/10">
                {recentOrders.map((order) => (
                  <tr key={order.id}>
                    <td className="py-3 pr-4 font-medium text-[#315844]">#{order.id.slice(0, 8)}</td>
                    <td className="py-3 pr-4 text-[#718071]">{new Date(order.placed_at).toLocaleDateString("en-IN", { dateStyle: "medium" })}</td>
                    <td className="py-3 pr-4 capitalize text-[#718071]">{order.status.replaceAll("_", " ")}</td>
                    <td className="py-3 text-right font-semibold text-[#173c30]">₹{(order.total_paise / 100).toLocaleString("en-IN")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}

function Header() {
  return (
    <header className="bg-[#173c30] px-5 py-5 text-white sm:px-8">
      <div className="mx-auto flex max-w-[1320px] items-center justify-between">
        <Link className="inline-flex items-center gap-2 text-lg font-semibold" href="/"><BookOpen aria-hidden="true" size={20} /> BookLoop Admin</Link>
        <Link className="inline-flex items-center gap-2 rounded-full border border-white/20 px-4 py-2 text-sm text-white/80 hover:bg-white/10" href="/dashboard">
          <ArrowLeft aria-hidden="true" size={15} /> Dashboard
        </Link>
      </div>
    </header>
  );
}

function AdminStat({ icon: Icon, label, value }: { icon: typeof BookOpen; label: string; value: string }) {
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

function AdminLoading() {
  return <div aria-busy="true" className="mx-auto mt-12 h-[50rem] max-w-[1320px] animate-pulse rounded-[1.7rem] bg-white" />;
}
