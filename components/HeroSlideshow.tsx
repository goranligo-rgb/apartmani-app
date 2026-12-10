"use client";

import Image from "next/image";
import { optimizabilnaSlika } from "@/lib/slike-url";
import { useEffect, useRef, useState } from "react";

const SLIDE_S = 6;

// Hero slider početne. Prva slika ide kroz next/image s preloadom (LCP);
// ostale se montiraju tek nakon window "load", a kašnjenje animacije im se
// poravna s prvom slikom (getAnimations().currentTime) pa ritam ostaje isti
// kao kad su sve slike bile CSS pozadine od početka. Keyframe `heroFade`
// definira stranica koja ga koristi (početna, objekti/*).
export default function HeroSlideshow({
  images,
  slideStyle,
}: {
  images: string[];
  slideStyle?: React.CSSProperties;
}) {
  const prvaRef = useRef<HTMLDivElement>(null);
  const [pomakS, setPomakS] = useState<number | null>(null);
  const trajanje = images.length * SLIDE_S;

  useEffect(() => {
    function ukljuci() {
      const anim = prvaRef.current?.getAnimations()[0];
      setPomakS(Number(anim?.currentTime ?? 0) / 1000);
    }

    if (document.readyState === "complete") {
      ukljuci();
      return;
    }

    window.addEventListener("load", ukljuci, { once: true });
    return () => window.removeEventListener("load", ukljuci);
  }, []);

  return images.map((src, index) => {
    if (index > 0 && pomakS === null) return null;

    const delay = index === 0 ? 0 : index * SLIDE_S - (pomakS ?? 0);

    return (
      <div
        key={`${src}-${index}`}
        ref={index === 0 ? prvaRef : undefined}
        className="absolute inset-0 opacity-0"
        style={{
          ...slideStyle,
          animation: `heroFade ${trajanje}s infinite`,
          animationDelay: `${delay}s`,
        }}
      >
        <Image
          src={src}
          unoptimized={!optimizabilnaSlika(src)}
          alt=""
          fill
          sizes="100vw"
          preload={index === 0}
          fetchPriority={index === 0 ? "high" : "auto"}
          className="object-cover object-center"
        />
      </div>
    );
  });
}
