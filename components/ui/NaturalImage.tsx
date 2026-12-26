import React from "react";
import Image from "next/image";
import { bypassImageOptimizer } from "@/lib/media/safe-path";
import { cn } from "@/lib/utils";

interface NaturalImageProps {
  src: string;
  alt: string;
  sizes: string;
  className?: string;
}

/**
 * A full-width picture in its own shape, for uploads whose dimensions are not known. Width and height 0 with the
 * size set in CSS is how next/image is told that; the visitor still gets a resized copy, not the original file.
 */
export const NaturalImage: React.FC<NaturalImageProps> = ({ src, alt, sizes, className }) => (
  <Image
    src={src}
    alt={alt}
    width={0}
    height={0}
    sizes={sizes}
    unoptimized={bypassImageOptimizer(src)}
    className={cn("block h-auto w-full", className)}
  />
);
