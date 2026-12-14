import { z } from "zod";

export const checkoutAddressSchema = z.object({
  recipientName: z.string().trim().min(2).max(100),
  phone: z.string().trim().regex(/^\+[1-9]\d{7,14}$/, "Use international format, e.g. +919876543210."),
  line1: z.string().trim().min(4).max(160),
  line2: z.string().trim().max(160).optional().default(""),
  area: z.string().trim().min(2).max(80),
  city: z.string().trim().min(2).max(80),
  state: z.string().trim().min(2).max(80),
  postalCode: z.string().trim().regex(/^\d{6}$/, "Enter a 6-digit Indian PIN code."),
});

export const checkoutRequestSchema = z.union([
  z.object({ savedAddressId: z.uuid() }),
  z.object({ address: checkoutAddressSchema }),
]);

export const checkoutFormSchema = z
  .object({
    savedAddressId: z.string(),
    recipientName: z.string(),
    phone: z.string(),
    line1: z.string(),
    line2: z.string(),
    area: z.string(),
    city: z.string(),
    state: z.string(),
    postalCode: z.string(),
  })
  .superRefine((values, context) => {
    if (values.savedAddressId) {
      if (!z.uuid().safeParse(values.savedAddressId).success) {
        context.addIssue({
          code: "custom",
          message: "Choose a saved address or enter a new one.",
          path: ["savedAddressId"],
        });
      }
      return;
    }

    const addressResult = checkoutAddressSchema.safeParse(values);
    if (!addressResult.success) {
      for (const issue of addressResult.error.issues) {
        context.addIssue({ ...issue, path: issue.path });
      }
    }
  });

export const checkoutCancelSchema = z.object({
  orderId: z.uuid(),
});

export const checkoutVerificationSchema = z.object({
  razorpay_order_id: z.string().min(1).max(80),
  razorpay_payment_id: z.string().min(1).max(80),
  razorpay_signature: z.string().regex(/^[a-f0-9]{64}$/i),
});
