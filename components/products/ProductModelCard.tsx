"use client";

import React from "react";
import Image from "next/image";
import type { ProductModel } from "@/lib/types/products";
import { buildProductDetailUrl } from "@/lib/data/products";
import { Link } from "@/lib/i18n/navigation";
import { cn } from "@/lib/utils";

interface ProductModelCardProps {
  product: ProductModel;
  className?: string;
}

/**
 * Where the picture sits on the card, as a share of the card itself (measured from the approved design), so the
 * proportions hold at every screen size. The picture is fitted inside this box and stands on its bottom edge, a
 * little below the grey card. Both boxes start under the model name, which a picture must never cover.
 *
 * There are only two: long cargo vehicles, and everything else. Do not add per-model exceptions; a model whose
 * picture looks wrong needs a better-cropped picture.
 */
const PICTURE_BOX = {
  motorcycle: "left-[9%] right-[9%] top-[19%] bottom-[-8%]",
  tricycle: "left-[4%] right-[1%] top-[20%] bottom-[-28%]",
} as const;

export const isTricycle = (category: string) => category.includes("tricycle");

export const ProductModelCard: React.FC<ProductModelCardProps> = ({ product, className }) => {
  const box = isTricycle(product.category) ? PICTURE_BOX.tricycle : PICTURE_BOX.motorcycle;

  return (
    <Link
      href={buildProductDetailUrl(product.id, product.category)}
      className={cn(
        "group @container relative block aspect-[1.61/1] w-full rounded-[10px] bg-[#EEEEEE] outline-none",
        "focus-visible:ring-2 focus-visible:ring-brand-green focus-visible:ring-offset-4",
        className,
      )}
    >
      {/* Sized from the card's own width, so the longest names stay on one line on phones and desktops alike. */}
      <span className="absolute left-[7.5%] right-[4%] top-[8.5%] z-20 truncate text-[clamp(14px,5.6cqw,22px)] leading-tight tracking-wide text-zinc-800 transition-colors duration-300 group-hover:text-brand-green">
        {product.model}
      </span>

      <span
        className={cn(
          "pointer-events-none absolute z-10 block origin-bottom transition-transform duration-500 ease-out motion-safe:group-hover:scale-[1.03]",
          box,
        )}
      >
        <Image
          src={product.image}
          alt={product.model}
          fill
          className="object-contain object-bottom drop-shadow-[0_6px_6px_rgba(0,0,0,0.10)]"
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 400px"
        />
      </span>
    </Link>
  );
};
