import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";

import { createClient } from "@/lib/supabase/server";

export default function DashboardPage() {
  return (
    <main className="min-h-screen bg-[#f6f3eb] px-5 py-12 text-stone-900">
      <Suspense fallback={<DashboardLoading />}>
        <DashboardContent />
      </Suspense>
    </main>
  );
}

async function DashboardContent() {
  await connection();
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();

  if (error) {
    throw new Error(`Unable to verify your BookLoop session: ${error.message}`);
  }
  const userId = data?.claims?.sub;
  if (!userId) {
    redirect("/auth/sign-in?next=/dashboard");
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("display_name")
    .eq("id", userId)
    .maybeSingle();

  if (profileError) {
    throw new Error(`Unable to load your BookLoop profile: ${profileError.message}`);
  }

  const { data: roles, error: rolesError } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", userId);

  if (rolesError) {
    throw new Error(`Unable to load your BookLoop roles: ${rolesError.message}`);
  }

  return (
    <section className="mx-auto max-w-3xl rounded-[2rem] border border-white bg-white/80 p-8 shadow-xl shadow-emerald-950/5 sm:p-12">
      <p className="text-xs font-semibold uppercase tracking-[0.22em] text-emerald-800">
        Your BookLoop
      </p>
      <h1 className="mt-3 text-3xl font-semibold tracking-tight">
        Welcome{profile?.display_name ? `, ${profile.display_name}` : " back"}.
      </h1>
      <p className="mt-3 text-stone-600">
        Your account is ready. This is your starting point for the BookLoop marketplace.
      </p>
      <div className="mt-6 flex flex-wrap gap-2">
        {roles?.map(({ role }) => (
          <span
            className="rounded-full bg-emerald-50 px-3 py-1 text-sm font-medium capitalize text-emerald-900"
            key={role}
          >
            {role}
          </span>
        ))}
      </div>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link className="rounded-full bg-emerald-950 px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-800" href="/">
          Explore BookLoop
        </Link>
        <form action="/auth/sign-out" method="post">
          <button className="rounded-full border border-stone-300 px-5 py-3 text-sm font-semibold text-stone-700 hover:bg-stone-50" type="submit">
            Sign out
          </button>
        </form>
      </div>
    </section>
  );
}

function DashboardLoading() {
  return (
    <section
      aria-busy="true"
      aria-label="Loading your dashboard"
      className="mx-auto max-w-3xl animate-pulse rounded-[2rem] border border-white bg-white/80 p-8 shadow-xl shadow-emerald-950/5 sm:p-12"
    >
      <div className="h-3 w-28 rounded bg-emerald-100" />
      <div className="mt-5 h-9 max-w-sm rounded bg-stone-200" />
      <div className="mt-4 h-4 max-w-xl rounded bg-stone-100" />
      <div className="mt-8 h-10 w-44 rounded-full bg-emerald-100" />
    </section>
  );
}
