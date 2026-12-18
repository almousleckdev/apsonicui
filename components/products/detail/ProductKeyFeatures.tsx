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
        "group relative flex flex-col overflow-hidden rounded-2xl bg-zinc-800",
        big ? "min-h-[300px] sm:row-span-2 sm:min-h-[460px]" : "min-h-[200px] sm:min-h-[220px]",
      )}
    >
      {/* Text sits on its own gradient scrim over the photo (not in a separate block above it), so the
          photo can fill the entire card edge-to-edge instead of being squeezed into a smaller inset box. */}
      <div
        className={cn(
          "pointer-events-none absolute inset-x-0 top-0 z-10 bg-gradient-to-b from-black/70 via-black/25 to-transparent",
          big ? "p-6 pb-10 sm:p-7 sm:pb-14" : "p-5 pb-8 sm:p-6 sm:pb-10",
        )}
      >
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

      {/* The photo fills the whole card, no inset margin or letterboxing: object-cover crops to fit
          instead of object-contain, which left big dead black bars whenever the uploaded photo's own
          aspect ratio didn't match the card. A lighter zinc-800 floor (not near-black) keeps even a
          dark studio shot readable against the card itself. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={card.image}
        alt={card.label ?? ""}
        className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
      />
    </div>
  );
}
