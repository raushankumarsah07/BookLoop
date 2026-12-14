"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { createClient } from "@/lib/supabase/server";

const reviewSchema = z.object({
  orderItemId: z.uuid(),
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().max(800),
});

export async function submitSellerReview(
  orderItemId: string,
  rating: number,
  comment: string
) {
  const parsed = reviewSchema.safeParse({ orderItemId, rating, comment });
  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message ?? "Check your review." };
  }

  const supabase = await createClient({ writeCookies: true });
  const { data: auth, error: authError } = await supabase.auth.getClaims();
  if (authError) {
    throw new Error(`Unable to verify your BookLoop session: ${authError.message}`);
  }
  const buyerId = auth?.claims?.sub;
  if (!buyerId) return { ok: false, message: "Sign in before reviewing a seller." };

  const { data: item, error: itemError } = await supabase
    .from("order_items")
    .select("order_id,seller_id")
    .eq("id", parsed.data.orderItemId)
    .maybeSingle();
  if (itemError) throw new Error(`Unable to verify this order item: ${itemError.message}`);
  if (!item) return { ok: false, message: "This order item is not available to review." };

  const { error } = await supabase.from("reviews").insert({
    order_item_id: parsed.data.orderItemId,
    buyer_id: buyerId,
    seller_id: item.seller_id,
    rating: parsed.data.rating,
    comment: parsed.data.comment,
  });
  if (error) {
    if (error.code === "23505") return { ok: false, message: "You have already reviewed this seller for this book." };
    if (error.code === "42501") return { ok: false, message: "Reviews are available after your order is delivered." };
    throw new Error(`Unable to save your review: ${error.message}`);
  }

  revalidatePath(`/orders/${item.order_id}`);
  revalidatePath("/browse");
  return { ok: true, message: "Thank you for helping the next reader." };
}
