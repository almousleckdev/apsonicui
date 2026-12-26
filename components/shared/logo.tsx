import React from "react";
import Image from "next/image";
import { useLocale } from "next-intl";
import { HERO_SLOGAN } from "@/lib/constants";
import { Link } from "@/lib/i18n/navigation";
import { cn } from "@/lib/utils";

export interface LogoProps {
  className?: string;
  showTagline?: boolean;
  size?: "sm" | "md" | "lg";
}

export const Logo: React.FC<LogoProps> = ({
  className,
  showTagline = false,
  size = "md",
}) => {
  const sizeClasses = {
    sm: { image: "h-4 w-auto", tagline: "text-[10px] mt-0.5" },
    md: { image: "h-5 w-auto", tagline: "text-xs mt-0.5" },
    lg: { image: "h-7 w-auto", tagline: "text-sm mt-1" },
  };

  const locale = useLocale();
  const currentSize = sizeClasses[size];

  return (
    <Link
      href="/"
      className={cn(
        "flex flex-col items-center group transition-opacity hover:opacity-90",
        className,
      )}
    >
      <div className="relative flex-shrink-0">
        <Image
          src="/images/logo/apsoniclogo-green.png"
          alt="APSONIC Logo"
          width={163}
          height={24}
          className={cn(
            currentSize.image,
            "object-contain transition-transform group-hover:scale-105",
          )}
          priority
        />
      </div>
      {showTagline && (
        <span
          className={cn(
            currentSize.tagline,
            "font-medium transition-colors text-white/70 hidden sm:block text-center whitespace-nowrap",
          )}
        >
          {HERO_SLOGAN[locale as keyof typeof HERO_SLOGAN] ?? HERO_SLOGAN.en}
        </span>
      )}
    </Link>
  );
};
