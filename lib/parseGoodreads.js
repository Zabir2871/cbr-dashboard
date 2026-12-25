// Reads the figures out of text a person copied from a Goodreads page, for example
// "4.33  1,234,567 ratings  89,012 reviews". Works on one line or a whole copied page.

const NUM = String.raw`(\d[\d,]*(?:\.\d+)?\s?[km]?)`;

function toNumber(s) {
  const m = s.toLowerCase().replace(/[,\s]/g, "").match(/^(\d+(?:\.\d+)?)([km]?)$/);
  if (!m) return 0;
  return Math.round(Number(m[1]) * (m[2] === "m" ? 1e6 : m[2] === "k" ? 1e3 : 1));
}

/** @returns {null | {ratingsCount?, averageRating?, reviewsCount?, authorTotalRatings?}} */
export function parseGoodreads(text = "") {
  const t = String(text).replace(/\u00a0/g, " ");

  // Prefer a "ratings ... reviews" pair, which skips stray numbers elsewhere on the page.
  const pair = t.match(new RegExp(`${NUM}\\s*ratings?(?![a-z])[^\\d]{0,40}${NUM}\\s*(?:text\\s+)?reviews?(?![a-z])`, "i"));
  const ratings = pair ?? t.match(new RegExp(`${NUM}\\s*ratings?(?![a-z])`, "i"));
  const reviews = pair ? pair[2] : t.match(new RegExp(`${NUM}\\s*(?:text\\s+)?reviews?(?![a-z])`, "i"))?.[1];
  if (!ratings && !reviews) return null;

  const ratingsCount = ratings ? toNumber(ratings[1]) : 0;

  // An author page lists "distinct works"; its rating total belongs to the author, not to one book.
  if (/distinct works/i.test(t)) return ratingsCount ? { authorTotalRatings: ratingsCount } : null;

  const out = {};
  if (ratingsCount) out.ratingsCount = ratingsCount;
  if (reviews) out.reviewsCount = toNumber(reviews);
  if (ratings) {
    // The average sits just before the rating count.
    const before = t.slice(Math.max(0, ratings.index - 80), ratings.index);
    const avg = [...before.matchAll(/(?<![\d.,])([1-4]\.\d{1,2}|5\.00?)(?![\d,])/g)].pop();
    if (avg) out.averageRating = Number(avg[1]);
  }
  return out;
}
