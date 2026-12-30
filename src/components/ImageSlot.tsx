import { useState } from 'react';
import { ImagePlus } from 'lucide-react';
import { HOME_MEDIA_DIR } from '@/content/homeMedia';
import { cn } from '@/lib/utils';

export const mediaUrl = (file: string) => (/^(https?:|data:|\/)/.test(file) ? file : HOME_MEDIA_DIR + file);

/**
 * A picture that you add later. Shows the image when the file exists; until then it shows an
 * empty box with the file name and best size, so you know exactly what to upload.
 */
export function ImageSlot({ file, alt, size, className, tone = 'light', imgClassName }: {
  file: string; alt: string; size?: string; className?: string; tone?: 'light' | 'dark'; imgClassName?: string;
}) {
  const [missing, setMissing] = useState(!file);
  if (!missing) {
    return <img src={mediaUrl(file)} alt={alt} loading="lazy" decoding="async" onError={() => setMissing(true)}
      className={cn('h-full w-full object-cover', imgClassName, className)} />;
  }
  return (
    <div role="img" aria-label={alt} title={file ? `Add ${HOME_MEDIA_DIR}${file}` : 'Add an image'}
      className={cn('flex h-full w-full flex-col items-center justify-center gap-1.5 border-2 border-dashed p-3 text-center',
        tone === 'dark' ? 'border-white/25 bg-white/[0.04] text-white/70' : 'border-black/15 bg-black/[0.03] text-current', className)}>
      <ImagePlus className="h-7 w-7 opacity-70" aria-hidden="true" />
      <span className="text-xs font-semibold">Add image</span>
      {size && <span className="text-[11px] opacity-70">{size}</span>}
      {file && <span className="max-w-full break-all font-mono text-[10px] opacity-60">{file}</span>}
    </div>
  );
}
