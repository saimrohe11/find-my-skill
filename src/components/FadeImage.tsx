"use client";

import React, { useEffect, useRef, useState } from "react";
import Image, { ImageProps } from "next/image";

/**
 * Image wrapper that fades opacity smoothly upon decode/load over a tinted placeholder container,
 * while immediately resolving already-cached images so zero white flash or permanent invisibility occurs.
 */
export function FadeImage({ className = "", alt, onLoad, ...rest }: ImageProps) {
  const [loaded, setLoaded] = useState(false);
  const imgRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    if (imgRef.current?.complete && imgRef.current.naturalWidth > 0) {
      const raf = window.requestAnimationFrame(() => setLoaded(true));
      return () => window.cancelAnimationFrame(raf);
    }
  }, []);

  return (
    <Image
      {...rest}
      ref={imgRef}
      alt={alt}
      onLoad={(e) => {
        setLoaded(true);
        onLoad?.(e);
      }}
      onError={() => setLoaded(true)}
      className={`${className} transition-opacity duration-500 ${loaded ? "opacity-100" : "opacity-0"}`}
    />
  );
}
