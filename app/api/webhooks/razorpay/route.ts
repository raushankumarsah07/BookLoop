import { createHmac, timingSafeEqual } from "node:crypto";
import { z } from "zod";

import { getRazorpayWebhookSecret } from "@/lib/payments/razorpay";
import { createAdminClient } from "@/lib/supabase/admin";

const webhookSchema = z.object({
  id: z.string().min(1).max(120),
  event: z.string(),
  payload: z.object({
    payment: z.object({
      entity: z.object({
        id: z.string().min(1).max(80),
        order_id: z.string().min(1).max(80),
        amount: z.number().int().positive(),
      }).optional(),
    }).optional(),
  }).optional(),
});

export async function POST(request: Request) {
  const signature = request.headers.get("x-razorpay-signature");
  if (!signature || !/^[a-f0-9]{64}$/i.test(signature)) {
    return Response.json({ error: "Invalid webhook signature." }, { status: 400 });
  }

  const rawBody = await request.text();
  if (rawBody.length > 64_000) {
    return Response.json({ error: "Webhook payload is too large." }, { status: 413 });
  }

  let expectedSignature: Buffer;
  try {
    const webhookSecret = getRazorpayWebhookSecret();
    expectedSignature = createHmac("sha256", webhookSecret).update(rawBody).digest();
  } catch {
    return Response.json({ error: "Webhook verification is not configured." }, { status: 503 });
  }

  const actualSignature = Buffer.from(signature, "hex");
  if (
    expectedSignature.length !== actualSignature.length ||
    !timingSafeEqual(expectedSignature, actualSignature)
  ) {
    return Response.json({ error: "Invalid webhook signature." }, { status: 400 });
  }

  let body: unknown;
  try {
    body = JSON.parse(rawBody);
  } catch {
    return Response.json({ error: "Invalid webhook payload." }, { status: 400 });
  }

  const parsed = webhookSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json({ error: "Invalid webhook payload." }, { status: 400 });
  }

  if (!["payment.captured", "payment.failed"].includes(parsed.data.event)) {
    return Response.json({ received: true, ignored: true });
  }

  const payment = parsed.data.payload?.payment?.entity;
  if (!payment) {
    return Response.json({ error: "Payment details are missing from the webhook." }, { status: 400 });
  }

  const admin = createAdminClient();
  const { error } = await admin.rpc("process_razorpay_webhook", {
    event_id: parsed.data.id,
    event_type: parsed.data.event,
    payment_id: payment.id,
    razorpay_order_id: payment.order_id,
    amount_paise: payment.amount,
  });

  if (error) {
    console.error("Razorpay webhook could not be applied to BookLoop.", error);
    return Response.json({ error: "Payment event could not be processed." }, { status: 500 });
  }

  return Response.json({ received: true });
}
