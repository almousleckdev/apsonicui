'use client';

import { useEffect, useRef } from 'react';
import { productService } from '@/services/product';

/** Records one page view per mount. Renders nothing. */
export function ProductViewTracker({ productId }: { productId: number }) {
  const recorded = useRef(false);

  useEffect(() => {
    if (recorded.current) return;
    recorded.current = true;
    productService.incrementViews(String(productId));
  }, [productId]);

  return null;
}
