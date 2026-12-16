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
        <div className="pointer-events-none absolute inset-0 z-0 opacity-[0.06]">
          <Image src={backgroundImage} alt="" fill className="object-cover" priority={false} />
        </div>
      )}

      <div className="relative z-10 mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        <SectionHeader title={title} description={subtitle} highlightWord={subtitleHighlight} align="center" light />
      </div>

      <div className="relative z-10 mx-auto mt-10 grid max-w-6xl grid-cols-1 gap-4 px-4 sm:mt-14 sm:grid-cols-2 sm:gap-6 sm:px-6 lg:px-8">
        {firstImage && (
          <motion.div
            initial={reduceMotion ? false : { opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
            className="relative aspect-4/3 w-full overflow-hidden rounded-2xl bg-zinc-100"
          >
            <Image src={firstImage} alt="" fill className="object-cover" sizes="(min-width: 640px) 50vw, 100vw" />
          </motion.div>
        )}
        {secondImage && (
          <motion.div
            initial={reduceMotion ? false : { opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1], delay: reduceMotion ? 0 : 0.1 }}
            className="relative aspect-4/3 w-full overflow-hidden rounded-2xl bg-zinc-100"
          >
            <Image src={secondImage} alt="" fill className="object-cover" sizes="(min-width: 640px) 50vw, 100vw" />
          </motion.div>
        )}
      </div>
    </section>
  );
};
