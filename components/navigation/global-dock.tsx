"use client";

import { BookOpen, House, Moon, PackageCheck, Search, Sun, UserRound } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useSyncExternalStore } from "react";

const links = [
  { href: "/", label: "Home", icon: House },
  { href: "/browse", label: "Browse", icon: Search },
  { href: "/sell", label: "Sell", icon: BookOpen },
  { href: "/orders", label: "Orders", icon: PackageCheck },
  { href: "/dashboard", label: "Profile", icon: UserRound },
];

const themeChangeEvent = "bookloop-theme-change";

export function GlobalDock() {
  const pathname = usePathname();
  const isDark = useSyncExternalStore(subscribeToTheme, getThemeSnapshot, getServerThemeSnapshot);

  useEffect(() => {
    const savedTheme = window.localStorage.getItem("bookloop-theme");
    const useDarkTheme = savedTheme
      ? savedTheme === "dark"
      : window.matchMedia("(prefers-color-scheme: dark)").matches;
    applyTheme(useDarkTheme);
  }, []);

  function toggleTheme() {
    applyTheme(!isDark);
  }

  return (
    <nav
      aria-label="BookLoop shortcuts"
      className="bookloop-dock fixed bottom-[max(0.75rem,env(safe-area-inset-bottom))] left-1/2 z-50 flex -translate-x-1/2 items-center gap-1 rounded-full border border-white/70 bg-white/85 p-1.5 shadow-[0_12px_42px_rgba(16,44,31,0.2)] backdrop-blur-xl"
    >
      {links.map(({ href, label, icon: Icon }) => {
        const isActive = href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
        return (
          <Link
            aria-current={isActive ? "page" : undefined}
            className={`group flex min-h-11 items-center gap-2 rounded-full px-3 text-xs font-semibold transition sm:min-h-12 sm:px-4 sm:text-sm ${
              isActive
                ? "bg-[#173c30] text-white shadow-sm"
                : "text-[#536958] hover:bg-[#eff3e8] hover:text-[#173c30]"
            }`}
            href={href}
            key={href}
            title={label}
          >
            <Icon aria-hidden="true" size={16} />
            <span className="hidden sm:inline">{label}</span>
          </Link>
        );
      })}
      <button
        aria-label={isDark ? "Switch to light theme" : "Switch to dark theme"}
        aria-pressed={isDark}
        className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-[#536958] transition hover:bg-[#eff3e8] hover:text-[#173c30] sm:h-12 sm:w-12"
        onClick={toggleTheme}
        title={isDark ? "Light theme" : "Dark theme"}
        type="button"
      >
        {isDark ? <Sun aria-hidden="true" size={17} /> : <Moon aria-hidden="true" size={17} />}
      </button>
    </nav>
  );
}

function subscribeToTheme(onChange: () => void) {
  window.addEventListener(themeChangeEvent, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(themeChangeEvent, onChange);
    window.removeEventListener("storage", onChange);
  };
}

function getThemeSnapshot() {
  return document.documentElement.dataset.theme === "dark";
}

function getServerThemeSnapshot() {
  return false;
}

function applyTheme(isDark: boolean) {
  document.documentElement.dataset.theme = isDark ? "dark" : "light";
  window.localStorage.setItem("bookloop-theme", isDark ? "dark" : "light");
  window.dispatchEvent(new Event(themeChangeEvent));
}
