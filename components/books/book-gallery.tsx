"use client";

import Image from "next/image";
import { useState } from "react";

export function BookGallery({
  images,
  title,
}: {
  images: string[];
  title: string;
}) {
  const [activeImage, setActiveImage] = useState(0);

  if (images.length === 0) {
    return (
      <div className="relative grid aspect-[1.15/1] place-items-center overflow-hidden rounded-[1.8rem] bg-gradient-to-br from-[#d9e2c6] via-[#93a680] to-[#536f5b]">
        <span aria-hidden="true" className="absolute -right-4 -top-20 font-serif text-[260px] leading-none text-white/20">
          B
        </span>
        <div className="relative max-w-[70%] border-l border-white/40 pl-5">
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#173c30]/70">
            Another chapter
          </p>
          <p className="mt-3 font-serif text-5xl italic leading-tight text-[#173c30]">{title}</p>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="relative aspect-[1.15/1] overflow-hidden rounded-[1.8rem] bg-[#e9ede2]">
        <Image
          alt={`${title} book photo ${activeImage + 1}`}
          className="h-full w-full object-contain p-4"
          fill
          priority
          sizes="(max-width: 768px) 100vw, 52vw"
          src={images[activeImage]}
          unoptimized
        />
      </div>
      {images.length > 1 && (
        <div aria-label="Book photos" className="mt-3 flex gap-2">
          {images.map((image, index) => (
            <button
              aria-label={`Show book photo ${index + 1}`}
              aria-pressed={activeImage === index}
              className={`relative h-16 w-16 overflow-hidden rounded-xl border-2 bg-[#e9ede2] ${
                activeImage === index ? "border-[#315542]" : "border-transparent"
              }`}
              key={image}
              onClick={() => setActiveImage(index)}
              type="button"
            >
              <Image alt="" className="h-full w-full object-cover" fill sizes="64px" src={image} unoptimized />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
