"use client";

import React, { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { ProductFilters } from "./ProductFilters";
import { ProductModelCard, isTricycle } from "./ProductModelCard";
import type { ProductFilters as ProductFiltersType, ProductModel } from "@/lib/types/products";
import { useProductFilters } from "@/hooks/useProductFilters";
import { groupProductsByCategory } from "@/lib/data/product-models";
import { categoryName, filtersFromSearchParams, type CatalogCategory } from "@/lib/products/category-filter";
import { groupLabel, type ProductMenuGroup } from "@/lib/product-menu/groups";
import { cn } from "@/lib/utils";
import { Loader2 } from "lucide-react";

// Display order of the usual categories; any other category follows after these.
const CATEGORY_ORDER = ["underbone", "standard", "street", "sport", "touring", "offroad", "scooter", "atv", "tricycle"];

const orderOf = (slug: string) => {
  const at = CATEGORY_ORDER.indexOf(slug);
  return at === -1 ? CATEGORY_ORDER.length : at;
};

interface ProductsContentProps {
  initialProducts?: ProductModel[];
  categories?: CatalogCategory[];
  menuGroups?: ProductMenuGroup[];
}

const NO_CATEGORIES: CatalogCategory[] = [];
const NO_GROUPS: ProductMenuGroup[] = [];

export function ProductsContent({
  initialProducts = [],
  categories = NO_CATEGORIES,
  menuGroups = NO_GROUPS,
}: ProductsContentProps) {
  const t = useTranslations("products");
  const locale = useLocale();
  const searchParams = useSearchParams();
  const [prevParams, setPrevParams] = useState(searchParams.toString());
  const [filters, setFilters] = useState<ProductFiltersType>(() => filtersFromSearchParams(searchParams));

  // Sync filters when URL search params change externally (e.g. nav links)
  if (searchParams.toString() !== prevParams) {
    setPrevParams(searchParams.toString());
    setFilters(filtersFromSearchParams(searchParams));
  }

  const { products, filteredProducts, loading } = useProductFilters(filters, initialProducts, categories);
  const groupedProducts = groupProductsByCategory(filteredProducts);
  const sections = Object.keys(groupedProducts).sort((a, b) => orderOf(a) - orderOf(b) || a.localeCompare(b));

  const typeOptions = useMemo(() => {
    const labelOf = (slug: string) =>
      categoryName(slug, categories, locale) ?? (t.has(`categories.${slug}`) ? t(`categories.${slug}`) : slug);
    const slugs = Array.from(new Set(products.map((p) => p.category)));
    const options = slugs
      .sort((a, b) => orderOf(a) - orderOf(b) || a.localeCompare(b))
      .map((slug) => ({ value: slug, label: labelOf(slug) }));
    // Arrived from a menu link to a whole group, or to a type with no products: show what is being filtered on.
    if (filters.type && !slugs.includes(filters.type)) {
      const group = menuGroups.find((g) => g.id === filters.type);
      options.unshift({ value: filters.type, label: group ? groupLabel(group, locale) : labelOf(filters.type) });
    }
    return options;
  }, [products, categories, menuGroups, filters.type, locale, t]);

  const labelFor = (slug: string) => typeOptions.find((o) => o.value === slug)?.label ?? slug;

  return (
    <main className="min-h-screen bg-white pb-32 overflow-x-hidden">
      <ProductFilters filters={filters} onFilterChange={setFilters} typeOptions={typeOptions} products={products} />

      <div className="max-w-[1360px] mx-auto px-4 sm:px-10 py-12 sm:py-16">
        {loading ? (
          <div className="flex justify-center py-24" role="status" aria-label={t("loading")}>
            <Loader2 className="w-8 h-8 text-brand-green animate-spin" />
          </div>
        ) : (
          <div className="space-y-20 sm:space-y-24">
            {sections.map((category) => (
              <section key={category}>
                <h2 className="mb-7 text-3xl font-normal text-zinc-800 sm:mb-10 sm:text-4xl lg:text-[44px] lg:leading-tight">
                  {labelFor(category)}
                </h2>

                {/* Plain markup on purpose: the cards are in the server's HTML and must show before scripts run. */}
                <div
                  className={cn(
                    "grid grid-cols-1 gap-x-6 sm:grid-cols-2 sm:gap-x-8 lg:grid-cols-3 lg:gap-x-14",
                    // Tricycles stand further below their card, so their rows need more room.
                    isTricycle(category) ? "gap-y-24 pb-16 lg:gap-y-28" : "gap-y-10 pb-5 lg:gap-y-14",
                  )}
                >
                  {groupedProducts[category].map((product) => (
                    <ProductModelCard key={product.id} product={product} />
                  ))}
                </div>
              </section>
            ))}

            {filteredProducts.length === 0 && (
              <div className="flex flex-col items-center gap-6 py-20 text-center">
                <p className="text-lg text-zinc-500">{t("noResults")}</p>
                <button
                  type="button"
                  onClick={() => setFilters({})}
                  className="min-h-11 cursor-pointer rounded-full border border-zinc-300 px-6 text-sm font-medium text-zinc-700 transition-colors hover:border-brand-green hover:text-brand-green"
                >
                  {t("showAll")}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </main>
  );
}
