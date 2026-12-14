import type { Metadata } from "next";
import { ArrowLeft, BookOpen, Clock3, MapPin, Phone } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

import { DeliveryTaskActions } from "@/components/delivery/delivery-task-actions";
import { createClient } from "@/lib/supabase/server";
import type { DeliveryRow, Json } from "@/types/database";

export const metadata: Metadata = {
  title: "Delivery partner tasks",
  description: "Manage your assigned BookLoop pickups and deliveries.",
};

export default function DeliveryDashboardPage() {
  return (
    <main className="min-h-screen bg-[#f6f3eb] text-[#17231c]">
      <Header />
      <Suspense fallback={<DeliveryLoading />}>
        <DeliveryDashboardContent />
      </Suspense>
    </main>
  );
}

async function DeliveryDashboardContent() {
  await connection();
  const supabase = await createClient();
  const { data: auth, error: authError } = await supabase.auth.getClaims();
  if (authError) throw new Error(`Unable to verify your BookLoop session: ${authError.message}`);
  const userId = auth?.claims?.sub;
  if (!userId) redirect("/auth/sign-in?next=/dashboard/delivery");

  const { data: roles, error: rolesError } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", userId);
  if (rolesError) throw new Error(`Unable to load your BookLoop roles: ${rolesError.message}`);

  if (!roles.some(({ role }) => role === "delivery")) {
    return (
      <div className="mx-auto max-w-3xl px-5 py-14 sm:px-8">
        <section className="rounded-[2rem] border border-white bg-white/80 p-8 sm:p-12">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#71825c]">Delivery partner access</p>
          <h1 className="mt-4 text-4xl font-medium tracking-[-0.06em] text-[#173c30]">Tasks live here.</h1>
          <p className="mt-4 text-sm leading-6 text-[#707b70]">Delivery access is managed by a BookLoop administrator.</p>
        </section>
      </div>
    );
  }

  const { data: tasks, error: tasksError } = await supabase
    .from("deliveries")
    .select("*")
    .eq("assigned_to", userId)
    .order("assigned_at", { ascending: false })
    .limit(100);
  if (tasksError) throw new Error(`Unable to load your delivery tasks: ${tasksError.message}`);

  const activeTasks = tasks.filter((task) => task.status === "assigned" || task.status === "in_progress");
  const history = tasks.filter((task) => task.status === "completed" || task.status === "failed");
  const completedCount = history.filter((task) => task.status === "completed").length;

  return (
    <div className="mx-auto max-w-[1050px] px-5 py-10 sm:px-8 sm:py-14">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#71825c]">Partner hub</p>
      <h1 className="mt-3 text-4xl font-medium tracking-[-0.06em] text-[#173c30]">Your route, at a glance.</h1>
      <div className="mt-7 grid gap-3 sm:grid-cols-3">
        <PartnerStat icon={Clock3} label="Active tasks" value={activeTasks.length} />
        <PartnerStat icon={MapPin} label="Completed tasks" value={completedCount} />
        <PartnerStat icon={BookOpen} label="All-time tasks" value={tasks.length} />
      </div>

      <section className="mt-8">
        <h2 className="text-xl font-semibold text-[#23372a]">Today&apos;s tasks</h2>
        {activeTasks.length === 0 ? (
          <p className="mt-4 rounded-[1.5rem] border border-dashed border-[#173c30]/20 bg-white/60 p-8 text-sm leading-6 text-[#718071]">
            No active pickups or deliveries have been assigned yet.
          </p>
        ) : (
          <ul className="mt-4 grid gap-4 md:grid-cols-2">
            {activeTasks.map((task) => <li key={task.id}><DeliveryTaskCard task={task} /></li>)}
          </ul>
        )}
      </section>

      <section className="mt-10">
        <h2 className="text-xl font-semibold text-[#23372a]">Recent history</h2>
        {history.length === 0 ? (
          <p className="mt-4 text-sm text-[#718071]">Completed deliveries will appear here.</p>
        ) : (
          <ul className="mt-4 grid gap-4 md:grid-cols-2">
            {history.slice(0, 20).map((task) => <li key={task.id}><DeliveryTaskCard task={task} /></li>)}
          </ul>
        )}
      </section>
    </div>
  );
}

function DeliveryTaskCard({ task }: { task: DeliveryRow }) {
  const address = readAddress(task.address_snapshot);
  return (
    <article className="h-full rounded-[1.5rem] border border-[#173c30]/10 bg-white/80 p-5 sm:p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#71825c]">{task.type}</p>
          <h3 className="mt-2 text-lg font-semibold capitalize text-[#173c30]">
            {task.type === "pickup" ? "Pick up a book" : "Deliver a book"}
          </h3>
          <p className="mt-1 text-xs text-[#8a9487]">Order {task.order_id.slice(0, 8)}</p>
        </div>
        <span className="rounded-full bg-[#f0f3ea] px-3 py-1 text-xs font-semibold capitalize text-[#536958]">{task.status.replaceAll("_", " ")}</span>
      </div>
      <div className="mt-5 space-y-3 border-t border-[#173c30]/10 pt-4 text-sm">
        <p className="font-semibold text-[#314138]">{task.contact_name}</p>
        <a className="inline-flex items-center gap-2 text-[#315844] underline-offset-2 hover:underline" href={`tel:${task.contact_phone}`}>
          <Phone aria-hidden="true" size={15} /> {task.contact_phone}
        </a>
        <p className="flex items-start gap-2 leading-6 text-[#718071]">
          <MapPin aria-hidden="true" className="mt-1 shrink-0" size={15} />
          <span>{address.line1}{address.line2 ? `, ${address.line2}` : ""}, {address.area}, {address.city}, {address.state} {address.postalCode}</span>
        </p>
      </div>
      <DeliveryTaskActions task={task} />
    </article>
  );
}

function Header() {
  return (
    <header className="bg-[#173c30] px-5 py-5 text-white sm:px-8">
      <div className="mx-auto flex max-w-[1050px] items-center justify-between">
        <Link className="inline-flex items-center gap-2 text-lg font-semibold" href="/"><BookOpen aria-hidden="true" size={20} /> BookLoop</Link>
        <Link className="inline-flex items-center gap-2 rounded-full border border-white/20 px-4 py-2 text-sm text-white/80 hover:bg-white/10" href="/dashboard">
          <ArrowLeft aria-hidden="true" size={15} /> Dashboard
        </Link>
      </div>
    </header>
  );
}

function PartnerStat({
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

function readAddress(value: Json) {
  const address = typeof value === "object" && value !== null && !Array.isArray(value) ? value : {};
  const read = (key: string) => typeof address[key] === "string" ? address[key] : "";
  return {
    line1: read("line1"),
    line2: read("line2"),
    area: read("area"),
    city: read("city"),
    state: read("state"),
    postalCode: read("postal_code"),
  };
}

function DeliveryLoading() {
  return <div aria-busy="true" className="mx-auto mt-12 h-[36rem] max-w-[1050px] animate-pulse rounded-[1.7rem] bg-white" />;
}
