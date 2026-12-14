"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

const reviewSchema = z.object({
  bookId: z.uuid(),
  decision: z.enum(["approved", "rejected"]),
  reason: z.string().trim().max(500),
}).superRefine((value, context) => {
  if (value.decision === "rejected" && value.reason.length < 5) {
    context.addIssue({ code: "custom", message: "Add a short reason for rejecting this listing.", path: ["reason"] });
  }
});

const partnerInviteSchema = z.object({
  email: z.email(),
  displayName: z.string().trim().min(2).max(100),
});

const payoutSchema = z.object({
  payoutId: z.uuid(),
  reference: z.string().trim().max(120),
});

const categorySchema = z.object({
  type: z.enum(["class", "board", "subject"]),
  name: z.string().trim().min(2).max(80),
});

export type AdminActionResult = { ok: boolean; message: string };

export async function reviewBookListing(
  bookId: string,
  decision: "approved" | "rejected",
  reason = ""
): Promise<AdminActionResult> {
  const parsed = reviewSchema.safeParse({ bookId, decision, reason });
  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message ?? "Check the listing decision." };
  }

  const access = await requireAdmin();
  if (!access.ok) return access;

  const { data: updated, error } = await access.supabase
    .from("books")
    .update({
      status: parsed.data.decision,
      rejection_reason: parsed.data.decision === "rejected" ? parsed.data.reason : null,
    })
    .eq("id", parsed.data.bookId)
    .eq("status", "pending")
    .select("id")
    .maybeSingle();

  if (error) return { ok: false, message: `Listing review failed: ${error.message}` };
  if (!updated) return { ok: false, message: "This listing is no longer waiting for review." };

  revalidatePath("/dashboard/admin");
  revalidatePath("/browse");
  revalidatePath("/sell");
  return { ok: true, message: `Listing ${parsed.data.decision}.` };
}

export async function inviteDeliveryPartner(
  email: string,
  displayName: string
): Promise<AdminActionResult> {
  const parsed = partnerInviteSchema.safeParse({ email, displayName });
  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message ?? "Check the invite details." };
  }

  const access = await requireAdmin();
  if (!access.ok) return access;

  const admin = createAdminClient();
  const { data: existingProfile, error: profileError } = await admin
    .from("profiles")
    .select("id")
    .eq("email", parsed.data.email)
    .maybeSingle();
  if (profileError) {
    return { ok: false, message: `Unable to look up that account: ${profileError.message}` };
  }

  let partnerId = existingProfile?.id;
  if (!partnerId) {
    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
    const { data, error } = await admin.auth.admin.inviteUserByEmail(parsed.data.email, {
      data: { display_name: parsed.data.displayName },
      redirectTo: `${siteUrl}/auth/callback`,
    });
    if (error || !data.user) {
      return { ok: false, message: `The delivery partner invite could not be sent: ${error?.message ?? "No user was returned."}` };
    }
    partnerId = data.user.id;
  }

  const { error: roleError } = await admin
    .from("user_roles")
    .upsert(
      { user_id: partnerId, role: "delivery", is_active: true },
      { onConflict: "user_id,role" }
    );
  if (roleError) {
    return { ok: false, message: `The account is ready, but delivery access could not be enabled: ${roleError.message}` };
  }

  revalidatePath("/dashboard/admin");
  return {
    ok: true,
    message: existingProfile ? "Delivery access added to the existing account." : "Invite sent and delivery access enabled.",
  };
}

export async function setDeliveryPartnerActive(
  partnerId: string,
  active: boolean
): Promise<AdminActionResult> {
  const parsed = z.object({ partnerId: z.uuid(), active: z.boolean() }).safeParse({ partnerId, active });
  if (!parsed.success) return { ok: false, message: "That delivery partner selection is invalid." };

  const access = await requireAdmin();
  if (!access.ok) return access;

  if (!parsed.data.active) {
    const { count, error: taskError } = await access.supabase
      .from("deliveries")
      .select("id", { count: "exact", head: true })
      .eq("assigned_to", parsed.data.partnerId)
      .in("status", ["assigned", "in_progress"]);
    if (taskError) return { ok: false, message: `Unable to check active tasks: ${taskError.message}` };
    if (count) return { ok: false, message: "Reassign or complete active tasks before deactivating this partner." };
  }

  const { data: updated, error } = await access.supabase
    .from("user_roles")
    .update({ is_active: parsed.data.active })
    .eq("user_id", parsed.data.partnerId)
    .eq("role", "delivery")
    .select("user_id")
    .maybeSingle();
  if (error) return { ok: false, message: `Delivery access could not be updated: ${error.message}` };
  if (!updated) return { ok: false, message: "Delivery partner account not found." };

  revalidatePath("/dashboard/admin");
  revalidatePath("/dashboard/delivery");
  return { ok: true, message: parsed.data.active ? "Delivery access activated." : "Delivery access deactivated." };
}

export async function assignOrderDelivery(
  orderId: string,
  partnerId: string
): Promise<AdminActionResult> {
  const parsed = z.object({ orderId: z.uuid(), partnerId: z.uuid() }).safeParse({ orderId, partnerId });
  if (!parsed.success) return { ok: false, message: "Choose an order and an active delivery partner." };

  const access = await requireAdmin();
  if (!access.ok) return access;

  const { error } = await access.supabase.rpc("assign_order_delivery", {
    target_order_id: parsed.data.orderId,
    target_delivery_partner_id: parsed.data.partnerId,
  });
  if (error) return { ok: false, message: `Delivery could not be assigned: ${error.message}` };

  revalidatePath("/dashboard/admin");
  revalidatePath("/dashboard/delivery");
  return { ok: true, message: "Pickup and delivery tasks assigned." };
}

export async function reassignFailedDelivery(
  deliveryId: string,
  partnerId: string
): Promise<AdminActionResult> {
  const parsed = z.object({ deliveryId: z.uuid(), partnerId: z.uuid() }).safeParse({ deliveryId, partnerId });
  if (!parsed.success) return { ok: false, message: "Choose a failed task and an active partner." };

  const access = await requireAdmin();
  if (!access.ok) return access;

  const { error } = await access.supabase.rpc("reassign_failed_delivery", {
    target_delivery_id: parsed.data.deliveryId,
    target_delivery_partner_id: parsed.data.partnerId,
  });
  if (error) return { ok: false, message: `Delivery task could not be reassigned: ${error.message}` };

  revalidatePath("/dashboard/admin");
  revalidatePath("/dashboard/delivery");
  return { ok: true, message: "Failed task reassigned." };
}

export async function markPayoutPaid(
  payoutId: string,
  reference: string
): Promise<AdminActionResult> {
  const parsed = payoutSchema.safeParse({ payoutId, reference });
  if (!parsed.success) return { ok: false, message: "Check the payout reference." };

  const access = await requireAdmin();
  if (!access.ok) return access;

  const { data: updated, error } = await access.supabase
    .from("payouts")
    .update({
      status: "paid",
      paid_at: new Date().toISOString(),
      payout_reference: parsed.data.reference || null,
    })
    .eq("id", parsed.data.payoutId)
    .eq("status", "pending")
    .select("id")
    .maybeSingle();
  if (error) return { ok: false, message: `Payout update failed: ${error.message}` };
  if (!updated) return { ok: false, message: "This payout is no longer pending." };

  revalidatePath("/dashboard/admin");
  revalidatePath("/sell");
  return { ok: true, message: "Payout marked as paid." };
}

export async function updatePlatformCommission(commissionBps: number): Promise<AdminActionResult> {
  const parsed = z.number().int().min(0).max(10_000).safeParse(commissionBps);
  if (!parsed.success) return { ok: false, message: "Commission must be between 0% and 100%." };

  const access = await requireAdmin();
  if (!access.ok) return access;

  const { error } = await access.supabase
    .from("platform_settings")
    .update({ commission_bps: parsed.data })
    .eq("id", 1);
  if (error) return { ok: false, message: `Commission could not be updated: ${error.message}` };

  revalidatePath("/dashboard/admin");
  return { ok: true, message: "Platform commission updated." };
}

export async function createCategory(type: string, name: string): Promise<AdminActionResult> {
  const parsed = categorySchema.safeParse({ type, name });
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? "Check the category details." };

  const access = await requireAdmin();
  if (!access.ok) return access;

  const { error } = await access.supabase.from("categories").insert(parsed.data);
  if (error) {
    return {
      ok: false,
      message: error.code === "23505" ? "That category already exists." : `Category could not be added: ${error.message}`,
    };
  }

  revalidatePath("/dashboard/admin");
  revalidatePath("/browse");
  revalidatePath("/sell");
  return { ok: true, message: "Category added." };
}

export async function removeCategory(categoryId: string): Promise<AdminActionResult> {
  const parsedId = z.uuid().safeParse(categoryId);
  if (!parsedId.success) return { ok: false, message: "That category could not be found." };

  const access = await requireAdmin();
  if (!access.ok) return access;

  const { data: removed, error } = await access.supabase
    .from("categories")
    .delete()
    .eq("id", parsedId.data)
    .select("id")
    .maybeSingle();
  if (error) {
    return {
      ok: false,
      message: error.code === "23503"
        ? "This category is in use and cannot be removed."
        : `Category could not be removed: ${error.message}`,
    };
  }
  if (!removed) return { ok: false, message: "Category not found." };

  revalidatePath("/dashboard/admin");
  revalidatePath("/browse");
  revalidatePath("/sell");
  return { ok: true, message: "Category removed." };
}

async function requireAdmin() {
  const supabase = await createClient({ writeCookies: true });
  const { data: auth, error: authError } = await supabase.auth.getClaims();
  if (authError) {
    throw new Error(`Unable to verify your BookLoop session: ${authError.message}`);
  }
  const userId = auth?.claims?.sub;
  if (!userId) return { ok: false as const, message: "Sign in before using admin controls." };

  const { data: role, error: roleError } = await supabase
    .from("user_roles")
    .select("user_id")
    .eq("user_id", userId)
    .eq("role", "admin")
    .eq("is_active", true)
    .maybeSingle();
  if (roleError) {
    throw new Error(`Unable to verify administrator access: ${roleError.message}`);
  }
  if (!role) return { ok: false as const, message: "Administrator access is required." };
  return { ok: true as const, supabase };
}
