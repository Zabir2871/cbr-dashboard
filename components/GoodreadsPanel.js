"use client";

import { useEffect, useState } from "react";
import { parseGoodreads } from "@/lib/parseGoodreads";

const n = (x) => Number(x).toLocaleString("en-US");

// The reader opens Goodreads themselves, copies the ratings line and pastes it here.
export default function GoodreadsPanel({ book, pasted, onPasted, onClear }) {
  const [text, setText] = useState("");
  const [problem, setProblem] = useState("");
  const [canPaste, setCanPaste] = useState(false);
  useEffect(() => setCanPaste(Boolean(navigator.clipboard?.readText)), []);

  const hasBook = Boolean(pasted?.ratingsCount);
  const needed = !book.goodreads && !hasBook;
  const link =
    book.goodreads?.url ??
    `https://www.goodreads.com/search?${new URLSearchParams({ q: `${book.title.split(":")[0]} ${book.authors[0]}` })}`;

  const take = (value) => {
    setText(value);
    setProblem("");
    if (!value.trim()) return;
    const found = parseGoodreads(value);
    if (!found) {
      setProblem("No ratings in that text. Copy the line that looks like “4.33  1,234 ratings  56 reviews”.");
      return;
    }
    if (!found.authorTotalRatings && !(found.ratingsCount && found.averageRating && found.reviewsCount !== undefined)) {
      const missing = [
        !found.averageRating && "the average rating",
        !found.ratingsCount && "the ratings count",
        found.reviewsCount === undefined && "the reviews count",
      ].filter(Boolean);
      setProblem(`Missing ${missing.join(" and ")}. Copy the whole ratings line and paste again.`);
      return;
    }
    setText("");
    onPasted(found);
  };

  const pasteFromClipboard = async () => {
    try {
      take(await navigator.clipboard.readText());
    } catch {
      setProblem("The browser blocked the clipboard. Long-press the box and choose Paste.");
    }
  };

  const steps = (
    <>
      <ol className="mt-3 list-decimal space-y-1 pl-5 text-sm leading-relaxed text-soft marker:text-ink">
        <li>Open the book on Goodreads.</li>
        <li>Copy the line under the author&apos;s name with the average, ratings and reviews.</li>
        <li>Come back and paste it. The score updates by itself and is remembered on this device.</li>
      </ol>
      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        <a
          href={link}
          target="_blank"
          rel="noreferrer"
          className={`flex min-h-12 items-center justify-center rounded-xl px-5 font-semibold ${needed ? "bg-lamp text-night" : "border border-line"}`}
        >
          Open on Goodreads
        </a>
        <input
          id="goodreads-paste"
          aria-label="Text copied from Goodreads"
          placeholder="Paste here"
          autoComplete="off"
          value={text}
          onPaste={(e) => {
            e.preventDefault(); // a one-line box would drop the line breaks
            take(e.clipboardData.getData("text"));
          }}
          onChange={(e) => {
            setText(e.target.value);
            setProblem("");
          }}
          onKeyDown={(e) => e.key === "Enter" && take(text)}
          className="min-h-12 min-w-0 flex-1 rounded-xl border border-line bg-night px-4 text-base placeholder:text-soft/70"
        />
        {(canPaste || text) && (
          <button type="button" onClick={() => (text ? take(text) : pasteFromClipboard())} className="min-h-12 cursor-pointer rounded-xl border border-line px-5 font-semibold">
            {text ? "Use this" : "Paste"}
          </button>
        )}
      </div>
      <p role="status" className="text-sm leading-relaxed text-mid empty:hidden [&:not(:empty)]:mt-3">{problem}</p>
      <p className="mt-3 text-sm leading-relaxed text-soft">
        For a fuller author score, paste the line with “distinct works” from the author&apos;s Goodreads page too.
      </p>
    </>
  );

  if (needed) {
    return (
      <section aria-label="Goodreads figures" className="glass rounded-2xl border-lamp/50 p-5">
        <h3 className="font-semibold">Add this book&apos;s Goodreads figures</h3>
        <p className="mt-1 text-sm leading-relaxed text-soft">
          This book isn&apos;t in the built-in Goodreads data, so its review count is missing.
        </p>
        {pasted?.authorTotalRatings && <p className="mt-1 text-sm text-soft">Author total added: {n(pasted.authorTotalRatings)} ratings.</p>}
        {steps}
      </section>
    );
  }

  return (
    <details className="glass group rounded-2xl p-5">
      <summary className="flex cursor-pointer list-none flex-wrap items-baseline justify-between gap-x-4 gap-y-1 [&::-webkit-details-marker]:hidden">
        <span className="font-semibold">{hasBook ? "Using figures you pasted from Goodreads" : `Goodreads figures are from ${book.goodreads.year}`}</span>
        <span className="text-sm font-semibold text-lamp group-open:hidden">Update them</span>
      </summary>
      {steps}
      {pasted && (
        <button type="button" onClick={onClear} className="mt-3 min-h-11 cursor-pointer rounded-lg border border-line px-4 text-sm font-semibold">
          Remove pasted figures
        </button>
      )}
    </details>
  );
}
