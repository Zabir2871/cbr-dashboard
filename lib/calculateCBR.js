// Comprehensive Book Rating: pure maths, no network. Runs on the server and in the browser.

export const CBR_CONFIG = {
  m: 1000, // confidence threshold (ratings)
  C: 3.8, // global average rating
  weights: { Q: 0.65, E: 0.25, A: 0.1 },
};

const count = (x) => {
  const n = Number(x);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
};

const round = (n, places) => {
  const f = 10 ** places;
  return Math.round((n + Number.EPSILON) * f) / f;
};

/**
 * @param {object} raw
 * @param {number} raw.ratingsCount        v, number of star ratings
 * @param {number} raw.averageRating       R, average rating (1.0 to 5.0)
 * @param {number} raw.reviewsCount        r, number of text reviews
 * @param {number} raw.authorTotalRatings  A_total, lifetime ratings across the author's books
 */
export function calculateCBR(raw = {}) {
  const { m, C, weights } = CBR_CONFIG;
  const r = count(raw.reviewsCount);
  const aTotal = count(raw.authorTotalRatings);

  // A count without a usable average (or the reverse) carries no information, so treat it as unrated.
  const avg = Number(raw.averageRating);
  const hasAverage = Number.isFinite(avg) && avg >= 1;
  const v = hasAverage ? count(raw.ratingsCount) : 0;
  const R = hasAverage ? Math.min(5, avg) : 0;

  const Q = (v * R + m * C) / (v + m);
  const E = Math.min(5, Math.log10(r + 1) + (r / (v + 1)) * 10);
  const A = Math.min(5, Math.log10(aTotal + 1) * 0.75);

  const points = {
    Q: weights.Q * Q * 20,
    E: weights.E * E * 20,
    A: weights.A * A * 20,
  };

  return {
    cbr: round((weights.Q * Q + weights.E * E + weights.A * A) * 20, 1),
    scores: { Q: round(Q, 2), E: round(E, 2), A: round(A, 2) },
    // Points each metric adds to the 100-point score, and the most it could add.
    points: { Q: round(points.Q, 1), E: round(points.E, 1), A: round(points.A, 1) },
    maxPoints: { Q: weights.Q * 100, E: weights.E * 100, A: weights.A * 100 },
  };
}

export function getBand(cbr) {
  if (cbr >= 80) return { key: "high", label: "High", range: "80 to 100" };
  if (cbr >= 60) return { key: "mid", label: "Middling", range: "60 to 79" };
  return { key: "low", label: "Low", range: "below 60" };
}
