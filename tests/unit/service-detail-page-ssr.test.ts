import { describe, expect, it, vi } from 'vitest';
import React from 'react';
import { renderToString } from 'react-dom/server';
import { NextIntlClientProvider } from 'next-intl';
import type { CategoryData } from '@/lib/service/build-category-data';

// `createNavigation`'s Link pulls in next/navigation's client-only exports, which this test's plain
// node environment (no Next.js runtime) cannot resolve; swap in a plain anchor for this render test.
vi.mock('@/lib/i18n/navigation', () => ({
  Link: ({ children, ...props }: Record<string, unknown> & { children?: React.ReactNode }) =>
    React.createElement('a', props, children),
}));

const { ServiceDetailPage } = await import('@/components/service/ServiceDetailPage');

const messages = {
  serviceDetail: {
    back: 'Back to Services',
    tag: 'Support Center',
    desc: 'Support description',
    manuals: 'Product Manuals',
    videos: 'Assembly Guides',
    noCategories: 'No categories are available for this section yet. Please check back soon.',
  },
};

/**
 * A category list that is empty on day one (nothing migrated yet) or because the category fetch
 * failed must render a calm empty state, not throw while reading properties off `data[undefined]`.
 */
describe('ServiceDetailPage on the server', () => {
  const Provider = NextIntlClientProvider as unknown as React.ComponentType<{
    locale: string;
    messages: object;
    children?: React.ReactNode;
  }>;

  const render = (data: Record<string, CategoryData>) =>
    renderToString(
      React.createElement(
        Provider,
        { locale: 'en', messages },
        React.createElement(ServiceDetailPage, {
          title: 'Two-Wheeler Support',
          data,
          heroImage: '/fallback.png',
        }),
      ),
    );

  it('renders an empty state instead of throwing when no categories are configured', () => {
    expect(() => render({})).not.toThrow();
    expect(render({})).toContain('No categories are available');
  });

  it('still renders manual cards when a category has real data', () => {
    const data: Record<string, CategoryData> = {
      underbone: {
        title: 'Underbone',
        manuals: [
          { id: 'm1', title: 'Underbone Manual', description: '', pdfUrl: '/a.pdf', imageUrl: '/p1.png', size: '', updated: '' },
        ],
        videos: [],
        images: ['/p1.png'],
      },
    };

    const html = render(data);
    expect(html).toContain('Underbone Manual');
  });
});
