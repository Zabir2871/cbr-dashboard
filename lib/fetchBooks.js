// Fetches and normalises book data from Open Library and Google Books. Server only.
//
// Neither API publishes a count of text reviews, so reviewsCount is always 0 here and
// reviewsCountAvailable is false. The dashboard lets the reader type the number in.

const OPEN_LIBRARY = "https://openlibrary.org";
const GOOGLE_BOOKS = "https://www.googleapis.com/books/v1/volumes";
const ONE_DAY = 60 * 60 * 24;

const toCount = (x) => {
  const n = Number(x);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
};
const toRating = (x) => {
  const n = Number(x);
  return Number.isFinite(n) && n >= 1 && n <= 5 ? n : 0;
};

// Lower-case, strip punctuation and Latin accents. Keeps every script, including Bangla.
export const normalizeText = (s = "") =>
  String(s)
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, " ")
    .trim();

const mainTitle = (s = "") => normalizeText(String(s).split(/[:(]/)[0]) || normalizeText(s);
const lastName = (s = "") => normalizeText(s).split(" ").pop() || "";
const isDerivative = (t) => /^(summary|study guide|workbook|analysis|sparknotes|cliffsnotes)\b/.test(normalizeText(t));

async function getJSON(url, headers = {}) {
  const res = await fetch(url, {
    headers,
    signal: AbortSignal.timeout(10_000),
    next: { revalidate: ONE_DAY },
  });
  if (!res.ok) {
    const err = new Error(`${new URL(url).hostname} answered ${res.status}`);
    err.status = res.status;
    throw err;
  }
  return res.json();
}

const openLibrary = (path, params) => {
  const email = process.env.CONTACT_EMAIL;
  const qs = params ? `?${new URLSearchParams(params)}` : "";
  return getJSON(`${OPEN_LIBRARY}${path}${qs}`, {
    "User-Agent": email ? `CBRDashboard/1.0 (${email})` : "CBRDashboard/1.0",
  });
};

const googleBooks = async (params) => {
  const qs = new URLSearchParams({ printType: "books", ...params });
  if (process.env.GOOGLE_BOOKS_API_KEY) qs.set("key", process.env.GOOGLE_BOOKS_API_KEY);
  const data = await getJSON(`${GOOGLE_BOOKS}?${qs}`);
  return data.items ?? [];
};

/* ---------- Normalisers: every field is always present ---------- */

function fromOpenLibrary(doc) {
  return {
    id: String(doc.key ?? "").replace("/works/", ""),
    title: doc.title ?? "Untitled",
    authors: doc.author_name ?? [],
    authorKey: doc.author_key?.[0] ?? null,
    year: doc.first_publish_year ?? null,
    cover: doc.cover_i ? `https://covers.openlibrary.org/b/id/${doc.cover_i}-L.jpg` : null,
    averageRating: toRating(doc.ratings_average),
    ratingsCount: toCount(doc.ratings_count),
  };
}

function fromGoogle(item) {
  const info = item.volumeInfo ?? {};
  const image = info.imageLinks?.thumbnail ?? info.imageLinks?.smallThumbnail;
  return {
    id: `g-${item.id}`,
    title: info.title ?? "Untitled",
    authors: info.authors ?? [],
    authorKey: null,
    year: Number(String(info.publishedDate ?? "").slice(0, 4)) || null,
    cover: image ? image.replace(/^http:/, "https:").replace("&edge=curl", "") : null,
    averageRating: toRating(info.averageRating),
    ratingsCount: toCount(info.ratingsCount),
  };
}

/* ---------- Search ---------- */

// Search engines often list summaries and sequels first; prefer exact, well-rated matches.
function rank(books, query) {
  const q = normalizeText(query);
  const score = (b, i) => {
    const t = mainTitle(b.title);
    const exact = t === q || q === `${t} ${normalizeText(b.authors[0])}` ? 2 : 0;
    return exact + Math.log10(b.ratingsCount + 1) - i * 0.15 - (isDerivative(b.title) ? 3 : 0);
  };
  return books
    .map((b, i) => ({ b, s: score(b, i) }))
    .sort((x, y) => y.s - x.s)
    .map((x) => x.b);
}

async function searchOpenLibrary(query) {
  const data = await openLibrary("/search.json", {
    q: query,
    limit: "10",
    fields: "key,title,author_name,author_key,first_publish_year,cover_i,ratings_average,ratings_count",
  });
  return (data.docs ?? []).map(fromOpenLibrary).filter((b) => b.id);
}

const searchGoogle = async (query) => (await googleBooks({ q: query, maxResults: "10" })).map(fromGoogle);

/* ---------- Details for the chosen book ---------- */

async function openLibraryRating(book) {
  if (book.ratingsCount === 0 || book.averageRating > 0) return book;
  try {
    const { summary } = await openLibrary(`/works/${book.id}/ratings.json`);
    return { ...book, averageRating: toRating(summary?.average), ratingsCount: toCount(summary?.count) };
  } catch {
    return book;
  }
}

const sameBook = (book) => (candidate) =>
  mainTitle(candidate.title) === mainTitle(book.title) &&
  (!book.authors.length || candidate.authors.some((a) => book.authors.some((b) => lastName(a) === lastName(b))));

// Google can repeat one rating pool on several editions, so take the largest and never add them up.
const mostRated = (books) =>
  books.reduce((best, b) => (!best || b.ratingsCount > best.ratingsCount ? b : best), null);

async function googleMatch(book) {
  const author = book.authors[0] ? ` inauthor:"${book.authors[0]}"` : "";
  const items = await googleBooks({ q: `intitle:"${book.title.split(":")[0]}"${author}`, maxResults: "20" });
  return mostRated(items.map(fromGoogle).filter(sameBook(book)));
}

async function openLibraryAuthorTotal(authorKey) {
  const data = await openLibrary("/search.json", {
    q: `author_key:${authorKey}`,
    sort: "readinglog",
    limit: "100",
    fields: "key,ratings_count",
  });
  return (data.docs ?? []).reduce((sum, d) => sum + toCount(d.ratings_count), 0);
}

async function googleAuthorTotal(author) {
  const items = (await googleBooks({ q: `inauthor:"${author}"`, maxResults: "40" })).map(fromGoogle);
  const byTitle = new Map();
  for (const b of items) {
    if (!b.authors.some((a) => normalizeText(a) === normalizeText(author))) continue;
    const key = mainTitle(b.title);
    byTitle.set(key, Math.max(byTitle.get(key) ?? 0, b.ratingsCount));
  }
  return [...byTitle.values()].reduce((a, b) => a + b, 0);
}

const valueOf = (settled, fallback) => (settled.status === "fulfilled" ? settled.value : fallback);

/**
 * Search both catalogues and return one normalised book plus the other matches.
 * @param {string} query  title, author, or both
 * @param {string} [id]   pick this result from the same search instead of the best match
 */
export async function fetchBook(query, id) {
  const warnings = [];
  let results = [];
  let openLibraryUp = true;

  try {
    results = await searchOpenLibrary(query);
  } catch (e) {
    openLibraryUp = false;
    console.error("[CBR] Open Library search:", e.message);
  }

  if (results.length === 0) {
    try {
      results = await searchGoogle(query);
    } catch (e) {
      console.error("[CBR] Google Books search:", e.message);
      if (!openLibraryUp) {
        const err = new Error("Both book catalogues are unavailable.");
        err.status = 502;
        throw err;
      }
    }
  }
  if (!openLibraryUp) warnings.push("Open Library did not respond, so this uses Google Books only.");

  const ranked = rank(results, query);
  const chosen = ranked.find((b) => b.id === id) ?? ranked[0];
  if (!chosen) return null;

  const isOL = !chosen.id.startsWith("g-");
  const author = chosen.authors[0];
  const [olBook, gBook, olAuthor, gAuthor] = await Promise.allSettled([
    isOL ? openLibraryRating(chosen) : null,
    isOL ? googleMatch(chosen) : chosen,
    isOL && chosen.authorKey ? openLibraryAuthorTotal(chosen.authorKey) : 0,
    author ? googleAuthorTotal(author) : 0,
  ]);

  if (gBook.status === "rejected") {
    console.error("[CBR] Google Books match:", gBook.reason?.message);
    warnings.push("Google Books did not respond, so this uses Open Library only.");
  }

  const ol = valueOf(olBook, null);
  const google = valueOf(gBook, null);

  // Combine the two sources, weighting each average by how many ratings stand behind it.
  const sources = [
    { name: "Open Library", ...pickRating(ol) },
    { name: "Google Books", ...pickRating(google) },
  ];
  const ratingsCount = sources.reduce((n, s) => n + s.ratingsCount, 0);
  const averageRating = ratingsCount
    ? sources.reduce((n, s) => n + s.averageRating * s.ratingsCount, 0) / ratingsCount
    : 0;

  // If neither author lookup worked, assume five books rated as often as this one.
  const authorKnown =
    (olAuthor.status === "fulfilled" && isOL && Boolean(chosen.authorKey)) ||
    (gAuthor.status === "fulfilled" && Boolean(author));
  const authorTotalRatings = authorKnown
    ? Math.max(ratingsCount, valueOf(olAuthor, 0) + valueOf(gAuthor, 0))
    : ratingsCount * 5;

  return {
    book: {
      id: chosen.id,
      title: chosen.title,
      authors: chosen.authors.length ? chosen.authors : ["Unknown author"],
      year: chosen.year,
      cover: chosen.cover ?? google?.cover ?? null,
      averageRating: Math.round(averageRating * 100) / 100,
      ratingsCount,
      reviewsCount: 0,
      reviewsCountAvailable: false,
      authorTotalRatings,
      authorTotalEstimated: !authorKnown,
      sources,
    },
    matches: ranked.slice(0, 6).map(({ id, title, authors, year }) => ({ id, title, author: authors[0] ?? "", year })),
    warnings,
  };
}

function pickRating(b) {
  const ok = b && b.averageRating > 0 && b.ratingsCount > 0;
  return { averageRating: ok ? b.averageRating : 0, ratingsCount: ok ? b.ratingsCount : 0 };
}
