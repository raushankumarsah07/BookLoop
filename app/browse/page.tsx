import type { Metadata } from "next";
import { Suspense } from "react";
import { BookOpen, Search } from "lucide-react";
import Link from "next/link";

import { BookCard } from "@/components/books/book-card";
import { getPublicBooks, getSubjectCategories } from "@/lib/data/books";
import { bookFiltersSchema } from "@/lib/validations/books";

export const metadata: Metadata = {
  title: "Browse second-hand school books",
  description: "Search affordable second-hand school textbooks by class, board, subject, and condition.",
};

type BrowseParams = Promise<Record<string, string | string[] | undefined>>;

export default function BrowsePage({ searchParams }: { searchParams: BrowseParams }) {
  return (
    <main className="min-h-screen bg-[#f6f3eb] text-[#17231c]">
      <header className="border-b border-[#173c30]/10 bg-[#173c30] px-5 py-5 text-white sm:px-8">
        <div className="mx-auto flex max-w-[1320px] items-center justify-between gap-4">
          <Link className="inline-flex items-center gap-2 text-lg font-semibold" href="/">
            <BookOpen aria-hidden="true" size={20} /> BookLoop
          </Link>
          <div className="flex items-center gap-2">
            <Link className="rounded-full px-4 py-2 text-sm text-white/75 hover:text-white" href="/auth/sign-in">
              Sign in
            </Link>
            <Link className="rounded-full bg-[#d5e0bb] px-4 py-2 text-sm font-semibold text-[#173c30]" href="/auth/sign-up">
              Join BookLoop
            </Link>
          </div>
        </div>
      </header>
      <Suspense fallback={<BrowseLoading />}>
        <BrowseResults searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function BrowseResults({ searchParams }: { searchParams: BrowseParams }) {
  const raw = await searchParams;
  const first = (value: string | string[] | undefined) =>
    Array.isArray(value) ? value[0] : value;
  const parsedFilters = bookFiltersSchema.safeParse({
    search: first(raw.search),
    classLevel: first(raw.classLevel) ?? first(raw.class),
    board: first(raw.board),
    subject: first(raw.subject),
    city: first(raw.city),
    minPrice: first(raw.minPrice),
    maxPrice: first(raw.maxPrice),
    condition: first(raw.condition),
    sort: first(raw.sort),
  });
  const filters = parsedFilters.success ? parsedFilters.data : { sort: "recent" as const };
  const [listings, subjects] = await Promise.all([
    getPublicBooks(filters),
    getSubjectCategories(),
  ]);
  const hasFilters = Object.entries(filters).some(
    ([key, value]) => key !== "sort" && value !== undefined && value !== ""
  );

  return (
    <div className="mx-auto max-w-[1320px] px-5 py-10 sm:px-8 sm:py-14">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#71825c]">
            The BookLoop bookshelf
          </p>
          <h1 className="mt-3 text-4xl font-medium tracking-[-0.06em] text-[#173c30] sm:text-5xl">
            Find your next chapter.
          </h1>
          <p className="mt-3 max-w-xl text-sm leading-6 text-[#707b70]">
            School books, passed on with care. Search Classes 1–12, compare condition and save on every shelf.
          </p>
        </div>
        <Link className="rounded-full border border-[#173c30]/15 px-5 py-3 text-sm font-semibold text-[#173c30] transition hover:bg-white" href="/sell">
          Have a book to pass on?
        </Link>
      </div>

      <form className="mt-9 rounded-[1.7rem] border border-[#173c30]/10 bg-white/80 p-4 shadow-sm sm:p-5" method="get">
        {!parsedFilters.success && (
          <p aria-live="polite" className="mb-3 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900" role="alert">
            Some filters were invalid. Update them or clear the search to continue.
          </p>
        )}
        <label className="relative block">
          <Search aria-hidden="true" className="absolute left-4 top-1/2 -translate-y-1/2 text-[#738071]" size={17} />
          <input
            aria-label="Search book title, author, or subject"
            className="h-12 w-full rounded-full border border-[#173c30]/10 bg-[#fbfaf6] pl-11 pr-4 text-sm outline-none transition focus:border-[#52744f]"
            defaultValue={filters.search}
            name="search"
            placeholder="Search title, author or subject"
            type="search"
          />
        </label>
        <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-7">
          <select aria-label="Class" className="filter-field" defaultValue={filters.classLevel ?? ""} name="class">
            <option value="">All classes</option>
            {Array.from({ length: 12 }, (_, index) => (
              <option key={index + 1} value={index + 1}>Class {index + 1}</option>
            ))}
          </select>
          <select aria-label="Board" className="filter-field" defaultValue={filters.board ?? ""} name="board">
            <option value="">All boards</option>
            <option value="CBSE">CBSE</option>
            <option value="ICSE">ICSE</option>
            <option value="STATE">State Board</option>
          </select>
          <select aria-label="Subject" className="filter-field" defaultValue={filters.subject ?? ""} name="subject">
            <option value="">All subjects</option>
            {subjects.map(({ name }) => <option key={name} value={name}>{name}</option>)}
          </select>
          <select aria-label="Condition" className="filter-field" defaultValue={filters.condition ?? ""} name="condition">
            <option value="">Any condition</option>
            <option value="new_like">Like new</option>
            <option value="good">Good</option>
            <option value="fair">Fair</option>
          </select>
          <input aria-label="Minimum price in rupees" className="filter-field" defaultValue={filters.minPrice ?? ""} min="0" name="minPrice" placeholder="Min ₹" type="number" />
          <input aria-label="Maximum price in rupees" className="filter-field" defaultValue={filters.maxPrice ?? ""} min="0" name="maxPrice" placeholder="Max ₹" type="number" />
          <input aria-label="City or area" className="filter-field" defaultValue={filters.city ?? ""} name="city" placeholder="City" />
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <select aria-label="Sort books" className="filter-field min-w-48" defaultValue={filters.sort} name="sort">
            <option value="recent">Recently listed</option>
            <option value="price-low">Price: low to high</option>
            <option value="price-high">Price: high to low</option>
          </select>
          <div className="flex items-center gap-2">
            {hasFilters && (
              <Link className="px-3 py-2 text-sm font-medium text-[#718071] hover:text-[#173c30]" href="/browse">
                Clear filters
              </Link>
            )}
            <button className="min-h-11 rounded-full bg-[#173c30] px-6 text-sm font-semibold text-white transition hover:bg-[#285440]" type="submit">
              Search books
            </button>
          </div>
        </div>
      </form>

      <div className="mt-9 flex items-center justify-between">
        <p className="text-sm text-[#667366]">
          <span className="font-semibold text-[#173c30]">{listings.length}</span>{" "}
          {listings.length === 1 ? "book" : "books"} to explore
        </p>
        {hasFilters && (
          <p className="text-xs text-[#8a9389]">Showing books that match your filters</p>
        )}
      </div>

      {listings.length > 0 ? (
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {listings.map((listing) => <BookCard key={listing.book.id} listing={listing} />)}
        </div>
      ) : (
        <div className="mt-6 rounded-[1.7rem] border border-dashed border-[#173c30]/20 bg-white/60 px-6 py-16 text-center">
          <BookOpen aria-hidden="true" className="mx-auto text-[#8c9b82]" size={30} />
          <h2 className="mt-4 text-xl font-semibold text-[#173c30]">No books on this shelf yet.</h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[#718071]">
            Try a different class, subject, or price range. New books are added as students pass them on.
          </p>
          <Link className="mt-5 inline-flex rounded-full border border-[#173c30]/15 px-5 py-2.5 text-sm font-semibold text-[#173c30] hover:bg-white" href="/browse">
            See all books
          </Link>
        </div>
      )}
    </div>
  );
}

function BrowseLoading() {
  return (
    <div aria-busy="true" className="mx-auto max-w-[1320px] animate-pulse px-5 py-12 sm:px-8">
      <div className="h-10 w-80 max-w-full rounded bg-stone-200" />
      <div className="mt-8 h-36 rounded-[1.7rem] bg-white" />
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 8 }, (_, index) => <div className="h-80 rounded-3xl bg-white" key={index} />)}
      </div>
    </div>
  );
}
