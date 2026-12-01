"use client";

import { useState } from "react";

/** Channel photo from Telegram's CDN; falls back to initials when the link has expired. */
export function Avatar({ src, name, size = 36 }: { src: string | null; name: string; size?: number }) {
  const [failed, setFailed] = useState(false);
  const initials =
    name
      .normalize("NFKC")
      .replace(/[^\p{L}\p{N}\s]/gu, "")
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => Array.from(w.normalize("NFKC"))[0]?.toUpperCase())
      .join("") || "?";
  const style = { width: size, height: size, fontSize: Math.round(size * 0.38) };
  // Initials sit underneath, so there's never an empty circle while the photo loads or if it fails.
  return (
    <span style={style} className="relative inline-flex flex-none items-center justify-center overflow-hidden rounded-full bg-signal-soft font-medium text-signal">
      <span aria-hidden>{initials}</span>
      {src && !failed ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt=""
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="absolute inset-0 h-full w-full object-cover"
        />
      ) : null}
    </span>
  );
}
