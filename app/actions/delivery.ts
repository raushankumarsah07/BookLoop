"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { createClient } from "@/lib/supabase/server";

const updateTaskSchema = z.object({
  deliveryId: z.uuid(),
  status: z.enum(["in_progress", "completed", "failed"]),
});

export async function updateDeliveryTask(
  deliveryId: string,
  status: "in_progress" | "completed" | "failed"
) {
  const parsed = updateTaskSchema.safeParse({ deliveryId, status });
  if (!parsed.success) {
    return { ok: false, message: "That delivery update is invalid." };
  }

  const supabase = await createClient({ writeCookies: true });
  const { data: auth, error: authError } = await supabase.auth.getClaims();
  if (authError) {
    throw new Error(`Unable to verify your BookLoop session: ${authError.message}`);
  }
  if (!auth?.claims?.sub) {
    return { ok: false, message: "Sign in before updating a delivery." };
  }

  const { error } = await supabase.rpc("update_delivery_status", {
    target_delivery_id: parsed.data.deliveryId,
    next_status: parsed.data.status,
  });
  if (error) {
    return { ok: false, message: error.message };
  }

  revalidatePath("/dashboard/delivery");
  revalidatePath("/orders");
  return { ok: true, message: "Delivery update saved." };
}
