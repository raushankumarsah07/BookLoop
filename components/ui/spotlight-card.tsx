"use client";

import type { CSSProperties, PointerEvent, ReactNode } from "react";
import { useState } from "react";

type SpotlightCardProps = {
  children: ReactNode;
  className?: string;
};

export function SpotlightCard({ children, className = "" }: SpotlightCardProps) {
  const [spotlight, setSpotlight] = useState({ x: "50%", y: "50%" });

  function trackPointer(event: PointerEvent<HTMLDivElement>) {
    const bounds = event.currentTarget.getBoundingClientRect();
    setSpotlight({
      x: `${event.clientX - bounds.left}px`,
      y: `${event.clientY - bounds.top}px`,
    });
  }

  const style = {
    "--spotlight-x": spotlight.x,
    "--spotlight-y": spotlight.y,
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
