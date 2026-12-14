"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { createClient } from "@/lib/supabase/server";

const bookIdSchema = z.uuid();

export type BookActionResult = {
  ok: boolean;
  message: string;
  saved?: boolean;
};

export async function toggleWishlist(bookId: string): Promise<BookActionResult> {
  const parsedId = bookIdSchema.safeParse(bookId);
  if (!parsedId.success) {
    return { ok: false, message: "That book could not be found." };
  }

  const supabase = await createClient({ writeCookies: true });
  const { data: claims, error: authError } = await supabase.auth.getClaims();
  if (authError) {
    throw new Error(`Unable to verify your BookLoop session: ${authError.message}`);
  }
  const userId = claims?.claims?.sub;
  if (!userId) {
    return { ok: false, message: "Sign in to save books to your wishlist." };
  }

  const { data: existing, error: lookupError } = await supabase
    .from("wishlist")
    .select("book_id")
    .eq("user_id", userId)
    .eq("book_id", parsedId.data)
    .maybeSingle();

  if (lookupError) {
    throw new Error(`Unable to check your wishlist: ${lookupError.message}`);
  }

  if (existing) {
    const { error } = await supabase
      .from("wishlist")
      .delete()
      .eq("user_id", userId)
      .eq("book_id", parsedId.data);
    if (error) {
      throw new Error(`Unable to remove the book from your wishlist: ${error.message}`);
    }
    revalidatePath("/wishlist");
    return { ok: true, saved: false, message: "Removed from your wishlist." };
  }

  const { error } = await supabase
    .from("wishlist")
    .insert({ user_id: userId, book_id: parsedId.data });
  if (error) {
    throw new Error(`Unable to save the book to your wishlist: ${error.message}`);
  }

  revalidatePath("/wishlist");
  return { ok: true, saved: true, message: "Saved to your wishlist." };
}

export async function addBookToCart(bookId: string): Promise<BookActionResult> {
  const parsedId = bookIdSchema.safeParse(bookId);
  if (!parsedId.success) {
    return { ok: false, message: "That book could not be found." };
  }

  const supabase = await createClient({ writeCookies: true });
  const { data: claims, error: authError } = await supabase.auth.getClaims();
  if (authError) {
    throw new Error(`Unable to verify your BookLoop session: ${authError.message}`);
  }
  const userId = claims?.claims?.sub;
  if (!userId) {
    return { ok: false, message: "Sign in to add a book to your cart." };
  }

  const { error } = await supabase
    .from("cart_items")
    .insert({ user_id: userId, book_id: parsedId.data });
  if (error && error.code !== "23505") {
    throw new Error(`Unable to add this book to your cart: ${error.message}`);
  }

  revalidatePath("/cart");
  return { ok: true, message: error ? "This book is already in your cart." : "Added to your cart." };
}

export async function removeBookFromCart(bookId: string): Promise<BookActionResult> {
  const parsedId = bookIdSchema.safeParse(bookId);
  if (!parsedId.success) {
    return { ok: false, message: "That book could not be found." };
  }

  const supabase = await createClient({ writeCookies: true });
  const { data: claims, error: authError } = await supabase.auth.getClaims();
  if (authError) {
    throw new Error(`Unable to verify your BookLoop session: ${authError.message}`);
  }
  const userId = claims?.claims?.sub;
  if (!userId) {
    return { ok: false, message: "Sign in to manage your cart." };
  }

  const { error } = await supabase
    .from("cart_items")
    .delete()
    .eq("user_id", userId)
    .eq("book_id", parsedId.data);
  if (error) {
    throw new Error(`Unable to remove this book from your cart: ${error.message}`);
  }

  revalidatePath("/cart");
  return { ok: true, message: "Removed from your cart." };
}
