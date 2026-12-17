"use client";

import React from "react";
import { ImageOff } from "lucide-react";
import { resolveMediaUrl } from "@/lib/format";

export interface MediaImageProps {
  url?: string | null;
  alt?: string;
  className?: string;
  showLabel?: boolean;
}

/** Renders a media image when present, or a neutral empty-state box when no image is set. */
export function MediaImage({
  url,
  alt = "",
  className = "",
  showLabel = false,
}: MediaImageProps) {
  const src = resolveMediaUrl(url);

  if (!src) {
    return (
      <div
        className={`flex shrink-0 flex-col items-center justify-center gap-1 bg-slate-100 text-slate-400 ${className}`}
        aria-label={alt || "No image"}
      >
        <ImageOff className="h-4 w-4" />
        {showLabel && <span className="text-[11px] font-medium">No image</span>}
      </div>
    );
  }

  return <img src={src} alt={alt} className={className} />;
}
