"use client";

import Cover from "./Cover";

export default function TopBooks({ books, onOpen }) {
  return (
    <section aria-labelledby="top-title">
      <h2 id="top-title" className="font-book text-2xl font-semibold">Highest scores in 10,000 popular books</h2>
      <p className="mt-1 text-sm text-soft">The best-scoring book from each author, using 2017 Goodreads figures.</p>
      <ul className="mt-5 grid grid-cols-3 gap-x-4 gap-y-6 sm:grid-cols-4 lg:grid-cols-6 lg:gap-x-6">
        {books.map((b) => (
          <li key={b.id}>
            <button type="button" onClick={() => onOpen(b.title, b.id)} className="flex w-full cursor-pointer flex-col text-left">
              <Cover src={b.cover} title={b.title} className="w-full" textClass="text-xs sm:text-sm" />
              <span className="mt-2.5 text-lg leading-none font-bold">{b.cbr.toFixed(1)}</span>
              <span className="mt-1.5 line-clamp-2 text-sm leading-snug">{b.title}</span>
              <span className="mt-0.5 w-full truncate text-sm text-soft">{b.author}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
