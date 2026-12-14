import Razorpay from "razorpay";
import { z } from "zod";

const credentialsSchema = z.object({
  keyId: z.string().min(1),
  keySecret: z.string().min(1),
});

const webhookSecretSchema = z.string().min(1);

export function getRazorpayCredentials() {
  const parsed = credentialsSchema.safeParse({
    keyId: process.env.RAZORPAY_KEY_ID,
    keySecret: process.env.RAZORPAY_KEY_SECRET,
  });

  if (!parsed.success) {
    throw new Error(
      "Razorpay is not configured. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET."
    );
  }

  return parsed.data;
}

export function getRazorpayWebhookSecret() {
  const parsed = webhookSecretSchema.safeParse(process.env.RAZORPAY_WEBHOOK_SECRET);
  if (!parsed.success) {
    throw new Error("Razorpay webhook verification is not configured. Set RAZORPAY_WEBHOOK_SECRET.");
  }
  return parsed.data;
}

export function createRazorpayClient() {
  const { keyId, keySecret } = getRazorpayCredentials();
  return new Razorpay({ key_id: keyId, key_secret: keySecret });
}
