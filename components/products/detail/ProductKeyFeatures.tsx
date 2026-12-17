"use client";

import React from "react";
import { motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";
import type { KeyFeatureItem } from "@/lib/data/product-detail";

interface ProductKeyFeaturesProps {
  content?: KeyFeatureItem[];
}

// Reference design highlights just the subtitle's first word in brand green ("Top ten selling points").
function firstWordInGreen(text: string) {
  const spaceAt = text.indexOf(" ");
  if (spaceAt === -1) return <span className="text-brand-green">{text}</span>;
  return (
    <>
      <span className="text-brand-green">{text.slice(0, spaceAt)}</span>
      {text.slice(spaceAt)}
    </>
  );
}

export const ProductKeyFeatures: React.FC<ProductKeyFeaturesProps> = ({ content }) => {
  const reduceMotion = useReducedMotion();
  // The page puts the admin-uploaded performance image in the first key-feature item — no stock fallback.
  const item = content?.[0];
  const perfSrc = item?.image;
  const title = item?.title?.trim();
  const subtitle = item?.subtitle?.trim();
  const cards = (item?.cards ?? []).filter((c) => c.image);
  const hasText = Boolean(title);

  if (cards.length === 0 && !perfSrc) return null;

  return (
    <section className={cn("isolate relative z-0 overflow-hidden bg-zinc-950 select-none border-t border-zinc-900 w-full", (hasText || cards.length > 0) && "py-16 sm:py-20")}>
      {hasText && (
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
          className="relative z-10 mx-auto max-w-3xl px-4 pb-10 text-center sm:px-6 sm:pb-14 lg:px-8"
        >
          <h2 className="text-2xl font-extrabold tracking-tight text-white sm:text-4xl">{title}</h2>
          {subtitle && <p className="mt-3 text-base font-semibold text-zinc-400 sm:text-lg">{firstWordInGreen(subtitle)}</p>}
        </motion.div>
      )}

      {cards.length > 0 ? (
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.12 }}
          transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
          className="relative z-10 mx-auto grid max-w-5xl grid-cols-1 gap-4 px-4 sm:grid-cols-3 sm:gap-5 sm:px-6 lg:px-8"
        >
          {cards.map((card, i) => (
            <PerformanceCardTile key={i} card={card} big={i === 0} />
          ))}
        </motion.div>
      ) : (
        // Full width screen-spanning edge-to-edge layout with smooth scroll fade-up entrance
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.12 }}
          transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
          className={cn("relative w-full h-auto block", hasText && "mx-auto max-w-5xl px-4 sm:px-6 lg:px-8")}
        >
          {/* A plain img, not next/image: each product's uploaded graphic has its own real aspect ratio, and
              forcing one via width/height props left a leftover dark band where object-contain fell short. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={perfSrc}
            alt="APSONIC Performance Features"
            className={cn("block w-full h-auto", hasText && "rounded-2xl")}
          />
        </motion.div>
      )}
    </section>
  );
};

function PerformanceCardTile({ card, big }: { card: { image: string; label?: string; highlight?: string; note?: string }; big: boolean }) {
  // Metric-style stats ("180cc", "250kg") read as the brand green; plain words ("LED", "Multi functional")
  // stay white — a plain heuristic since the admin types one free-text string per card.
  const highlightIsMetric = Boolean(card.highlight && /^[\d.]/.test(card.highlight.trim()));

  return (
    <div
      className={cn(
        "group relative flex flex-col overflow-hidden rounded-2xl bg-gradient-to-b from-zinc-900 to-black",
        big ? "min-h-[300px] sm:row-span-2 sm:min-h-[460px]" : "min-h-[200px] sm:min-h-[220px]",
      )}
    >
      {/* Text sits in its own block up top, never behind the photo, so both stay legible and the photo
          never gets cropped or stretched to fill the card. */}
      <div className={cn("relative z-10 shrink-0", big ? "p-6 pb-2 sm:p-7 sm:pb-3" : "p-5 pb-1.5 sm:p-6 sm:pb-2")}>
        {card.label && (
          <span className={cn("block font-semibold text-white", big ? "text-lg sm:text-xl" : "text-base")}>
            {card.label}
          </span>
        )}
        {card.highlight && (
          <span
            className={cn(
              "mt-1 block font-extrabold leading-none",
              highlightIsMetric ? "text-brand-green" : "text-white",
              big ? "text-3xl sm:text-4xl" : "text-xl sm:text-2xl",
            )}
          >
            {card.highlight}
          </span>
        )}
        {card.note && <span className="mt-1.5 block text-xs font-medium text-white/60 sm:text-sm">{card.note}</span>}
      </div>

      {/* The photo gets the rest of the card, fully visible (object-contain) instead of cropped/zoomed. */}
      <div className={cn("relative min-h-0 flex-1", big ? "px-4 pb-4 sm:px-5 sm:pb-5" : "px-3 pb-3 sm:px-4 sm:pb-4")}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={card.image}
          alt={card.label ?? ""}
          className="h-full w-full object-contain object-bottom transition-transform duration-700 ease-out group-hover:scale-105"
        />
      </div>
    </div>
  );
}
