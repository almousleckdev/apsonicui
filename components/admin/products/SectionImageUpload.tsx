import React, { useState } from 'react';
import Image from 'next/image';
import { AlertTriangle, Upload, X, Loader2 } from 'lucide-react';
import { mediaService } from '@/services/media';
import { UnsupportedImageError, type BackgroundResult } from '@/lib/media/compress-image';
import { useToast } from '@/components/ui/Toast';
import { T } from '@/components/admin/T';
import { useAdminText } from '@/context/AdminTextContext';

interface SectionImageUploadProps {
  label: React.ReactNode;
  description?: React.ReactNode;
  value?: string;
  onChange: (url: string) => void;
  accept?: string;
  /** For pictures of the bike alone: a plain background is removed, whatever the file type. */
  cutOut?: boolean;
  /** Removes the empty space around the bike so all models show at an even size. */
  trimTransparent?: boolean;
}

export const SectionImageUpload: React.FC<SectionImageUploadProps> = ({
  label,
  description,
  value,
  onChange,
  accept = 'image/*,video/*',
  cutOut = false,
  trimTransparent = false,
}) => {
  const { toast } = useToast();
  const { t } = useAdminText();
  const [uploading, setUploading] = useState(false);
  const [background, setBackground] = useState<BackgroundResult | null>(null);
  const [original, setOriginal] = useState<File | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const isVideo = value?.match(/\.(mp4|webm|ogg|mov)$/i) || value?.startsWith('data:video');

  const upload = async (file: File, removeBackground: boolean) => {
    setUploading(true);
    setProgress(0);
    try {
      let result: BackgroundResult | null = null;
      const res = await mediaService.uploadFile(file, setProgress, {
        trimTransparent,
        removeBackground,
        onBackground: (r) => { result = r; },
      });
      if (res?.fileUrl) {
        onChange(res.fileUrl);
        setBackground(result);
        setOriginal(result === 'removed' ? file : null);
        toast.success(t('products.upload.done'));
      }
    } catch (err) {
      const reason = err instanceof UnsupportedImageError
        ? t('products.upload.unsupported')
        : err instanceof Error ? err.message : String(err);
      toast.error(t('products.upload.failed', { reason }));
    } finally {
      setUploading(false);
      setProgress(null);
    }
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) await upload(file, cutOut);
  };

  return (
    <div className="space-y-3 bg-zinc-50 border border-zinc-200/80 rounded-2xl p-4 transition-all">
      <div className="flex items-center justify-between gap-3">
        <div>
          <label className="block text-zinc-900 font-bold text-xs">{label}</label>
          {description && <p className="text-2xs text-zinc-500">{description}</p>}
        </div>
        <button 
          type="button" 
          disabled={uploading}
          onClick={() => fileInputRef.current?.click()}
          className="cursor-pointer bg-brand-green hover:bg-emerald-700 text-white px-3.5 py-1.5 rounded-xl flex items-center gap-1.5 text-2xs font-bold shadow-sm transition-all shrink-0"
        >
          {uploading ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Upload className="w-3.5 h-3.5" />
          )}
          <span>{uploading && progress !== null ? `${progress}%` : <T id="products.upload.button" />}</span>
        </button>
        <input 
          type="file" 
          accept={accept} 
          onChange={handleUpload} 
          disabled={uploading} 
          className="hidden" 
          ref={fileInputRef} 
        />
      </div>

      {/* Visual Live Preview Box */}
      {value && (
        <div className="relative rounded-xl overflow-hidden border border-zinc-200 bg-zinc-950/5 flex items-center justify-center min-h-[140px] max-h-[260px] group">
          {isVideo ? (
            <video
              src={value}
              controls
              className="w-full h-full max-h-[260px] object-contain rounded-xl"
            />
          ) : (
            <div className="relative w-full h-48 bg-zinc-100 flex items-center justify-center">
              <Image
                src={value}
                alt=""
                fill
                className="object-contain p-2"
                unoptimized
              />
            </div>
          )}
          <button
            type="button"
            onClick={() => {
              onChange('');
              setBackground(null);
              setOriginal(null);
            }}
            className="absolute top-2 right-2 p-1.5 bg-black/60 hover:bg-black/80 text-white rounded-full transition-opacity opacity-80 hover:opacity-100 shadow-md cursor-pointer"
            title={t('products.upload.remove')} aria-label={t('products.upload.remove')}
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {value && background === 'removed' && original && (
        <p role="status" className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-900">
          <span><T id="products.upload.backgroundRemoved" /></span>
          <button
            type="button"
            disabled={uploading}
            onClick={() => upload(original, false)}
            className="font-bold underline underline-offset-2 cursor-pointer disabled:opacity-50"
          >
            <T id="products.upload.keepBackground" />
          </button>
        </p>
      )}
      {value && background === 'kept' && (
        <p role="alert" className="flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span><T id="products.upload.backgroundKept" /></span>
        </p>
      )}

      {/* Direct URL or Relative Path Input */}
      <input
        type="text"
        value={value || ''}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
          }
        }}
        placeholder={t('products.upload.placeholder')}
        className="w-full px-3 py-2 border border-zinc-200 rounded-xl bg-white text-xs text-zinc-900 focus:outline-none focus:ring-2 focus:ring-brand-green/20"
      />
    </div>
  );
};
