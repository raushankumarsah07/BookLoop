import { createHmac, timingSafeEqual } from "node:crypto";

import { getRazorpayCredentials } from "@/lib/payments/razorpay";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { checkoutVerificationSchema } from "@/lib/validations/checkout";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Payment verification data is invalid." }, { status: 400 });
  }

  const parsed = checkoutVerificationSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "Payment verification data is invalid." }, { status: 400 });
  }

  const supabase = await createClient();
  const { data: auth, error: authError } = await supabase.auth.getClaims();
  if (authError || !auth?.claims?.sub) {
    return Response.json({ error: "Sign in again to verify this payment." }, { status: 401 });
  }

  const { data: payment, error: paymentError } = await supabase
    .from("payments")
    .select("order_id,amount_paise,razorpay_order_id")
    .eq("razorpay_order_id", parsed.data.razorpay_order_id)
    .maybeSingle();

  if (paymentError || !payment) {
    return Response.json({ error: "This payment is not linked to your account." }, { status: 404 });
  }

  let expectedSignature: Buffer;
  try {
    const { keySecret } = getRazorpayCredentials();
    expectedSignature = createHmac("sha256", keySecret)
      .update(`${parsed.data.razorpay_order_id}|${parsed.data.razorpay_payment_id}`)
      .digest();
  } catch {
    return Response.json({ error: "Payment verification is temporarily unavailable." }, { status: 503 });
  }

  const actualSignature = Buffer.from(parsed.data.razorpay_signature, "hex");
  if (
    expectedSignature.length !== actualSignature.length ||
    !timingSafeEqual(expectedSignature, actualSignature)
  ) {
    return Response.json({ error: "The payment signature could not be verified." }, { status: 400 });
  }

  const admin = createAdminClient();
  const { error: processError } = await admin.rpc("process_razorpay_webhook", {
    event_id: `checkout_verified:${parsed.data.razorpay_payment_id}`,
    event_type: "payment.captured",
    payment_id: parsed.data.razorpay_payment_id,
    razorpay_order_id: parsed.data.razorpay_order_id,
    amount_paise: payment.amount_paise,
  });

  if (processError) {
    console.error("Verified Razorpay payment could not be applied to BookLoop.", processError);
    return Response.json({ error: "Payment was verified but the order update failed. Contact support." }, { status: 500 });
  }

  return Response.json({ redirectTo: `/orders/${payment.order_id}` });
}
