// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const ok = (data: unknown) => new Response(JSON.stringify({ success: true, data }), { status: 200 });

function stubFetch() {
  const calls: { url: string; init: RequestInit }[] = [];
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string, init: RequestInit = {}) => {
      calls.push({ url, init });
      if (url.includes('/admin/service-faqs')) return ok([]);
      if (url === '/api/revalidate') return ok({});
      return new Response(JSON.stringify({ message: 'not found' }), { status: 404 });
    }),
  );
  return calls;
}

async function loadService() {
  vi.resetModules();
  return import('@/services/service-faq-service');
}

describe('serviceFaqService', () => {
  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('sends no id for a question not yet saved, and the real id for an existing one', async () => {
    const calls = stubFetch();
    const { serviceFaqService } = await loadService();

    await serviceFaqService.saveFaqs([
      { id: 'new-1', questionEn: 'Q1', answerEn: 'A1' },
      { id: '42', questionEn: 'Q2', answerEn: 'A2' },
    ]);

    const saveCall = calls.find((c) => c.url.endsWith('/admin/service-faqs') && c.init.method === 'PUT');
    const body = JSON.parse(saveCall!.init.body as string);
    expect(body[0].id).toBeNull();
    expect(body[1].id).toBe('42');
  });

  it('busts the public service-page cache after saving, deleting and resetting', async () => {
    const calls = stubFetch();
    const { serviceFaqService } = await loadService();

    await serviceFaqService.saveFaqs([]);
    await serviceFaqService.deleteFaq('7');
    await serviceFaqService.resetToDefault();

    const revalidateCalls = calls.filter((c) => c.url === '/api/revalidate');
    expect(revalidateCalls.length).toBe(3);
    expect(JSON.parse(revalidateCalls[0].init.body as string)).toEqual({ tags: ['service-page'] });
  });
});
