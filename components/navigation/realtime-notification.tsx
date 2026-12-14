"use client";

import { X } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

import { createClient } from "@/lib/supabase/client";
import { hasSupabasePublicEnv } from "@/lib/supabase/env";

type ToastNotification = {
  id: string;
  title: string;
  message: string;
  href: string | null;
};

export function RealtimeNotification() {
  const [notification, setNotification] = useState<ToastNotification | null>(null);

  useEffect(() => {
    if (!hasSupabasePublicEnv()) return;

    const supabase = createClient();
    let active = true;
    let channel: ReturnType<typeof supabase.channel> | undefined;

    void supabase.auth.getUser().then(({ data, error }) => {
      if (error || !data.user || !active) return;
      channel = supabase
        .channel(`notifications-${data.user.id}`)
        .on(
          "postgres_changes",
          {
            event: "INSERT",
            schema: "public",
            table: "notifications",
            filter: `user_id=eq.${data.user.id}`,
          },
          (payload) => {
            const parsed = readNotification(payload.new);
            if (parsed) setNotification(parsed);
          }
        )
        .subscribe();
    });

    return () => {
      active = false;
      if (channel) void supabase.removeChannel(channel);
    };
  }, []);

  if (!notification) return null;
  const safeHref = notification.href?.startsWith("/") && !notification.href.startsWith("//")
    ? notification.href
    : null;

  return (
    <aside
      aria-live="polite"
      className="fixed bottom-24 left-1/2 z-40 w-[min(92vw,26rem)] -translate-x-1/2 rounded-2xl border border-[#dce4d3] bg-white/95 p-4 text-[#23372a] shadow-xl backdrop-blur-xl sm:bottom-28"
      role="status"
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-semibold">{notification.title}</p>
          <p className="mt-1 text-sm leading-5 text-[#718071]">{notification.message}</p>
          {safeHref && (
            <Link
              className="mt-2 inline-flex text-xs font-semibold text-[#315844] underline-offset-2 hover:underline"
              href={safeHref}
              onClick={() => setNotification(null)}
            >
              Open update
            </Link>
          )}
        </div>
        <button
          aria-label="Dismiss notification"
          className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-[#718071] hover:bg-[#eff3e8]"
          onClick={() => setNotification(null)}
          type="button"
        >
          <X aria-hidden="true" size={16} />
        </button>
      </div>
    </aside>
  );
}

function readNotification(value: unknown): ToastNotification | null {
  if (typeof value !== "object" || value === null) return null;
  if (
    !("id" in value) ||
    !("title" in value) ||
    !("message" in value) ||
    typeof value.id !== "string" ||
    typeof value.title !== "string" ||
    typeof value.message !== "string"
  ) {
    return null;
  }
  return {
    id: value.id,
    title: value.title,
    message: value.message,
    href: "href" in value && typeof value.href === "string" ? value.href : null,
  };
}
