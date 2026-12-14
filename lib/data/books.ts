import { demoBooks } from "@/lib/data/demo-books";
import { hasSupabasePublicEnv } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import type { BookRow, CategoryRow } from "@/types/database";
import type { BookFilters } from "@/lib/validations/books";

export type BookListing = {
  book: BookRow;
  coverUrl: string | null;
  photoUrls: string[];
};

const defaultSubjects = [
  "Biology",
  "Chemistry",
  "English",
  "Hindi",
  "Mathematics",
  "Physics",
  "Science",
  "Social Science",
];

export async function getPublicBooks(filters: BookFilters = { sort: "recent" }) {
  if (!hasSupabasePublicEnv()) {
    return filterDemoBooks(filters).map((book) => ({
      book,
      coverUrl: null,
      photoUrls: [],
    }));
  }

  const supabase = await createClient();
  let query = supabase
    .from("books")
    .select("*")
    .eq("status", "approved")
    .eq("is_available", true);

  if (filters.search) {
    query = query.textSearch("search_vector", filters.search, {
      config: "english",
      type: "websearch",
    });
  }
  if (filters.classLevel) query = query.eq("class_level", Number(filters.classLevel));
  if (filters.board) query = query.eq("board", filters.board);
  if (filters.subject) query = query.ilike("subject", filters.subject);
  if (filters.city) query = query.ilike("city", `%${filters.city}%`);
  if (filters.condition) query = query.eq("condition", filters.condition);
  if (filters.minPrice !== undefined) query = query.gte("price_paise", filters.minPrice * 100);
  if (filters.maxPrice !== undefined) query = query.lte("price_paise", filters.maxPrice * 100);

  if (filters.sort === "price-low") {
    query = query.order("price_paise", { ascending: true });
  } else if (filters.sort === "price-high") {
    query = query.order("price_paise", { ascending: false });
  } else {
    query = query.order("created_at", { ascending: false });
  }

  const { data: books, error } = await query.limit(60);
  if (error) {
    throw new Error(`Unable to load books: ${error.message}`);
  }

  return getBookListings(supabase, books);
}

export async function getPublicBookById(bookId: string): Promise<BookListing | null> {
  if (!hasSupabasePublicEnv()) {
    const book = demoBooks.find((candidate) => candidate.id === bookId);
    return book ? { book, coverUrl: null, photoUrls: [] } : null;
  }

  const supabase = await createClient();
  const { data: book, error } = await supabase
    .from("books")
    .select("*")
    .eq("id", bookId)
    .eq("status", "approved")
    .eq("is_available", true)
    .maybeSingle();

  if (error) {
    throw new Error(`Unable to load this book: ${error.message}`);
  }
  if (!book) return null;

  const [listing] = await getBookListings(supabase, [book]);
  return listing ?? null;
}

export async function getSubjectCategories(): Promise<CategoryRow[]> {
  if (!hasSupabasePublicEnv()) {
    return defaultSubjects.map((name, index) => ({
      id: `demo-subject-${index}`,
      type: "subject",
      name,
      parent_id: null,
      created_at: "",
    }));
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("categories")
    .select("*")
    .eq("type", "subject")
    .order("name");

  if (error) {
    throw new Error(`Unable to load book subjects: ${error.message}`);
  }

  return data;
}

export async function getSellerPublicProfile(sellerId: string) {
  if (!hasSupabasePublicEnv()) {
    return {
      id: sellerId,
      display_name: "BookLoop reader",
      avatar_url: null,
      review_count: 0,
      average_rating: null,
    };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("seller_public_profiles")
    .select("*")
    .eq("id", sellerId)
    .maybeSingle();

  if (error) {
    throw new Error(`Unable to load seller information: ${error.message}`);
  }
  return data;
}

function filterDemoBooks(filters: BookFilters) {
  return demoBooks
    .filter((book) => !filters.search || `${book.title} ${book.author} ${book.subject}`.toLowerCase().includes(filters.search.toLowerCase()))
    .filter((book) => !filters.classLevel || book.class_level === Number(filters.classLevel))
    .filter((book) => !filters.board || book.board === filters.board)
    .filter((book) => !filters.subject || book.subject.toLowerCase() === filters.subject.toLowerCase())
    .filter((book) => !filters.city || book.city.toLowerCase().includes(filters.city.toLowerCase()))
    .filter((book) => !filters.condition || book.condition === filters.condition)
    .filter((book) => filters.minPrice === undefined || book.price_paise >= filters.minPrice * 100)
    .filter((book) => filters.maxPrice === undefined || book.price_paise <= filters.maxPrice * 100)
    .sort((first, second) =>
      filters.sort === "price-low"
        ? first.price_paise - second.price_paise
        : filters.sort === "price-high"
          ? second.price_paise - first.price_paise
          : second.created_at.localeCompare(first.created_at)
    );
}

async function getBookListings(
  supabase: Awaited<ReturnType<typeof createClient>>,
  books: BookRow[]
): Promise<BookListing[]> {
  if (books.length === 0) return [];

  const { data: images, error } = await supabase
    .from("book_images")
    .select("book_id,storage_path,sort_order")
    .in("book_id", books.map((book) => book.id))
    .order("sort_order");

  if (error) {
    throw new Error(`Unable to load book photos: ${error.message}`);
  }

  const imagesByBook = new Map<string, string[]>();
  for (const image of images) {
    const bookImages = imagesByBook.get(image.book_id) ?? [];
    bookImages.push(image.storage_path);
    imagesByBook.set(image.book_id, bookImages);
  }

  return books.map((book) => {
    const photoUrls = (imagesByBook.get(book.id) ?? []).map(
      (storagePath) =>
        supabase.storage.from("book-images").getPublicUrl(storagePath).data.publicUrl
    );
    return { book, coverUrl: photoUrls[0] ?? null, photoUrls };
  });
}
