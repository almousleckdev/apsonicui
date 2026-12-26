import { ApiError, BASE_URL, refreshSession } from './api-client';
import { tokenStorage } from './token-storage';
import { compressImage, type CompressImageOptions } from '@/lib/media/compress-image';
import type { ApiResponse, ApiErrorResponse } from '@/lib/types/api';

interface UploadedMedia {
  url: string;
  filename: string;
}

const UPLOAD_TIMEOUT_MS = 120_000; // videos can be up to 50 MB

/**
 * Fires one XHR upload of `formData` under `/admin/media/upload`, reporting byte-level progress as it goes.
 * A large video can take a while over a real-world connection, and `fetch` has no reliable, widely-supported
 * way to report upload progress — `XMLHttpRequest.upload.onprogress` does, so this is the one call in the app
 * that reaches for it instead of `apiClient`. Everything else (bearer token, session refresh on an expired
 * access token, error shape) is reused from api-client rather than reimplemented here.
 */
interface XhrOutcome {
  status: number;
  /** Raw parsed JSON body, shaped like ApiResponse<UploadedMedia> on success or ApiErrorResponse on failure. */
  body?: unknown;
}

function uploadWithProgress(formData: FormData, token: string | null, onProgress?: (percent: number) => void): Promise<XhrOutcome> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `${BASE_URL}/admin/media/upload`);
    xhr.withCredentials = true;
    xhr.timeout = UPLOAD_TIMEOUT_MS;
    if (token) xhr.setRequestHeader('Authorization', `Bearer ${token}`);

    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable && onProgress) onProgress(Math.round((e.loaded / e.total) * 100));
    };
    xhr.onerror = () => reject(new ApiError('Network error during upload', 0));
    xhr.ontimeout = () => reject(new ApiError('Upload timed out', 0));
    xhr.onload = () => {
      let body: unknown;
      try {
        body = JSON.parse(xhr.responseText);
      } catch {
        // Empty or non-JSON body (e.g. a proxy error page) — status alone decides below.
      }
      resolve({ status: xhr.status, body });
    };
    xhr.send(formData);
  });
}

/**
 * Uploads a file with the same treatment as every other admin call: bearer token, automatic session refresh
 * on 401 (access tokens are short-lived), and consistent errors — plus live progress, which a plain fetch
 * upload cannot report. The backend validates the real content type; the server's message is surfaced in
 * the thrown error.
 */
export async function uploadMediaFile(
  file: File,
  onProgress?: (percent: number) => void,
  options?: CompressImageOptions,
): Promise<string> {
  const toSend = await compressImage(file, options);
  const formData = new FormData();
  formData.append('file', toSend);

  let outcome = await uploadWithProgress(formData, tokenStorage.getAccessToken(), onProgress);

  if (outcome.status === 401) {
    const newToken = await refreshSession(); // throws ApiError('Session expired') if the session is really gone
    outcome = await uploadWithProgress(formData, newToken, onProgress);
  }

  if (outcome.status < 200 || outcome.status >= 300 || !outcome.body) {
    const details = outcome.body as ApiErrorResponse | undefined;
    throw new ApiError(details?.message ?? `Upload failed (${outcome.status})`, outcome.status, details);
  }

  const url = (outcome.body as ApiResponse<UploadedMedia>).data?.url;
  if (!url) {
    throw new Error('Upload succeeded but the server returned no file URL');
  }
  return url;
}

export const mediaService = {
  uploadFile: async (file: File, onProgress?: (percent: number) => void, options?: CompressImageOptions) => {
    const fileUrl = await uploadMediaFile(file, onProgress, options);
    return { fileUrl };
  },
};
