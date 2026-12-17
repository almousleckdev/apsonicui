"use client";

import React from "react";
import Image from "next/image";
import {
  motion,
  AnimatePresence,
  useReducedMotion,
  type PanInfo,
} from "framer-motion";
import { useCarousel } from "@/hooks/useCarousel";
import { ENTERPRISE_EASE, PREMIUM_SPRING } from "@/lib/constants/animations";
import { CAROUSEL_CONFIG } from "@/lib/constants";
import type { ProductStorySplitContent } from "@/lib/data/product-detail";

interface ProductStorySplitProps {
  content: ProductStorySplitContent;
  productId: string;
}

export const ProductStorySplit: React.FC<ProductStorySplitProps> = ({
  content,
}) => {
  const { title, description, background, variants = [] } = content;
  const reduceMotion = useReducedMotion();

  const {
    currentIndex,
    isPaused,
    goToSlide,
    nextSlide,
    prevSlide,
    pause,
    resume,
  } = useCarousel({
    itemsCount: Math.max(1, variants.length),
    autoPlay: true,
    interval: CAROUSEL_CONFIG.defaultInterval,
  });

  if (!variants || variants.length === 0) {
    return null;
  }

  const current = variants[currentIndex] || variants[0];
  const next = variants[(currentIndex + 1) % variants.length] || current;
  const canSwipe = variants.length > 1;

  const handleDragEnd = (
    _event: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo,
  ) => {
    const threshold = 80;
    if (info.offset.x < -threshold) nextSlide();
    else if (info.offset.x > threshold) prevSlide();
    resume();
  };

  return (
    <section
      className="isolate relative z-0 w-full overflow-hidden bg-white py-20 sm:py-28"
      onMouseEnter={pause}
      onMouseLeave={resume}
    >
      {/* Decorative background, admin-uploaded per product — a graphic (e.g. a flame/wave motif) that
          bleeds in from the bottom-left corner, the way the reference design places it, rather than a
          full-bleed wash: object-contain keeps its real shape instead of stretching or cropping it. */}
      {background && (
        <div className="pointer-events-none absolute -bottom-6 left-0 z-0 h-[70%] w-full max-w-xl opacity-70 sm:max-w-2xl">
          <Image src={background} alt="" fill className="object-contain object-left-bottom" priority={false} />
        </div>
      )}

      {/* A custom, lighter header rather than the shared all-caps SectionHeader — the reference design here
          uses title case and a lighter weight, and this section's look shouldn't ripple into every other
          section that shares that component. */}
      <motion.div
        initial={reduceMotion ? false : { opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.3 }}
        className="relative z-10 mx-auto max-w-3xl px-4 text-center sm:px-6 lg:px-8"
      >
        <h2 className="text-3xl font-extrabold tracking-tight text-zinc-950 sm:text-4xl lg:text-5xl">{title}</h2>
        {description && (
          <p className="mx-auto mt-5 max-w-2xl text-sm font-medium leading-relaxed text-zinc-500 sm:text-base">
            {description}
          </p>
        )}
      </motion.div>

      <div className="relative mt-4 h-72 w-full sm:h-96 lg:h-[28rem]">
        {/* Next variant peeking in from the right edge */}
        {canSwipe && (
          <div className="pointer-events-none absolute inset-y-0 right-0 z-0 w-full max-w-3xl translate-x-[55%] opacity-25 sm:translate-x-[50%]">
            <Image
              src={next.image || "/categories/弯梁车/AP110-A PLUS(白).png"}
              alt=""
              fill
              className="object-contain"
              sizes="60vw"
            />
          </div>
        )}

        {/* Active variant - draggable on touch/mouse to swipe between colors */}
        <motion.div
          className="relative z-10 mx-auto h-full w-full max-w-3xl"
          drag={canSwipe ? "x" : false}
          dragElastic={0.15}
          dragConstraints={{ left: 0, right: 0 }}
          onPointerDown={pause}
          onDragEnd={handleDragEnd}
          style={{ cursor: canSwipe ? "grab" : undefined }}
        >
          <AnimatePresence initial={false} mode="wait">
            <motion.div
              key={current.id || currentIndex}
              initial={reduceMotion ? false : { opacity: 0, x: 160 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -160 }}
              transition={{ duration: 0.7, ease: ENTERPRISE_EASE }}
              className="absolute inset-0"
            >
              <motion.div
                className="absolute inset-0"
                animate={reduceMotion ? undefined : { scale: [1, 1.05, 1] }}
                transition={{ duration: 10, ease: "easeInOut", repeat: Infinity }}
              >
                <Image
                  src={current.image || "/categories/弯梁车/AP110-A PLUS(白).png"}
                  alt={`APSONIC Product Detail Variant - ${current.colorLabel}`}
                  fill
                  priority
                  className="pointer-events-none object-contain"
                  sizes="(max-width: 640px) 100vw, 60vw"
                />
              </motion.div>
            </motion.div>
          </AnimatePresence>
        </motion.div>
      </div>

      {/* Color-swatch indicator pills */}
      {variants.length > 1 && (
        <div className="relative z-10 mt-6 flex items-center justify-center gap-3">
          {variants.map((variant, i) => {
            const isActive = i === currentIndex;
            return (
              <button
                key={variant.id || `var-${i}`}
                type="button"
                aria-label={`Show ${variant.colorLabel} color`}
                aria-current={isActive}
                onClick={() => goToSlide(i)}
                className="p-1.5 cursor-pointer outline-none"
              >
                <motion.span
                  layout
                  animate={{ width: isActive ? 36 : 10 }}
                  transition={PREMIUM_SPRING}
                  className="block h-2.5 overflow-hidden rounded-full bg-black/10"
                >
                  {isActive ? (
                    <motion.span
                      key={`${currentIndex}-${isPaused}`}
                      initial={{ width: "0%" }}
                      animate={{ width: isPaused ? "0%" : "100%" }}
                      transition={
                        isPaused
                          ? { duration: 0.2 }
                          : {
                              duration: CAROUSEL_CONFIG.defaultInterval / 1000,
                              ease: "linear",
                            }
                      }
                      className="block h-full rounded-full"
                      style={{ backgroundColor: variant.dotColor }}
                    />
                  ) : (
                    <span
                      className="block h-full w-full rounded-full"
                      style={{ backgroundColor: variant.dotColor }}
                    />
                  )}
                </motion.span>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
};
