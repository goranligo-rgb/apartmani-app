"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { optimizabilnaSlika } from "@/lib/slike-url";

// Fotografija na kartici jedinice; klik otvara galeriju (lightbox).
export default function SlikeJedinice({
  slike,
  alt,
  oznakaSve,
  oznakaZatvori,
}: {
  slike: string[];
  alt: string;
  oznakaSve: string;
  oznakaZatvori: string;
}) {
  const [i, setI] = useState<number | null>(null);
  const n = slike.length;

  useEffect(() => {
    if (i === null) return;
    const tipka = (e: KeyboardEvent) => {
      if (e.key === "Escape") setI(null);
      if (e.key === "ArrowRight") setI((x) => (x === null ? x : (x + 1) % n));
      if (e.key === "ArrowLeft") setI((x) => (x === null ? x : (x - 1 + n) % n));
    };
    document.addEventListener("keydown", tipka);
    const staro = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", tipka);
      document.body.style.overflow = staro;
    };
  }, [i, n]);

  if (n === 0) return <div className="h-full min-h-[220px] bg-[#e9dfcf]" />;

  return (
    <>
      <button
        type="button"
        onClick={() => setI(0)}
        className="group relative block h-full min-h-[240px] w-full overflow-hidden bg-[#e9dfcf]"
        aria-label={oznakaSve}
      >
        <Image
          src={slike[0]}
          alt={alt}
          fill
          sizes="(min-width: 768px) 380px, 100vw"
          unoptimized={!optimizabilnaSlika(slike[0])}
          className="object-cover transition duration-500 group-hover:scale-105"
        />
        {n > 1 && (
          <span className="absolute bottom-3 left-3 bg-black/60 px-3 py-1.5 text-xs font-bold text-white">
            {oznakaSve}
          </span>
        )}
      </button>

      {i !== null && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90"
          onClick={() => setI(null)}
        >
          <div className="relative h-[80vh] w-[92vw]" onClick={(e) => e.stopPropagation()}>
            <Image
              src={slike[i]}
              alt={alt}
              fill
              sizes="92vw"
              unoptimized={!optimizabilnaSlika(slike[i])}
              className="object-contain"
            />
          </div>
          <button type="button" onClick={() => setI(null)} className="absolute right-4 top-4 bg-white/90 px-4 py-2 text-sm font-bold text-[#2e2923]">
            {oznakaZatvori} ✕
          </button>
          {n > 1 && (
            <>
              <button
                type="button"
                aria-label="←"
                onClick={(e) => {
                  e.stopPropagation();
                  setI((i - 1 + n) % n);
                }}
                className="absolute left-3 top-1/2 -translate-y-1/2 bg-white/90 px-4 py-3 text-xl font-bold text-[#2e2923]"
              >
                ‹
              </button>
              <button
                type="button"
                aria-label="→"
                onClick={(e) => {
                  e.stopPropagation();
                  setI((i + 1) % n);
                }}
                className="absolute right-3 top-1/2 -translate-y-1/2 bg-white/90 px-4 py-3 text-xl font-bold text-[#2e2923]"
              >
                ›
              </button>
              <span className="absolute bottom-4 left-1/2 -translate-x-1/2 text-sm font-bold text-white">
                {i + 1} / {n}
              </span>
            </>
          )}
        </div>
      )}
    </>
  );
}
