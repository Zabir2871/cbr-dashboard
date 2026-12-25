"use client";

import { useState } from "react";
import Cover from "./Cover";

const n = (x) => Number(x).toLocaleString("en-US");

export default function BookProfileCard({ book, inputs, children }) {
  const [open, setOpen] = useState(false); // phones only; wide screens always show the figures
  const rows = [
    ["Total ratings", n(inputs.ratingsCount)],
    ["Average rating", inputs.averageRating ? `${Number(inputs.averageRating).toFixed(2)} of 5` : "None yet"],
    ["Text reviews", inputs.reviewsCount ? n(inputs.reviewsCount) : "Not supplied"],
    ["Author's total ratings", `${n(inputs.authorTotalRatings)}${inputs.authorEstimated ? " (estimate)" : ""}`],
  ];
  const sources = book.sources.map(
    (s) => `${s.name}: ${s.ratingsCount ? `${n(s.ratingsCount)} ratings, ${s.averageRating.toFixed(2)}` : "no ratings"}`
  );
  if (book.goodreads) {
    sources.unshift(`Goodreads (${book.goodreads.year}): ${n(book.goodreads.ratingsCount)} ratings, ${book.goodreads.averageRating.toFixed(2)}`);
  }

  return (
    <section aria-label="Book details" className="glass rounded-2xl p-4 sm:p-5 lg:p-6">
      <div className="flex gap-4 sm:gap-5 lg:flex-col">
        <Cover key={book.id} src={book.cover} title={book.title} className="w-20 shrink-0 self-start sm:w-28 lg:w-full lg:max-w-56" textClass="text-xs lg:text-sm" />
        <div className="min-w-0">
          <h2 className="font-book text-xl leading-tight font-semibold text-balance break-words sm:text-2xl lg:text-3xl">{book.title}</h2>
          <p className="mt-1.5 text-soft">{book.authors.slice(0, 3).join(", ")}</p>
          {book.year && <p className="mt-0.5 text-sm text-soft">Published {book.year}</p>}
        </div>
      </div>

      <button
        type="button"
        aria-expanded={open}
        aria-controls="book-figures"
        onClick={() => setOpen((o) => !o)}
        className="mt-3 min-h-11 w-full cursor-pointer rounded-lg border border-line text-sm font-semibold lg:hidden"
      >
        {open ? "Hide the figures" : "Show the figures"}
      </button>

      <div id="book-figures" className={`${open ? "block" : "hidden"} lg:block`}>
        <dl className="mt-4 divide-y divide-line border-line lg:border-t">
          {rows.map(([label, value]) => (
            <div key={label} className="flex items-baseline justify-between gap-4 py-2.5">
              <dt className="text-sm text-soft">{label}</dt>
              <dd className="text-right font-semibold">{value}</dd>
            </div>
          ))}
        </dl>
        <p className="border-t border-line pt-3 text-sm leading-relaxed text-soft">
          {sources.map((line) => (
            <span key={line} className="block">{line}</span>
          ))}
        </p>
      </div>
      {children}
    </section>
  );
}
