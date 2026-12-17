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
  const { title, subtitle, subtitleHighlight, backgroundImage, firstImage, secondImage } = content;

  if (!firstImage && !secondImage) return null;

  return (
    <section className="isolate relative z-0 w-full overflow-hidden bg-white py-20 sm:py-28">
      {backgroundImage && (
        // A soft ambient glow, not a visible photo: blurred, oversized, and faded to white at every edge
        // so it never reads as a sharp, grainy rectangle behind the two photos.
        <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
          <div className="absolute inset-[-15%] scale-110 opacity-[0.16] blur-3xl">
            <Image src={backgroundImage} alt="" fill className="object-cover" priority={false} />
          </div>
          <div className="absolute inset-0 bg-gradient-to-b from-white via-white/30 to-white" />
        </div>
      )}

      <div className="relative z-10 mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        <SectionHeader title={title} description={subtitle} highlightWord={subtitleHighlight} align="center" light />
      </div>

      <div className="relative z-10 mx-auto mt-10 grid max-w-6xl grid-cols-1 gap-5 px-4 sm:mt-14 sm:grid-cols-2 sm:gap-8 sm:px-6 lg:px-8">
        {firstImage && (
          <motion.div
            initial={reduceMotion ? false : { opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
            className="group relative aspect-4/3 w-full overflow-hidden rounded-3xl bg-zinc-100 shadow-xl shadow-zinc-900/10 ring-1 ring-zinc-900/5"
          >
            <Image
              src={firstImage}
              alt=""
              fill
              className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
              sizes="(min-width: 640px) 50vw, 100vw"
            />
          </motion.div>
        )}
        {secondImage && (
          <motion.div
            initial={reduceMotion ? false : { opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1], delay: reduceMotion ? 0 : 0.1 }}
            className="group relative aspect-4/3 w-full overflow-hidden rounded-3xl bg-zinc-100 shadow-xl shadow-zinc-900/10 ring-1 ring-zinc-900/5"
          >
            <Image
              src={secondImage}
              alt=""
              fill
              className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
              sizes="(min-width: 640px) 50vw, 100vw"
            />
          </motion.div>
        )}
      </div>
    </section>
  );
};
