"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";

import { createClient } from "@/lib/supabase/server";
import { listingFormSchema } from "@/lib/validations/books";

const allowedImageTypes = new Set(["image/jpeg", "image/png", "image/webp"]);
const maxImageBytes = 5 * 1024 * 1024;

export type SellerActionResult = {
  ok: boolean;
  message: string;
  bookId?: string;
};

export async function enableSellerRole(): Promise<SellerActionResult> {
  const supabase = await createClient({ writeCookies: true });
  const { data, error: authError } = await supabase.auth.getClaims();
  if (authError) {
    throw new Error(`Unable to verify your BookLoop session: ${authError.message}`);
  }
  const userId = data?.claims?.sub;
  if (!userId) {
    return { ok: false, message: "Sign in before starting to sell." };
  }

  const { error } = await supabase
    .from("user_roles")
    .insert({ user_id: userId, role: "seller" });
  if (error && error.code !== "23505") {
    throw new Error(`Unable to enable seller access: ${error.message}`);
  }

  revalidatePath("/sell");
  return { ok: true, message: "Seller access is ready." };
}

export async function deleteBookListing(bookId: string): Promise<SellerActionResult> {
  const parsedId = z.uuid().safeParse(bookId);
  if (!parsedId.success) {
    return { ok: false, message: "That listing could not be found." };
  }

  const supabase = await createClient({ writeCookies: true });
  const { data: auth, error: authError } = await supabase.auth.getClaims();
  if (authError) {
    throw new Error(`Unable to verify your BookLoop session: ${authError.message}`);
  }
  const userId = auth?.claims?.sub;
  if (!userId) {
    return { ok: false, message: "Sign in before managing your listings." };
  }

  const { data: images, error: imagesError } = await supabase
    .from("book_images")
    .select("storage_path")
    .eq("book_id", parsedId.data);
  if (imagesError) {
    throw new Error(`Unable to load listing photos: ${imagesError.message}`);
  }

  const { data: deleted, error: deleteError } = await supabase
    .from("books")
    .delete()
    .eq("id", parsedId.data)
    .eq("seller_id", userId)
    .in("status", ["pending", "rejected"])
    .select("id")
    .maybeSingle();

  if (deleteError) {
    throw new Error(`Unable to remove this listing: ${deleteError.message}`);
  }
  if (!deleted) {
    return { ok: false, message: "Only your pending or rejected listings can be removed." };
  }

  const paths = images.map(({ storage_path }) => storage_path);
  if (paths.length > 0) {
    const { error: storageError } = await supabase.storage.from("book-images").remove(paths);
    if (storageError) {
      revalidatePath("/sell");
      return {
        ok: false,
        message: `The listing was removed, but some stored photos need cleanup: ${storageError.message}`,
      };
    }
  }

  revalidatePath("/sell");
  return { ok: true, message: "Listing removed." };
}

export async function submitBookListing(formData: FormData): Promise<SellerActionResult> {
  const parsed = listingFormSchema.safeParse(Object.fromEntries(formData.entries()));
  if (!parsed.success) {
    return { ok: false, message: "Check the listing details and try again." };
  }

  const files = formData
    .getAll("photos")
    .filter((value): value is File => value instanceof File && value.size > 0);

  if (files.length < 1 || files.length > 5) {
    return { ok: false, message: "Add between one and five book photos." };
  }
  if (files.some((file) => !allowedImageTypes.has(file.type) || file.size > maxImageBytes)) {
    return {
      ok: false,
      message: "Photos must be JPG, PNG, or WebP files no larger than 5 MB each.",
    };
  }

  const supabase = await createClient({ writeCookies: true });
  const { data: claims, error: authError } = await supabase.auth.getClaims();
  if (authError) {
    throw new Error(`Unable to verify your BookLoop session: ${authError.message}`);
  }
  const userId = claims?.claims?.sub;
  if (!userId) {
    return { ok: false, message: "Sign in before submitting a listing." };
  }

  const { data: sellerRole, error: roleLookupError } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", userId)
    .eq("role", "seller")
    .maybeSingle();
  if (roleLookupError) {
    throw new Error(`Unable to verify seller access: ${roleLookupError.message}`);
  }
  if (!sellerRole) {
    const { error } = await supabase
      .from("user_roles")
      .insert({ user_id: userId, role: "seller" });
    if (error) {
      throw new Error(`Unable to enable seller access: ${error.message}`);
    }
  }

  const paths: string[] = [];
  for (const [index, file] of files.entries()) {
    const extension = file.type === "image/jpeg" ? "jpg" : file.type.split("/")[1];
    const path = `${userId}/${randomUUID()}.${extension}`;
    const { error } = await supabase.storage
      .from("book-images")
      .upload(path, file, { contentType: file.type, upsert: false });

    if (error) {
      const cleanupError = await removeUploadedPhotos(supabase, paths);
      return {
        ok: false,
        message: cleanupError
          ? `Photo ${index + 1} could not be uploaded, and earlier uploads need cleanup: ${cleanupError}`
          : `Photo ${index + 1} could not be uploaded: ${error.message}`,
      };
    }
    paths.push(path);
  }

  const values = parsed.data;
  const listing = {
    title: values.title,
    author: values.author,
    subject: values.subject,
    class_level: Number(values.classLevel),
    board: values.board,
    state_board_name: values.stateBoardName,
    edition: values.edition,
    condition: values.condition,
    mrp_paise: Number(values.mrpRupees) * 100,
    price_paise: Number(values.priceRupees) * 100,
    description: values.description,
    pickup_address: {
      recipient_name: values.recipientName,
      phone: values.phone,
      line1: values.line1,
      line2: values.line2,
      area: values.area,
      city: values.city,
      state: values.state,
      postal_code: values.postalCode,
    },
  };

  const { data: bookId, error: submitError } = await supabase.rpc(
    "submit_book_listing",
    { listing, image_paths: paths }
  );
  if (submitError) {
    const cleanupError = await removeUploadedPhotos(supabase, paths);
    return {
      ok: false,
      message: cleanupError
        ? `The listing was not saved and photo cleanup failed: ${cleanupError}`
        : `The listing was not saved: ${submitError.message}`,
    };
  }

  revalidatePath("/sell");
  revalidatePath("/browse");
  return { ok: true, bookId, message: "Your listing is submitted and waiting for approval." };
}

async function removeUploadedPhotos(
  supabase: Awaited<ReturnType<typeof createClient>>,
  paths: string[]
) {
  if (paths.length === 0) return null;
  const { error } = await supabase.storage.from("book-images").remove(paths);
  return error?.message ?? null;
}
