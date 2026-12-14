import {
  ArrowRight,
  BookOpen,
  CircleHelp,
  Leaf,
  PackageCheck,
  Quote,
  Recycle,
  ShieldCheck,
  Sparkles,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";

import { LandingHeader } from "@/components/landing/landing-header";
import { LandingHero } from "@/components/landing/landing-hero";
import { SpotlightCard } from "@/components/ui/spotlight-card";

const featuredBooks = [
  {
    title: "Mathematics",
    author: "R. D. Sharma",
    className: "Class 8 · CBSE",
    price: 220,
    mrp: 450,
    condition: "Good",
    cover: "from-[#d8dfbe] via-[#879c75] to-[#526c58]",
    coverText: "text-[#183b2d]",
    motif: "∞",
  },
  {
    title: "Science",
    author: "NCERT",
    className: "Class 7 · CBSE",
    price: 140,
    mrp: 320,
    condition: "Fair",
    cover: "from-[#e8bd8d] via-[#d4875d] to-[#8c4c3e]",
    coverText: "text-[#4d2924]",
    motif: "✳",
  },
  {
    title: "Honeycomb",
    author: "NCERT",
    className: "Class 6 · CBSE",
    price: 150,
    mrp: 240,
    condition: "Like new",
    cover: "from-[#d9dfd4] via-[#98a9a0] to-[#536e69]",
    coverText: "text-[#183b38]",
    motif: "✳",
  },
];

const howItWorks = [
  {
    number: "01",
    title: "Find the right book",
    copy: "Search by class, board, and subject. See honest condition notes before you decide.",
    icon: BookOpen,
  },
  {
    number: "02",
    title: "Pay a little less",
    copy: "Choose a pre-loved copy, check out securely, and keep more in your school budget.",
    icon: Wallet,
  },
  {
    number: "03",
    title: "Get it at your door",
    copy: "A delivery partner picks up from the seller and brings your next chapter to you.",
    icon: PackageCheck,
  },
];

const reasons = [
  {
    icon: Sparkles,
    title: "More learning, less spend",
    copy: "Quality school books at prices that leave room for everything else a student needs.",
    color: "bg-[#f3dfb9]",
  },
  {
    icon: Recycle,
    title: "A kinder kind of new",
    copy: "Each book finds another reader, saving paper and keeping a good story in circulation.",
    color: "bg-[#dce4c8]",
  },
  {
    icon: Leaf,
    title: "Learning goes further",
    copy: "A simple hand-me-down can make a real difference to a student's school year.",
    color: "bg-[#efd5c6]",
  },
];

const classes = Array.from({ length: 12 }, (_, index) => index + 1);

const faqs = [
  {
    question: "Are the books new or used?",
    answer:
      "BookLoop is for second-hand school books only. Sellers describe each copy as New-like, Good, or Fair so you can choose what suits you.",
  },
  {
    question: "Which classes and boards can I browse?",
    answer:
      "We are building for Classes 1–12, with CBSE, ICSE, and State Board books. Browse by class, board, and subject to find a match.",
  },
  {
    question: "How do I sell a book?",
    answer:
      "Create a seller account, add the book details and a few clear photos, then submit it for a quick approval. Once it sells, we arrange pickup and record your payout.",
  },
  {
    question: "What if the condition is not as described?",
    answer:
      "BookLoop is designed around clear condition notes and verified order tracking. Contact support from your order if a book arrives differently than described.",
  },
];

export function LandingPage() {
  return (
    <main>
      <div className="relative">
        <LandingHeader />
        <LandingHero />
      </div>

      <section className="border-b border-[var(--line)] bg-[#f6f3eb] px-5 py-5 sm:px-8">
        <div className="mx-auto flex max-w-[1320px] flex-wrap items-center justify-between gap-4">
          <p className="text-sm text-[#4c5c50]">
            <span className="font-semibold text-[#173c30]">Not a bookstore.</span>{" "}
            A better way to pass school books around.
          </p>
          <div className="flex items-center gap-2 text-xs font-medium text-[#667366]">
            <ShieldCheck aria-hidden="true" size={16} />
            Student-first. Seller-checked. Always second-hand.
          </div>
        </div>
      </section>

      <section
        className="px-5 py-24 sm:px-8 sm:py-32"
        id="how-it-works"
      >
        <div className="mx-auto max-w-[1320px]">
          <SectionHeading
            eyebrow="A simple little loop"
            title="Good books find their next reader."
            description="One easy place to find affordable school books, and give the ones you have another life."
          />
          <div className="mt-14 grid gap-5 md:grid-cols-3">
            {howItWorks.map(({ number, title, copy, icon: Icon }) => (
              <SpotlightCard
                className="rounded-[1.7rem] border border-[#213e2f]/10 bg-white/70 p-6 transition duration-300 hover:-translate-y-1 hover:shadow-[0_25px_60px_-40px_rgba(27,54,38,.4)] sm:p-8"
                key={number}
              >
                <div className="flex items-start justify-between">
                  <span className="grid h-12 w-12 place-items-center rounded-2xl bg-[#e8eddd] text-[#315542]">
                    <Icon aria-hidden="true" size={21} strokeWidth={1.7} />
                  </span>
                  <span className="font-serif text-4xl italic text-[#d7dfca]">{number}</span>
                </div>
                <h3 className="mt-8 text-xl font-semibold tracking-tight text-[#1a2e22]">
                  {title}
                </h3>
                <p className="mt-3 text-sm leading-6 text-[#68746a]">{copy}</p>
              </SpotlightCard>
            ))}
          </div>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3 text-sm text-[#68746a]">
            <Link className="rounded-full border border-[#173c30]/15 px-5 py-3 font-semibold text-[#173c30] transition hover:bg-white" href="/browse">
              Browse as a buyer <ArrowRight aria-hidden="true" className="ml-1 inline" size={15} />
            </Link>
            <Link className="rounded-full border border-[#173c30]/15 px-5 py-3 font-semibold text-[#173c30] transition hover:bg-white" href="/auth/sign-up?role=seller">
              Start selling <ArrowRight aria-hidden="true" className="ml-1 inline" size={15} />
            </Link>
          </div>
        </div>
      </section>

      <section className="bg-[#e9ede2] px-5 py-20 sm:px-8 sm:py-28" id="our-impact">
        <div className="mx-auto grid max-w-[1320px] gap-12 lg:grid-cols-[0.86fr_1.14fr] lg:items-center">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#71825c]">
              The best kind of hand-me-down
            </p>
            <h2 className="mt-4 max-w-xl text-4xl font-medium leading-[1.06] tracking-[-0.06em] text-[#173c30] sm:text-6xl">
              Learning should never feel out of reach.
            </h2>
            <p className="mt-6 max-w-lg text-base leading-7 text-[#59695d]">
              School changes every year. A good textbook doesn&apos;t have to be
              brand new to make a difference. BookLoop makes it easier for one
              family to save, one student to earn, and one book to keep going.
            </p>
            <Link className="mt-7 inline-flex items-center gap-2 text-sm font-semibold text-[#173c30] hover:underline" href="/browse">
              Find a book to keep learning <ArrowRight aria-hidden="true" size={16} />
            </Link>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <SpotlightCard className="rounded-[1.8rem] border border-white/80 bg-white/75 p-7 sm:col-span-2 sm:p-9">
              <div className="flex items-center justify-between gap-6">
                <div>
                  <p className="text-sm font-medium text-[#526254]">A book has more than one life</p>
                  <p className="mt-4 font-serif text-6xl italic leading-none tracking-tight text-[#173c30] sm:text-8xl">
                    2×
                  </p>
                  <p className="mt-3 max-w-xs text-sm leading-6 text-[#758075]">
                    The next student gets a little more room to learn, without paying full price.
                  </p>
                </div>
                <div className="hidden h-36 w-36 rotate-[-12deg] items-center justify-center rounded-[2rem] bg-gradient-to-br from-[#d6dfbb] to-[#8fa17b] shadow-xl shadow-[#546d4b]/20 sm:flex">
                  <BookOpen aria-hidden="true" className="text-[#244533]" size={46} strokeWidth={1.3} />
                </div>
              </div>
            </SpotlightCard>
            <ImpactMiniCard icon={Leaf} value="Less waste" label="More use from every printed page" />
            <ImpactMiniCard icon={Wallet} value="More savings" label="A smaller price for a school year" />
          </div>
        </div>
      </section>

      <section className="px-5 py-24 sm:px-8 sm:py-28" id="why-second-hand">
        <div className="mx-auto max-w-[1320px]">
          <SectionHeading
            eyebrow="A little goes a long way"
            title="Why second-hand just makes sense."
            description="A textbook is still full of ideas, even after its first reader has turned the last page."
          />
          <div className="mt-12 grid gap-4 md:grid-cols-3">
            {reasons.map(({ icon: Icon, title, copy, color }) => (
              <SpotlightCard
                className={`rounded-[1.7rem] border border-[#213e2f]/10 ${color} p-6 sm:p-8`}
                key={title}
              >
                <Icon aria-hidden="true" className="text-[#315542]" size={23} strokeWidth={1.7} />
                <h3 className="mt-8 text-xl font-semibold text-[#21372a]">{title}</h3>
                <p className="mt-3 text-sm leading-6 text-[#68746a]">{copy}</p>
              </SpotlightCard>
            ))}
          </div>
        </div>
      </section>

      <section className="px-5 py-24 sm:px-8 sm:py-32">
        <div className="mx-auto max-w-[1320px]">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <SectionHeading
              eyebrow="The latest shelf"
              title="Good books, ready for a new desk."
              description="A few reader favourites to start your search."
            />
            <Link className="mb-1 inline-flex items-center gap-2 text-sm font-semibold text-[#173c30] hover:underline" href="/browse">
              See all books <ArrowRight aria-hidden="true" size={16} />
            </Link>
          </div>
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {featuredBooks.map((book) => (
              <article
                className="group overflow-hidden rounded-[1.7rem] border border-[#213e2f]/10 bg-white/75 transition duration-300 hover:-translate-y-1 hover:shadow-[0_26px_70px_-42px_rgba(27,54,38,.45)]"
                key={book.title}
              >
                <Link
                  aria-label={`${book.title}, ${book.className}; browse books`}
                  className="block p-4"
                  href={`/browse?search=${encodeURIComponent(book.title)}`}
                >
                  <div className={`relative flex aspect-[1.4/1] overflow-hidden rounded-[1.25rem] bg-gradient-to-br ${book.cover} p-6`}>
                    <div className="absolute right-6 top-1 text-[104px] leading-none opacity-20 transition duration-500 group-hover:rotate-12 group-hover:scale-110">
                      {book.motif}
                    </div>
                    <div className="relative flex w-full flex-col justify-between">
                      <div className="flex items-center justify-between">
                        <span className={`text-[9px] font-semibold uppercase tracking-[0.2em] ${book.coverText}`}>
                          BookLoop edition
                        </span>
                        <span className="rounded-full bg-white/35 px-2.5 py-1 text-[10px] font-medium text-[#253b2d] backdrop-blur">
                          {book.condition}
                        </span>
                      </div>
                      <div>
                        <p className={`font-serif text-3xl italic leading-tight ${book.coverText}`}>
                          {book.title}
                        </p>
                        <p className={`mt-1 text-xs ${book.coverText} opacity-75`}>{book.author}</p>
                      </div>
                    </div>
                    <div className="absolute inset-y-4 left-4 w-px bg-white/25" />
                  </div>
                  <div className="flex items-end justify-between gap-4 px-2 pb-2 pt-5">
                    <div>
                      <p className="text-xs font-medium text-[#788276]">{book.className}</p>
                      <h3 className="mt-1 font-semibold text-[#23372a]">{book.title}</h3>
                      <p className="mt-1 text-xs text-[#8a9389]">by {book.author}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-lg font-semibold text-[#173c30]">₹{book.price}</p>
                      <p className="text-xs text-[#969e93] line-through">₹{book.mrp}</p>
                    </div>
                  </div>
                  <div className="mt-3 flex items-center justify-between border-t border-[#213e2f]/8 px-2 pt-3 text-xs">
                    <span className="rounded-full bg-[#edf1e6] px-3 py-1.5 font-medium text-[#58704f]">
                      Save {Math.round((1 - book.price / book.mrp) * 100)}%
                    </span>
                    <span className="inline-flex items-center gap-1 font-semibold text-[#55724e] transition group-hover:gap-2">
                      View book <ArrowRight aria-hidden="true" size={14} />
                    </span>
                  </div>
                </Link>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-[#173c30] px-5 py-20 text-white sm:px-8 sm:py-24">
        <div className="mx-auto grid max-w-[1320px] gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#c0d0a0]">
              Find your next chapter
            </p>
            <h2 className="mt-4 text-4xl font-medium tracking-[-0.06em] sm:text-5xl">
              One class at a time.
            </h2>
            <p className="mt-4 max-w-md text-sm leading-6 text-white/65">
              Start with your class, then narrow it down by board and subject.
              Simple, just like finding a book should be.
            </p>
          </div>
          <div className="grid grid-cols-4 gap-2.5 sm:grid-cols-6 lg:grid-cols-6">
            {classes.map((classNumber) => (
              <Link
                className="group flex aspect-square flex-col items-center justify-center rounded-2xl border border-white/12 bg-white/[0.05] transition hover:-translate-y-1 hover:border-[#d5e0bb]/60 hover:bg-[#d5e0bb] hover:text-[#173c30]"
                href={`/browse?class=${classNumber}`}
                key={classNumber}
              >
                <span className="text-[9px] uppercase tracking-[0.14em] text-white/50 transition group-hover:text-[#426047]">
                  Class
                </span>
                <span className="mt-0.5 font-serif text-2xl italic">{classNumber}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="px-5 py-24 sm:px-8 sm:py-32">
        <div className="mx-auto max-w-[1320px]">
          <div className="grid gap-10 border-b border-[var(--line)] pb-12 sm:grid-cols-3">
            <Stat value="1–12" label="School classes in the loop" />
            <Stat value="3" label="Board families to get you started" />
            <Stat value="∞" label="Chapters a book can have" />
          </div>
          <div className="mt-16 grid gap-8 lg:grid-cols-[0.7fr_1.3fr] lg:items-end">
            <SectionHeading
              eyebrow="Notes from the next reader"
              title="Little things. A big difference."
              description="A book passed on can change the whole feeling of a school year."
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <Testimonial
                quote="I found the full set for less than what one new guide would have cost. The books were exactly as described."
                name="Aarav, Class 9"
                detail="Buyer"
                color="bg-[#e8eddd]"
              />
              <Testimonial
                quote="We cleared the shelf after exams, and the books are going to another student. It just feels right."
                name="Meera, parent"
                detail="Seller"
                color="bg-[#f0dfd1]"
              />
            </div>
          </div>
        </div>
      </section>

      <section className="bg-[#e9ede2] px-5 py-20 sm:px-8 sm:py-24">
        <div className="mx-auto grid max-w-[1320px] gap-10 lg:grid-cols-[0.72fr_1.28fr]">
          <div>
            <div className="grid h-12 w-12 place-items-center rounded-2xl bg-white text-[#315542]">
              <CircleHelp aria-hidden="true" size={22} />
            </div>
            <p className="mt-5 text-xs font-semibold uppercase tracking-[0.2em] text-[#71825c]">
              A few good questions
            </p>
            <h2 className="mt-3 text-4xl font-medium tracking-[-0.06em] text-[#173c30]">
              Before you turn the page.
            </h2>
          </div>
          <div className="divide-y divide-[#173c30]/12">
            {faqs.map(({ question, answer }) => (
              <details className="group py-5 first:pt-0" key={question}>
                <summary className="flex cursor-pointer list-none items-center justify-between gap-5 text-base font-semibold text-[#21372a] marker:hidden">
                  {question}
                  <span aria-hidden="true" className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-[#173c30]/15 text-[#55724e] transition group-open:rotate-45">
                    +
                  </span>
                </summary>
                <p className="max-w-2xl pt-4 pr-12 text-sm leading-6 text-[#68766a]">
                  {answer}
                </p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="px-5 py-20 sm:px-8 sm:py-28">
        <div className="grain relative mx-auto max-w-[1320px] overflow-hidden rounded-[2rem] bg-[#d7e0c3] px-7 py-12 sm:px-12 sm:py-16">
          <div aria-hidden="true" className="absolute -right-8 -top-20 h-80 w-80 rounded-full border border-[#68825c]/20" />
          <div aria-hidden="true" className="absolute -right-2 -top-14 h-64 w-64 rounded-full border border-[#68825c]/20" />
          <div className="relative flex flex-col justify-between gap-9 md:flex-row md:items-end">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#5b744f]">
                Your next chapter starts here
              </p>
              <h2 className="mt-4 max-w-2xl text-4xl font-medium leading-[1.05] tracking-[-0.06em] text-[#173c30] sm:text-6xl">
                Keep the good in circulation.
              </h2>
            </div>
            <Link className="group inline-flex min-h-14 shrink-0 items-center gap-3 rounded-full bg-[#173c30] px-6 text-sm font-semibold text-white transition hover:bg-[#285440]" href="/browse">
              Browse the bookshelf
              <ArrowRight aria-hidden="true" className="transition group-hover:translate-x-1" size={17} />
            </Link>
          </div>
        </div>
      </section>

      <footer className="bg-[#132f25] px-5 py-10 text-white sm:px-8">
        <div className="mx-auto flex max-w-[1320px] flex-col gap-7 sm:flex-row sm:items-center sm:justify-between">
          <Link className="inline-flex items-center gap-2 text-lg font-semibold" href="/">
            <BookOpen aria-hidden="true" size={19} />
            BookLoop<span className="text-[#b8cc91]">.</span>
          </Link>
          <p className="max-w-sm text-sm leading-6 text-white/55">
            A little more affordable. A little less wasteful. A lot more learning.
          </p>
          <div className="flex flex-wrap gap-5 text-sm text-white/65">
            <Link className="hover:text-white" href="/browse">Browse</Link>
            <Link className="hover:text-white" href="/auth/sign-up">Sell a book</Link>
            <Link className="hover:text-white" href="/auth/sign-in">Sign in</Link>
          </div>
        </div>
        <div className="mx-auto mt-8 flex max-w-[1320px] items-center justify-between border-t border-white/10 pt-5 text-xs text-white/40">
          <span>© BookLoop</span>
          <span>Made for the next reader.</span>
        </div>
      </footer>
    </main>
  );
}

function SectionHeading({
  description,
  eyebrow,
  title,
}: {
  description: string;
  eyebrow: string;
  title: string;
}) {
  return (
    <div className="max-w-2xl">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#71825c]">
        {eyebrow}
      </p>
      <h2 className="mt-4 text-4xl font-medium leading-[1.06] tracking-[-0.06em] text-[#173c30] sm:text-5xl">
        {title}
      </h2>
      <p className="mt-4 max-w-xl text-sm leading-6 text-[#707b70] sm:text-base">
        {description}
      </p>
    </div>
  );
}

function ImpactMiniCard({
  icon: Icon,
  label,
  value,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
}) {
  return (
    <SpotlightCard className="rounded-[1.7rem] border border-white/80 bg-white/60 p-6">
      <Icon aria-hidden="true" className="text-[#55724e]" size={21} strokeWidth={1.7} />
      <p className="mt-8 text-xl font-semibold text-[#1b3929]">{value}</p>
      <p className="mt-1 text-sm leading-5 text-[#768175]">{label}</p>
    </SpotlightCard>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="font-serif text-6xl italic tracking-tight text-[#173c30] sm:text-7xl">
        {value}
      </p>
      <p className="mt-2 text-sm text-[#778176]">{label}</p>
    </div>
  );
}

function Testimonial({
  color,
  detail,
  name,
  quote,
}: {
  color: string;
  detail: string;
  name: string;
  quote: string;
}) {
  return (
    <SpotlightCard className={`rounded-[1.7rem] ${color} p-6 sm:p-7`}>
      <Quote aria-hidden="true" className="text-[#55724e]/45" size={22} />
      <p className="mt-5 min-h-24 text-sm leading-6 text-[#39483b]">&ldquo;{quote}&rdquo;</p>
      <div className="mt-5 flex items-center gap-3 border-t border-[#173c30]/10 pt-4">
        <div aria-hidden="true" className="grid h-9 w-9 place-items-center rounded-full bg-[#173c30] font-serif italic text-[#d7e0c3]">
          {name.slice(0, 1)}
        </div>
        <div>
          <p className="text-sm font-semibold text-[#23372a]">{name}</p>
          <p className="text-xs text-[#778176]">{detail}</p>
        </div>
      </div>
    </SpotlightCard>
  );
}
