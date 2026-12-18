"use client";

import React from "react";
import Image from "next/image";
import { motion, useReducedMotion } from "framer-motion";
import { SectionHeader } from "@/components/ui/SectionHeader";
import type { ProductAestheticContent } from "@/lib/data/product-detail";

interface ProductAestheticSectionProps {
  content: ProductAestheticContent;
}

export const ProductAestheticSection: React.FC<ProductAestheticSectionProps> = ({ content }) => {
  const reduceMotion = useReducedMotion();
  const { title, subtitle, subtitleHighlight, backgroundImage, images } = content;
  const photos = (images ?? []).filter(Boolean);

  if (photos.length === 0) return null;

  return (
    <section className="isolate relative z-0 w-full overflow-hidden bg-zinc-950 border-t border-zinc-900 py-20 sm:py-28">
      {/* The admin's optional decorative background photo, full-bleed behind everything, darkened so the
          white title/photos above it stay legible — not just a flat color when one is set. */}
      {backgroundImage && (
        <div className="pointer-events-none absolute inset-0 z-0">
          <Image src={backgroundImage} alt="" fill className="object-cover opacity-40" priority={false} />
          <div className="absolute inset-0 bg-gradient-to-b from-zinc-950/80 via-zinc-950/70 to-zinc-950" />
        </div>
      )}

      <div className="relative z-10 mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        <SectionHeader title={title} description={subtitle} highlightWord={subtitleHighlight} align="center" />
      </div>

      {/* Any number of admin-uploaded photos, stacked full-width in upload order — not capped at two. */}
      <div className="relative z-10 mx-auto mt-10 flex max-w-5xl flex-col gap-4 px-4 sm:mt-14 sm:gap-5 sm:px-6 lg:px-8">
        {photos.map((src, i) => (
          <motion.div
            key={src + i}
            initial={reduceMotion ? false : { opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1], delay: reduceMotion ? 0 : i * 0.1 }}
            className="group relative aspect-[2.2/1] w-full overflow-hidden"
          >
            <Image
              src={src}
              alt=""
              fill
              className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
              sizes="(min-width: 1024px) 1024px, 100vw"
            />
          </motion.div>
        ))}
      </div>
    </section>
  );
};
