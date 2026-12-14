"use client";

import { motion } from "framer-motion";
import { ArrowUpRight, BookHeart, ClipboardList, PackageCheck, Sparkles, Store } from "lucide-react";
import Link from "next/link";

import type { AppRole } from "@/types/database";

const motionTransition = { type: "spring", stiffness: 260, damping: 20 } as const;

export function DashboardHub({
  displayName,
  roles,
}: {
  displayName: string;
  roles: AppRole[];
}) {
  const destinations = [
    { title: "Browse the bookshelf", detail: "Find affordable books for your next class.", href: "/browse", icon: BookHeart },
    { title: "Your orders", detail: "Check payment and delivery progress.", href: "/orders", icon: PackageCheck },
    ...(roles.includes("seller")
      ? [{ title: "Seller studio", detail: "Manage listings, earnings, and payouts.", href: "/sell", icon: Store }]
      : []),
    ...(roles.includes("delivery")
      ? [{ title: "Partner hub", detail: "View assigned pickups and delivery tasks.", href: "/dashboard/delivery", icon: ClipboardList }]
      : []),
    ...(roles.includes("admin")
      ? [{ title: "Admin control room", detail: "Review listings, orders, partners, and payouts.", href: "/dashboard/admin", icon: Sparkles }]
      : []),
  ];

  return (
    <div className="mx-auto max-w-[1050px]">
      <motion.section
        animate={{ opacity: 1, y: 0 }}
        className="overflow-hidden rounded-[2rem] border border-white/80 bg-white/80 p-7 shadow-xl shadow-emerald-950/5 sm:p-10"
        initial={{ opacity: 0, y: 16 }}
        transition={motionTransition}
      >
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-emerald-800">Your BookLoop</p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight text-[#173c30] sm:text-4xl">
          Welcome{displayName ? `, ${displayName}` : " back"}.
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-6 text-stone-600">
          A good book can keep making a difference. Pick up where you left off.
        </p>
        <div className="mt-5 flex flex-wrap gap-2">
          {roles.map((role) => (
            <span className="rounded-full bg-emerald-50 px-3 py-1 text-sm font-medium capitalize text-emerald-900" key={role}>
              {role}
            </span>
          ))}
        </div>
      </motion.section>

      <motion.div
        animate="visible"
        className="mt-6 grid gap-4 sm:grid-cols-2"
        initial="hidden"
        variants={{
          hidden: {},
          visible: { transition: { staggerChildren: 0.07 } },
        }}
      >
        {destinations.map(({ title, detail, href, icon: Icon }) => (
          <motion.div
            key={href}
            transition={motionTransition}
            variants={{
              hidden: { opacity: 0, y: 14 },
              visible: { opacity: 1, y: 0 },
            }}
          >
            <Link
              className="group flex h-full min-h-36 items-start justify-between gap-5 rounded-[1.7rem] border border-[#173c30]/10 bg-white/75 p-5 transition hover:-translate-y-1 hover:border-[#71825c]/40 hover:bg-white hover:shadow-lg sm:p-6"
              href={href}
            >
              <div>
                <h2 className="text-lg font-semibold text-[#173c30]">{title}</h2>
                <p className="mt-2 max-w-sm text-sm leading-6 text-[#718071]">{detail}</p>
              </div>
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#eff3e8] text-[#45634b] transition group-hover:bg-[#173c30] group-hover:text-white">
                <Icon aria-hidden="true" size={18} />
              </span>
              <ArrowUpRight aria-hidden="true" className="sr-only" size={16} />
            </Link>
          </motion.div>
        ))}
      </motion.div>

      <div className="mt-7 flex flex-wrap gap-3">
        <Link className="rounded-full bg-emerald-950 px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-800" href="/">
          Explore BookLoop
        </Link>
        <form action="/auth/sign-out" method="post">
          <button className="rounded-full border border-stone-300 px-5 py-3 text-sm font-semibold text-stone-700 hover:bg-stone-50" type="submit">
            Sign out
          </button>
        </form>
      </div>
    </div>
  );
}
