// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';

/** A minimal fake of the one XHR surface services/media.ts actually uses, so the test can inspect what
 *  was sent without a real network call. Real XHR progress/auth wiring is covered by reading the
 *  implementation; this just needs to capture the FormData and resolve as a successful upload. */
function stubXhr() {
  const calls: { formData: FormData }[] = [];
  class FakeXhr {
    upload = { onprogress: null as ((e: ProgressEvent) => void) | null };
    onload: (() => void) | null = null;
    onerror: (() => void) | null = null;
    ontimeout: (() => void) | null = null;
    status = 200;
    responseText = JSON.stringify({ success: true, data: { url: '/uploads/x.jpg', filename: 'x.jpg' } });
    timeout = 0;
    withCredentials = false;
    open() {}
    setRequestHeader() {}
    send(formData: FormData) {
      calls.push({ formData });
      this.upload.onprogress?.({ lengthComputable: true, loaded: 50, total: 100 } as ProgressEvent);
      this.upload.onprogress?.({ lengthComputable: true, loaded: 100, total: 100 } as ProgressEvent);
      this.onload?.();
    }
  }
  vi.stubGlobal('XMLHttpRequest', FakeXhr);
  return calls;
}

describe('uploadMediaFile', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.doUnmock('@/lib/media/compress-image');
    vi.resetModules();
  });

  it('uploads whatever compressImage returns, not the original file untouched', async () => {
    const calls = stubXhr();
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

  it('reports upload progress as bytes are sent', async () => {
    stubXhr();
    vi.resetModules();
    const { uploadMediaFile } = await import('@/services/media');
    const file = new File(['small'], 'photo.jpg', { type: 'image/jpeg' });

    const progress: number[] = [];
    await uploadMediaFile(file, (p) => progress.push(p));

    expect(progress).toEqual([50, 100]);
  });

  it('refreshes an expired session and retries the upload once, instead of failing on the first 401', async () => {
    let attempt = 0;
    class FlakyXhr {
      upload = { onprogress: null };
      onload: (() => void) | null = null;
      status = 0;
      responseText = '';
      timeout = 0;
      withCredentials = false;
      open() {}
      setRequestHeader() {}
      send() {
        attempt += 1;
        this.status = attempt === 1 ? 401 : 200;
        this.responseText =
          attempt === 1
            ? JSON.stringify({ message: 'Access token expired' })
            : JSON.stringify({ success: true, data: { url: '/uploads/retried.jpg', filename: 'x.jpg' } });
        this.onload?.();
      }
    }
    vi.stubGlobal('XMLHttpRequest', FlakyXhr);
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(JSON.stringify({ success: true, data: { accessToken: 'new-token' } }), { status: 200 })),
    );

    vi.resetModules();
    const { uploadMediaFile } = await import('@/services/media');
    const url = await uploadMediaFile(new File(['x'], 'photo.jpg', { type: 'image/jpeg' }));

    expect(url).toBe('/uploads/retried.jpg');
    expect(attempt).toBe(2);
  });
});
