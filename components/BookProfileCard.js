"use client";

import { useState } from "react";

const n = (x) => Number(x).toLocaleString("en-US");

function Cover({ src, title }) {
  const [failed, setFailed] = useState(false);
  const shape = "aspect-[2/3] w-28 shrink-0 self-start rounded-r-md rounded-l-xs shadow-2xl sm:w-36 lg:w-full lg:max-w-56";
  if (!src || failed) {
    return (
      <div className={`${shape} flex items-end bg-gradient-to-br from-[#3c4a86] to-[#262b4d] p-3`}>
        <span className="line-clamp-5 font-book text-sm leading-snug">{title}</span>
      </div>
    );
  }
  // Plain <img>: covers come from two hosts and need no server-side resizing.
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={`Cover of ${title}`} onError={() => setFailed(true)} className={`${shape} object-cover`} />
  );
}

export default function BookProfileCard({ book, inputs }) {
  const rows = [
    ["Total ratings", n(inputs.ratingsCount)],
    ["Average rating", inputs.averageRating ? `${Number(inputs.averageRating).toFixed(2)} of 5` : "None yet"],
    ["Text reviews", inputs.reviewsCount ? n(inputs.reviewsCount) : "Not supplied"],
    ["Author's total ratings", `${n(inputs.authorTotalRatings)}${inputs.authorEstimated ? " (estimate)" : ""}`],
  ];

  return (
    <section aria-label="Book details" className="glass rounded-2xl p-5 lg:p-6">
      <div className="flex gap-5 lg:flex-col">
        <Cover key={book.id} src={book.cover} title={book.title} />
        <div className="min-w-0">
          <h2 className="font-book text-2xl leading-tight font-semibold text-balance break-words lg:text-3xl">{book.title}</h2>
          <p className="mt-2 text-soft">{book.authors.slice(0, 3).join(", ")}</p>
          {book.year && <p className="mt-1 text-sm text-soft">Published {book.year}</p>}
        </div>
      </div>

      <dl className="mt-5 divide-y divide-line border-t border-line">
        {rows.map(([label, value]) => (
          <div key={label} className="flex items-baseline justify-between gap-4 py-2.5">
            <dt className="text-sm text-soft">{label}</dt>
            <dd className="text-right font-semibold">{value}</dd>
          </div>
        ))}
      </dl>

      <p className="border-t border-line pt-3 text-sm text-soft">
        {book.sources
          .map((s) => `${s.name}: ${s.ratingsCount ? `${n(s.ratingsCount)} ratings, ${s.averageRating.toFixed(2)}` : "no ratings"}`)
          .map((line) => (
            <span key={line} className="block">{line}</span>
          ))}
      </p>
    </section>
  );
}
