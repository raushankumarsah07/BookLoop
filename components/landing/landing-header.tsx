"use client";

import { ArrowUpRight, BookOpen, Menu, X } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

const links = [
  { href: "/browse", label: "Browse books" },
  { href: "/#how-it-works", label: "How it works" },
  { href: "/#our-impact", label: "Our impact" },
];

export function LandingHeader() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="absolute inset-x-0 top-0 z-30 px-5 pt-5 text-white sm:px-8 sm:pt-7">
      <nav
        aria-label="Main navigation"
        className="mx-auto flex max-w-[1400px] items-center justify-between"
      >
        <Link
          aria-label="BookLoop home"
          className="group inline-flex items-center gap-2.5 text-lg font-semibold tracking-tight"
          href="/"
        >
          <span className="grid h-10 w-10 place-items-center rounded-2xl border border-white/15 bg-white/10 transition group-hover:bg-white/20">
            <BookOpen aria-hidden="true" size={19} strokeWidth={1.8} />
          </span>
          BookLoop<span className="ml-0.5 text-[#b8cc91]">.</span>
        </Link>

        <div className="hidden items-center gap-8 md:flex">
          {links.map(({ href, label }) => (
            <Link
              className="text-sm text-white/70 transition hover:text-white"
              href={href}
              key={href}
            >
              {label}
            </Link>
          ))}
        </div>

        <div className="hidden items-center gap-3 md:flex">
          <Link
            className="rounded-full px-4 py-2.5 text-sm font-medium text-white/80 transition hover:text-white"
            href="/auth/sign-in"
          >
            Sign in
          </Link>
          <Link
            className="group inline-flex items-center gap-2 rounded-full bg-[#d5e0bb] px-5 py-2.5 text-sm font-semibold text-[#173c30] transition hover:bg-white"
            href="/auth/sign-up"
          >
            Join the loop
            <ArrowUpRight aria-hidden="true" className="transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" size={15} />
          </Link>
        </div>

        <button
          aria-expanded={menuOpen}
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          className="grid h-11 w-11 place-items-center rounded-full border border-white/20 bg-white/10 md:hidden"
          onClick={() => setMenuOpen((open) => !open)}
          type="button"
        >
          {menuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </nav>

      {menuOpen && (
        <div className="mx-auto mt-3 max-w-[1400px] rounded-3xl border border-white/15 bg-[#173b30]/95 p-4 shadow-2xl backdrop-blur-xl md:hidden">
          <div className="flex flex-col">
            {links.map(({ href, label }) => (
              <Link
                className="rounded-xl px-3 py-3 text-sm text-white/80 hover:bg-white/10 hover:text-white"
                href={href}
                key={href}
                onClick={() => setMenuOpen(false)}
              >
                {label}
              </Link>
            ))}
            <div className="mt-2 grid grid-cols-2 gap-2 border-t border-white/10 pt-3">
              <Link className="rounded-full px-3 py-3 text-center text-sm text-white/80" href="/auth/sign-in">
                Sign in
              </Link>
              <Link className="rounded-full bg-[#d5e0bb] px-3 py-3 text-center text-sm font-semibold text-[#173c30]" href="/auth/sign-up">
                Join BookLoop
              </Link>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
