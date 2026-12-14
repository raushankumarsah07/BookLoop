import { createRazorpayClient, getRazorpayCredentials } from "@/lib/payments/razorpay";
import { createClient } from "@/lib/supabase/server";
import { checkoutRequestSchema } from "@/lib/validations/checkout";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Enter a valid delivery address." }, { status: 400 });
  }

  const parsed = checkoutRequestSchema.safeParse(body);
  if (!parsed.success) {
    const message = parsed.error.issues[0]?.message ?? "Check your delivery address.";
    return Response.json({ error: message }, { status: 400 });
  }

  let razorpay;
  let razorpayKeyId: string;
  try {
    const config = getRazorpayCredentials();
    razorpayKeyId = config.keyId;
    razorpay = createRazorpayClient();
  } catch {
    return Response.json({ error: "Online checkout is not configured yet. Please try again later." }, { status: 503 });
  }

  const supabase = await createClient({ writeCookies: true });
  const { data: auth, error: authError } = await supabase.auth.getClaims();
  if (authError) {
    return Response.json({ error: "Unable to verify your sign-in. Please sign in again." }, { status: 401 });
  }
  const userId = auth?.claims?.sub;
  if (!userId) {
    return Response.json({ error: "Sign in before checkout." }, { status: 401 });
  }

  let savedAddressId: string;
  let deliveryAddress: { recipientName: string; phone: string };
  if ("savedAddressId" in parsed.data) {
    const { data: address, error } = await supabase
      .from("addresses")
      .select("id,recipient_name,phone")
      .eq("user_id", userId)
      .eq("id", parsed.data.savedAddressId)
      .maybeSingle();
    if (error || !address) {
      return Response.json({ error: "Choose a delivery address saved to your account." }, { status: 400 });
    }
    savedAddressId = address.id;
    deliveryAddress = { recipientName: address.recipient_name, phone: address.phone };
  } else {
    const address = parsed.data.address;
    const { data: savedAddress, error: addressError } = await supabase
      .from("addresses")
      .insert({
        user_id: userId,
        label: "Delivery",
        recipient_name: address.recipientName,
        phone: address.phone,
        line1: address.line1,
        line2: address.line2 || null,
        area: address.area,
        city: address.city,
        state: address.state,
        postal_code: address.postalCode,
        is_default: false,
      })
      .select("id")
      .single();

    if (addressError) {
      return Response.json({ error: "We could not save this delivery address. Please try again." }, { status: 400 });
    }
    savedAddressId = savedAddress.id;
    deliveryAddress = { recipientName: address.recipientName, phone: address.phone };
  }

  const { data: createdOrder, error: orderError } = await supabase
    .rpc("create_checkout_order", { target_address_id: savedAddressId })
    .single();

  if (orderError || !createdOrder) {
    return Response.json(
      { error: orderError?.message ?? "Your order could not be created. Please review your cart." },
      { status: 409 }
    );
  }

  let gatewayOrder;
  try {
    gatewayOrder = await razorpay.orders.create({
      amount: createdOrder.amount_paise,
      currency: "INR",
      receipt: createdOrder.order_id,
      notes: { bookloop_order_id: createdOrder.order_id },
    });
  } catch (error) {
    const { error: cancelError } = await supabase.rpc("cancel_checkout_order", {
      target_order_id: createdOrder.order_id,
    });
    if (cancelError) {
      console.error("Could not release a BookLoop reservation after Razorpay order creation failed.", cancelError);
    }
    console.error("Razorpay order creation failed.", error);
    return Response.json(
      { error: "The payment provider could not start checkout. Please try again." },
      { status: 502 }
    );
  }

  const { error: attachError } = await supabase.rpc("attach_razorpay_order", {
    target_order_id: createdOrder.order_id,
    target_razorpay_order_id: gatewayOrder.id,
  });
  if (attachError) {
    const { error: cancelError } = await supabase.rpc("cancel_checkout_order", {
      target_order_id: createdOrder.order_id,
    });
    if (cancelError) {
      console.error("Could not release a BookLoop reservation after order attachment failed.", cancelError);
    }
    console.error("Could not attach the Razorpay order to BookLoop.", attachError);
    return Response.json({ error: "Checkout could not be prepared. Please try again." }, { status: 500 });
  }

  return Response.json({
    orderId: createdOrder.order_id,
    razorpayOrderId: gatewayOrder.id,
    keyId: razorpayKeyId,
    amountPaise: createdOrder.amount_paise,
    recipientName: deliveryAddress.recipientName,
    phone: deliveryAddress.phone,
  });
}
