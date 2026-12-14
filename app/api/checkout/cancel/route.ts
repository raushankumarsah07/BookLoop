import { createClient } from "@/lib/supabase/server";
import { checkoutCancelSchema } from "@/lib/validations/checkout";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Order cancellation data is invalid." }, { status: 400 });
  }

  const parsed = checkoutCancelSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "Order cancellation data is invalid." }, { status: 400 });
  }

  const supabase = await createClient();
  const { data: auth, error: authError } = await supabase.auth.getClaims();
  if (authError || !auth?.claims?.sub) {
    return Response.json({ error: "Sign in again to cancel this order." }, { status: 401 });
  }

  const { error } = await supabase.rpc("cancel_checkout_order", {
    target_order_id: parsed.data.orderId,
  });
  if (error) {
    return Response.json({ error: error.message }, { status: 409 });
  }

  return Response.json({ redirectTo: "/cart" });
}
