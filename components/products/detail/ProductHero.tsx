"use client";

import React from "react";
import Image from "next/image";
import { motion, useReducedMotion } from "framer-motion";
import type { ProductHeroContent } from "@/lib/data/product-detail";

interface ProductHeroProps {
  content: ProductHeroContent;
  productId: string;
}

export const ProductHero: React.FC<ProductHeroProps> = ({ content }) => {
  const reduceMotion = useReducedMotion();

  // `rider` is the admin-uploaded hero image only — no fallback to any other field or a stock photo.
  const heroSrc = content?.rider;

  if (!heroSrc) return null;

  return (
    <section className="isolate relative z-0 w-full overflow-hidden bg-zinc-950 pt-20">
      {/* Premium zoom-in entrance only — no scroll-linked transform here. Framer Motion's
          scroll-driven motion values update a frame or more behind the real scroll position,
          so during an active scroll gesture this image would visibly drift out of sync with
          its own box: overflowing past the section's bottom edge and opening a gap at the top,
          which read as the next section overlapping or hiding the hero. */}
      <motion.div
        initial={reduceMotion ? false : { scale: 1.08, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 1.6, ease: [0.16, 1, 0.3, 1] }}
        className="relative w-full h-auto block z-0"
      >
        <Image
          src={heroSrc}
          alt="APSONIC Product Hero"
          width={2000}
          height={1023}
          priority
          loading="eager"
          className="w-full h-auto block object-contain"
          sizes="100vw"
        />
      </motion.div>

      {/* Subtle overlays matching the layout */}
      <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/60 to-transparent pointer-events-none z-10" />
    </section>
  );
};
