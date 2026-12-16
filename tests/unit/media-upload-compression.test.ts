// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';

function stubFetch() {
  const calls: { url: string; formData: FormData }[] = [];
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string, init: RequestInit = {}) => {
      calls.push({ url, formData: init.body as FormData });
      return new Response(JSON.stringify({ success: true, data: { url: '/uploads/x.jpg', filename: 'x.jpg' } }), { status: 200 });
    }),
  );
  return calls;
}

describe('uploadMediaFile', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.doUnmock('@/lib/media/compress-image');
    vi.resetModules();
  });

  it('uploads whatever compressImage returns, not the original file untouched', async () => {
    const calls = stubFetch();
    const compressed = new File(['small'], 'compressed.jpg', { type: 'image/jpeg' });
    vi.doMock('@/lib/media/compress-image', () => ({
      compressImage: vi.fn(async () => compressed),
    }));

    vi.resetModules();
    const { uploadMediaFile } = await import('@/services/media');
    const original = new File([new Uint8Array(5_000_000)], 'photo.jpg', { type: 'image/jpeg' });

    await uploadMediaFile(original);

    const uploadedFile = calls[0].formData.get('file') as File;
    expect(uploadedFile.name).toBe('compressed.jpg');
  });
});
