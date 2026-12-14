"use client";

import { useEffect, useState, useMemo } from "react";
import { filterProducts, mapProductListItemsToModels } from "@/lib/data/product-models";
import { productService } from "@/services/product";
import type { ProductFilters as ProductFiltersType, ProductModel } from "@/lib/types/products";

/**
 * `initialProducts` comes from the server-rendered page (see app/[locale]/products/page.tsx), so the catalog is
 * already in the first response's HTML. A client fetch only runs as a fallback when that SSR data is missing.
 */
export const useProductFilters = (filters: ProductFiltersType, initialProducts: ProductModel[] = []) => {
  const [liveProducts, setLiveProducts] = useState<ProductModel[]>(initialProducts);
  const [loading, setLoading] = useState(initialProducts.length === 0);

  useEffect(() => {
    if (initialProducts.length > 0) return;
    let isMounted = true;
    productService.getProducts({ size: 100 }).then((items) => {
      if (isMounted) {
        setLiveProducts(items && items.length > 0 ? mapProductListItemsToModels(items) : []);
        setLoading(false);
      }
    });

    return () => {
      isMounted = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filteredProducts = useMemo(() => {
    return filterProducts(liveProducts, filters);
  }, [liveProducts, filters]);

  return { filteredProducts, loading };
};
