"use client";

import type { CSSProperties, PointerEvent, ReactNode } from "react";

type SpotlightCardProps = {
  children: ReactNode;
  className?: string;
};

export function SpotlightCard({ children, className = "" }: SpotlightCardProps) {
  function trackPointer(event: PointerEvent<HTMLDivElement>) {
    const bounds = event.currentTarget.getBoundingClientRect();
    event.currentTarget.style.setProperty("--spotlight-x", `${event.clientX - bounds.left}px`);
    event.currentTarget.style.setProperty("--spotlight-y", `${event.clientY - bounds.top}px`);
  }

  const style = {
    "--spotlight-x": "50%",
    "--spotlight-y": "50%",
  } as CSSProperties;

  return (
    <div
      className={`spotlight-card ${className}`}
      onPointerMove={trackPointer}
      style={style}
    >
      {children}
    </div>
  );
}
