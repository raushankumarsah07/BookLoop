"use client";

import dynamic from "next/dynamic";
import { ArrowDown, ArrowRight, BookOpenCheck, Sparkles } from "lucide-react";
import { motion, useReducedMotion, useScroll } from "framer-motion";
import Link from "next/link";
import { useSyncExternalStore } from "react";

import { MagneticLink } from "@/components/ui/magnetic-link";

const BookScene = dynamic(() => import("./book-scene"), {
  ssr: false,
  loading: () => <SceneFallback />,
});

export function LandingHero() {
  const lowPower = useSyncExternalStore(
    subscribeToDeviceProfile,
    isLowPowerDevice,
    () => false
  );
  const reduceMotion = useReducedMotion();
  const { scrollYProgress } = useScroll();

  const useStaticScene = reduceMotion || lowPower;

  return (
    <section className="grain relative min-h-[760px] overflow-hidden bg-[#153c30] text-white sm:min-h-[850px]">
      <div aria-hidden="true" className="hero-grid absolute inset-0 opacity-80" />
      <div aria-hidden="true" className="absolute -left-40 top-40 h-[420px] w-[420px] rounded-full bg-[#92a878]/15 blur-[120px]" />
      <div aria-hidden="true" className="absolute -right-36 -top-20 h-[560px] w-[560px] rounded-full bg-[#d9774c]/15 blur-[140px]" />
      <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-56 bg-gradient-to-t from-[#12352b] to-transparent" />

      <div className="relative mx-auto grid min-h-[760px] max-w-[1400px] items-center px-5 pb-20 pt-32 sm:min-h-[850px] sm:px-8 sm:pb-24 lg:grid-cols-[0.93fr_1.07fr] lg:pt-28">
        <motion.div
          animate={{ opacity: 1, y: 0 }}
          className="relative z-10 max-w-2xl"
          initial={{ opacity: 0, y: 28 }}
          transition={{ type: "spring", stiffness: 260, damping: 20, delay: 0.08 }}
        >
          <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.07] px-3.5 py-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#d3dfbc] backdrop-blur">
            <Sparkles aria-hidden="true" size={13} />
            A second life for every school book
          </div>
          <h1 className="mt-7 max-w-[720px] text-[clamp(3.35rem,7.2vw,6.8rem)] font-medium leading-[0.94] tracking-[-0.075em]">
            School books
            <br />
            deserve another
            <br />
            <span className="font-serif font-normal italic tracking-[-0.06em] text-[#c5d6a5]">
              chapter.
            </span>
          </h1>
          <p className="mt-7 max-w-lg text-base leading-7 text-white/68 sm:text-lg sm:leading-8">
            Good books should travel further. Find the school textbooks you need
            for less, or pass yours on to a student who needs them next.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <MagneticLink
              className="group inline-flex min-h-14 items-center gap-3 rounded-full bg-[#d5e0bb] px-6 text-sm font-semibold text-[#173c30] transition-colors hover:bg-white"
              href="/browse"
            >
              Find your next book
              <ArrowRight aria-hidden="true" className="transition-transform group-hover:translate-x-1" size={17} />
            </MagneticLink>
            <Link
              className="inline-flex min-h-14 items-center gap-2 rounded-full border border-white/20 px-6 text-sm font-medium text-white/85 transition hover:border-white/50 hover:bg-white/[0.06]"
              href="/auth/sign-up?role=seller"
            >
              <BookOpenCheck aria-hidden="true" size={17} />
              Sell a book
            </Link>
          </div>
          <div className="mt-10 flex flex-wrap items-center gap-x-7 gap-y-3 text-xs text-white/60">
            <span className="inline-flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-[#b8cc91]" />
              Classes 1–12
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-[#e6a17f]" />
              CBSE · ICSE · State
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-[#b8cc91]" />
              Every book, pre-loved
            </span>
          </div>
          <Link
            aria-label="Scroll to discover how BookLoop works"
            className="mt-14 inline-flex items-center gap-3 text-xs uppercase tracking-[0.19em] text-white/45 transition hover:text-white/80"
            href="/#how-it-works"
          >
            <span className="grid h-9 w-9 place-items-center rounded-full border border-white/20">
              <ArrowDown aria-hidden="true" size={14} />
            </span>
            Scroll to discover
          </Link>
        </motion.div>

        <div className="pointer-events-auto absolute inset-x-0 top-[390px] h-[410px] sm:top-[420px] sm:h-[480px] lg:relative lg:inset-auto lg:top-auto lg:h-[670px]">
          {useStaticScene ? (
            <SceneFallback />
          ) : (
            <BookScene scrollProgress={scrollYProgress} lowPower={lowPower} />
          )}
          <div className="pointer-events-none absolute bottom-12 right-[8%] hidden max-w-[210px] rounded-2xl border border-white/15 bg-[#173b30]/75 p-4 shadow-2xl backdrop-blur-xl sm:block lg:bottom-16 lg:right-4">
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#bfd09f]">
              Pass it forward
            </p>
            <p className="mt-2 text-sm leading-5 text-white/80">
              One student&apos;s finished chapter is another&apos;s fresh start.
            </p>
          </div>
          <div className="pointer-events-none absolute left-[8%] top-12 hidden items-center gap-3 rounded-full border border-white/15 bg-white/[0.06] px-4 py-2.5 text-xs text-white/70 backdrop-blur-lg lg:flex">
            <span className="h-2 w-2 animate-pulse rounded-full bg-[#c4d6a3]" />
            Made for the next reader
          </div>
        </div>
      </div>
      <div className="absolute bottom-0 left-1/2 h-px w-[calc(100%-3rem)] max-w-[1320px] -translate-x-1/2 bg-white/15" />
    </section>
  );
}

function isLowPowerDevice() {
  const device = navigator as Navigator & { deviceMemory?: number };
  return (
    window.matchMedia("(pointer: coarse)").matches ||
    (typeof device.deviceMemory === "number" && device.deviceMemory <= 2) ||
    (typeof navigator.hardwareConcurrency === "number" &&
      navigator.hardwareConcurrency <= 2)
  );
}

function subscribeToDeviceProfile(onChange: () => void) {
  const pointer = window.matchMedia("(pointer: coarse)");
  pointer.addEventListener("change", onChange);
  return () => pointer.removeEventListener("change", onChange);
}

function SceneFallback() {
  return (
    <div aria-hidden="true" className="absolute inset-0 grid place-items-center overflow-hidden">
      <div className="absolute h-[min(70vw,470px)] w-[min(70vw,470px)] rounded-full border border-white/10 bg-[radial-gradient(circle_at_50%_42%,rgba(190,211,154,.16),rgba(22,59,46,.04)_58%,transparent_72%)]" />
      <div className="absolute h-[min(62vw,410px)] w-[min(62vw,410px)] rotate-[-18deg] rounded-full border border-[#d4debd]/30" />
      <div className="absolute h-[min(48vw,320px)] w-[min(48vw,320px)] rotate-[28deg] rounded-full border border-[#e39b75]/35" />
      <div className="relative mt-20 flex h-60 w-72 rotate-[-12deg] flex-col justify-end rounded-[1.7rem] border border-white/50 bg-gradient-to-br from-[#d9e3be] via-[#789170] to-[#263d32] p-5 shadow-[0_35px_80px_-24px_rgba(0,0,0,.7)] sm:h-72 sm:w-80">
        <div className="absolute inset-x-4 top-4 h-2 rounded-full bg-white/30" />
        <div className="absolute inset-y-4 left-5 w-px bg-white/30" />
        <div className="ml-5 text-left">
          <p className="text-[9px] uppercase tracking-[0.22em] text-white/70">A book in motion</p>
          <p className="mt-2 font-serif text-3xl italic leading-none text-white">keep turning</p>
        </div>
      </div>
      <div className="absolute bottom-[18%] right-[10%] h-10 w-10 rounded-full border border-[#d9e2c6]/80 shadow-[0_0_30px_rgba(213,224,187,.5)]" />
      <div className="absolute left-[12%] top-[20%] h-3 w-3 rounded-full bg-[#d9774c] shadow-[0_0_24px_rgba(217,119,76,.8)]" />
    </div>
  );
}
