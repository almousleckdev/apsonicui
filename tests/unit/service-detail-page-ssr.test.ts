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
    comingSoon: 'Manuals and videos for this category are coming soon.',
  },
};

/**
 * A category with neither manuals nor videos yet (nothing migrated/authored) must render a calm
 * empty state, not throw while reading properties off a half-populated CategoryData.
 */
describe('ServiceDetailPage on the server', () => {
  const Provider = NextIntlClientProvider as unknown as React.ComponentType<{
    locale: string;
    messages: object;
    children?: React.ReactNode;
  }>;

  const render = (data: CategoryData | null) =>
    renderToString(
      React.createElement(
        Provider,
        { locale: 'en', messages },
        React.createElement(ServiceDetailPage, {
          title: 'Underbone',
          data,
          heroImage: '/fallback.png',
        }),
      ),
    );

  it('renders an empty state instead of throwing when there is no category data', () => {
    expect(() => render(null)).not.toThrow();
    expect(render(null)).toContain('No categories are available');
  });

  it('keeps the hero, title and back link when the category has neither manuals nor videos yet, with a coming-soon message instead of the no-categories text', () => {
    const data: CategoryData = { title: 'Underbone', manuals: [], videos: [], images: [] };
    const html = render(data);
    expect(html).toContain('Underbone');
    expect(html).toContain('Back to Services');
    expect(html).toContain('coming soon');
    expect(html).not.toContain('No categories are available');
  });

  it('shows manual cards by default when manuals exist', () => {
    const data: CategoryData = {
      title: 'Underbone',
      manuals: [
        { id: 'm1', title: 'Underbone Manual', description: '', pdfUrl: '/a.pdf', imageUrl: '/p1.png', size: '', updated: '' },
      ],
      videos: [],
      images: ['/p1.png'],
    };
    expect(render(data)).toContain('Underbone Manual');
  });

  it('shows video cards by default when there are videos but no manuals', () => {
    const data: CategoryData = {
      title: 'Underbone',
      manuals: [],
      videos: [{ id: 'v1', title: 'Install Guide', description: '', thumbnail: '/t.png', youtubeId: 'abc123' }],
      images: [],
    };
    expect(render(data)).toContain('Install Guide');
  });
});
