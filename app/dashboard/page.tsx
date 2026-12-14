import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";

import { DashboardHub } from "@/components/dashboard/dashboard-hub";
import { createClient } from "@/lib/supabase/server";
import type { AppRole } from "@/types/database";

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

  const { data: userRoles, error: rolesError } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", userId);

  if (rolesError) {
    throw new Error(`Unable to load your BookLoop roles: ${rolesError.message}`);
  }

  const roles: AppRole[] = userRoles.map(({ role }) => role);
  return <DashboardHub displayName={profile?.display_name ?? ""} roles={roles} />;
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
