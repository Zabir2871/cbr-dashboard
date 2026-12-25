"use client";

import { useEffect, useRef, useState } from "react";

export default function Cover({ src, title, className = "", textClass = "text-sm" }) {
  const [failed, setFailed] = useState(false);
  const img = useRef(null);
  // An image can fail before React attaches onError on the first page load.
  useEffect(() => {
    if (img.current?.complete && img.current.naturalWidth === 0) setFailed(true);
  }, []);
  const shape = `aspect-[2/3] rounded-r-md rounded-l-xs shadow-xl ${className}`;

  if (!src || failed) {
    return (
      <div aria-hidden className={`${shape} flex items-end overflow-hidden bg-gradient-to-br from-[#3c4a86] to-[#262b4d] p-3`}>
        <span className={`line-clamp-5 font-book leading-snug ${textClass}`}>{title}</span>
      </div>
    );
  }
  // Plain <img>: covers come from two hosts and need no server-side resizing.
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img ref={img} src={src} alt="" loading="lazy" onError={() => setFailed(true)} className={`${shape} bg-panel object-cover`} />
  );
}
