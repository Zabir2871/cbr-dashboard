// Goodreads figures for 10,000 popular books, from the open goodbooks-10k dataset (2017).
// https://github.com/zygmuntz/goodbooks-10k, licensed CC BY-SA 4.0.
// Goodreads has no public API and its terms forbid scraping, so nothing here contacts goodreads.com.

import rows from "./data/goodreads.json" with { type: "json" };
import { calculateCBR } from "./calculateCBR.js";
import { lastName, mainTitle, normalizeText, sharesAuthor } from "./text.js";

export const SNAPSHOT_YEAR = 2017;

const books = rows.map(([id, title, originalTitle, authors, year, isbn, averageRating, ratingsCount, reviewsCount]) => ({
  id: `gr-${id}`,
  title: title.replace(/\s*\([^()]*#[^()]*\)\s*$/, ""), // drop "(Dune Chronicles #1)"
  originalTitle,
  authors,
  year,
  isbn,
  averageRating,
  ratingsCount,
  reviewsCount,
  url: `https://www.goodreads.com/book/show/${id}`,
}));

const byId = new Map(books.map((b) => [b.id, b]));
const byTitle = new Map();
const authorTotals = new Map();
for (const b of books) {
  for (const key of new Set([mainTitle(b.title), b.originalTitle && mainTitle(b.originalTitle)])) {
    if (key) byTitle.set(key, [...(byTitle.get(key) ?? []), b]);
  }
  for (const a of b.authors) {
    const key = normalizeText(a);
    authorTotals.set(key, (authorTotals.get(key) ?? 0) + b.ratingsCount);
  }
}

const withAuthorTotal = (b) =>
  b && { ...b, authorTotalRatings: authorTotals.get(normalizeText(b.authors[0])) ?? b.ratingsCount };

export const getGoodreadsById = (id) => withAuthorTotal(byId.get(id)) ?? null;

export const authorTotalFor = (author) => authorTotals.get(normalizeText(author)) ?? 0;

/** Same title and author surname; the most-rated entry wins. */
export function findGoodreads({ title, authors }) {
  const hits = (byTitle.get(mainTitle(title)) ?? []).filter((b) => sharesAuthor(b.authors, authors));
  return withAuthorTotal(hits.sort((a, b) => b.ratingsCount - a.ratingsCount)[0]) ?? null;
}

/* ---------- Suggestions as you type ---------- */

const searchable = books.map((b) => ({
  b,
  title: mainTitle(b.title),
  all: ` ${normalizeText(`${b.title} ${b.originalTitle} ${b.authors.join(" ")}`)}`,
}));

export function suggest(query, limit = 6) {
  const q = normalizeText(query);
  if (q.length < 2) return [];
  const words = q.split(" ");
  const title = mainTitle(query);
  return searchable
    .filter((s) => words.every((w) => s.all.includes(` ${w}`)))
    .map((s) => ({ b: s.b, s: (s.title === title ? 4 : s.title.startsWith(title) ? 2 : 0) + Math.log10(s.b.ratingsCount) }))
    .sort((x, y) => y.s - x.s)
    .slice(0, limit)
    .map(({ b }) => ({ id: b.id, title: b.title, author: b.authors[0], year: b.year }));
}

/* ---------- Rankings, worked out once when the site is built ---------- */

export function getRankings(limit = 12) {
  const scored = books
    .map((b) => ({ b, cbr: calculateCBR(withAuthorTotal(b)).cbr }))
    .sort((x, y) => y.cbr - x.cbr);

  // percentiles[n] is the score that n% of the 10,000 books fall below.
  const ascending = scored.map((s) => s.cbr).reverse();
  const percentiles = Array.from({ length: 100 }, (_, n) => ascending[Math.floor((n / 100) * ascending.length)]);

  const top = [];
  const seen = new Set();
  for (const { b, cbr } of scored) {
    const author = lastName(b.authors[0]);
    if (seen.has(author) || /box ?set|collection|omnibus|complete/i.test(b.title)) continue;
    seen.add(author);
    top.push({
      id: b.id,
      title: b.title,
      author: b.authors[0],
      cbr,
      cover: b.isbn ? `https://covers.openlibrary.org/b/isbn/${b.isbn}-M.jpg?default=false` : null,
    });
    if (top.length === limit) break;
  }
  return { top, percentiles };
}
