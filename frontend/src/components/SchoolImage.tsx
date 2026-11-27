import { useState } from 'react';
import { ImageOff } from 'lucide-react';
import { cn } from '../lib/utils';

interface SchoolImageProps {
  src: string;
  alt: string;
  aspectClassName?: string;
  className?: string;
  caption?: string;
  priority?: boolean;
  showIllustrativeLabel?: boolean;
}

export function SchoolImage({
  src,
  alt,
  aspectClassName = 'aspect-[16/10]',
  className,
  caption,
  priority = false,
  showIllustrativeLabel = true,
}: SchoolImageProps) {
  const [loaded, setLoaded] = useState(false);
  const [errored, setErrored] = useState(false);

  return (
    <figure className={cn('group relative overflow-hidden bg-cream-100', className)}>
      <div className={cn('relative w-full overflow-hidden', aspectClassName)}>
        {!loaded && !errored && (
          <div
            aria-hidden="true"
            className="absolute inset-0 animate-pulse bg-gradient-to-br from-cream-100 to-slate-200"
          />
        )}

        {errored ? (
          <div className="flex h-full w-full flex-col items-center justify-center bg-cream-100 p-6 text-center text-slate-500">
            <ImageOff className="h-7 w-7 text-slate-400" />
            <p className="mt-2 text-xs font-medium">{alt}</p>
          </div>
        ) : (
          <img
            src={src}
            alt={alt}
            loading={priority ? 'eager' : 'lazy'}
            decoding="async"
            onLoad={() => setLoaded(true)}
            onError={() => setErrored(true)}
            className={cn(
              'h-full w-full object-cover transition-opacity duration-300',
              loaded ? 'opacity-100' : 'opacity-0',
            )}
          />
        )}

        {showIllustrativeLabel && !errored && (
          <span className="absolute bottom-2.5 left-2.5 rounded bg-slate-900/70 px-2 py-0.5 text-[10px] font-medium tracking-wide text-white backdrop-blur-sm">
            Illustrative educational image
          </span>
        )}
      </div>

      {caption && (
        <figcaption className="mt-2 text-xs text-slate-600 leading-relaxed">{caption}</figcaption>
      )}
    </figure>
  );
}
