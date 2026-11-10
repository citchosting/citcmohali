// packages/ui/src/smart-image.tsx
import React from 'react';
import type { MediaItem, MediaVariant } from '@citc/shared';

export interface SmartImageProps {
  media: Partial<MediaItem> & {
    url?: string;
    variants?: MediaVariant[] | null;
  };
  sizes?: string;
  priority?: boolean;
  className?: string;
  style?: React.CSSProperties;
  alt?: string;
}

export function SmartImage({
  media,
  sizes = '100vw',
  priority = false,
  className,
  style,
  alt: customAlt,
}: SmartImageProps) {
  const altText = customAlt ?? media.alt ?? media.title ?? media.originalName ?? '';
  const variants = (media.variants as MediaVariant[] | null | undefined) ?? [];

  const avifVariants = variants
    .filter((v) => v.format === 'avif')
    .sort((a, b) => a.width - b.width);

  const webpVariants = variants
    .filter((v) => v.format === 'webp')
    .sort((a, b) => a.width - b.width);

  const avifSrcSet = avifVariants.map((v) => `${v.url} ${v.width}w`).join(', ');
  const webpSrcSet = webpVariants.map((v) => `${v.url} ${v.width}w`).join(', ');

  // Choose fallback image: 1280px webp if available, else highest webp, else media.url or original
  let fallbackSrc = media.url || '';
  if (webpVariants.length > 0) {
    const preferred =
      webpVariants.find((v) => v.width === 1280) ||
      webpVariants[webpVariants.length - 1];
    if (preferred) {
      fallbackSrc = preferred.url;
    }
  }

  const focalX = typeof media.focalX === 'number' ? media.focalX : 0.5;
  const focalY = typeof media.focalY === 'number' ? media.focalY : 0.5;

  const combinedStyle: React.CSSProperties = {
    backgroundColor: media.dominantColor || undefined,
    objectPosition: `${focalX * 100}% ${focalY * 100}%`,
    ...style,
  };

  // If there are variants, render responsive <picture>
  if (avifVariants.length > 0 || webpVariants.length > 0) {
    return (
      <picture className={className}>
        {avifVariants.length > 0 && (
          <source type="image/avif" srcSet={avifSrcSet} sizes={sizes} />
        )}
        {webpVariants.length > 0 && (
          <source type="image/webp" srcSet={webpSrcSet} sizes={sizes} />
        )}
        <img
          src={fallbackSrc}
          width={media.width ?? undefined}
          height={media.height ?? undefined}
          alt={altText}
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          // @ts-expect-error - fetchpriority is supported in modern browsers
          fetchpriority={priority ? 'high' : 'auto'}
          style={combinedStyle}
          className={className}
        />
      </picture>
    );
  }

  // Direct image fallback (SVG, icons, single image without pre-generated variants)
  return (
    <img
      src={fallbackSrc}
      width={media.width ?? undefined}
      height={media.height ?? undefined}
      alt={altText}
      loading={priority ? 'eager' : 'lazy'}
      decoding="async"
      // @ts-expect-error - fetchpriority is supported in modern browsers
      fetchpriority={priority ? 'high' : 'auto'}
      style={combinedStyle}
      className={className}
    />
  );
}

