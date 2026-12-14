"use client";

import Link from "next/link";
import type { PointerEvent, ReactNode } from "react";
import { useState } from "react";

type MagneticLinkProps = {
  children: ReactNode;
  href: string;
  className?: string;
};

export function MagneticLink({ children, href, className = "" }: MagneticLinkProps) {
  const [offset, setOffset] = useState({ x: 0, y: 0 });

  function pullTowardPointer(event: PointerEvent<HTMLAnchorElement>) {
    if (event.pointerType !== "mouse") return;
    const bounds = event.currentTarget.getBoundingClientRect();
    setOffset({
      x: (event.clientX - bounds.left - bounds.width / 2) * 0.08,
      y: (event.clientY - bounds.top - bounds.height / 2) * 0.12,
    });
  }

  return (
    <Link
      className={`magnetic-link ${className}`}
      href={href}
      onPointerLeave={() => setOffset({ x: 0, y: 0 })}
      onPointerMove={pullTowardPointer}
      style={{ transform: `translate3d(${offset.x}px, ${offset.y}px, 0)` }}
    >
      {children}
    </Link>
  );
}
