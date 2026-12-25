import test from "node:test";
import assert from "node:assert/strict";
import { calculateCBR, getBand } from "../lib/calculateCBR.js";

test("matches a hand-worked example", () => {
  // v=1000, R=4.2: Q = (4200+3800)/2000 = 4.0
  // r=99: E = log10(100) + 99/1001*10 = 2.989
  // A_total=9999: A = 4*0.75 = 3
  const x = calculateCBR({ ratingsCount: 1000, averageRating: 4.2, reviewsCount: 99, authorTotalRatings: 9999 });
  assert.deepEqual(x.scores, { Q: 4, E: 2.99, A: 3 });
  assert.equal(x.cbr, 72.9); // 52 + 14.945 + 6
});

test("missing or broken data never yields NaN", () => {
  for (const raw of [undefined, {}, { ratingsCount: null, averageRating: "x", reviewsCount: -4, authorTotalRatings: NaN }]) {
    const x = calculateCBR(raw);
    assert.equal(x.cbr, 49.4); // Q falls back to 3.8
    assert.deepEqual(x.scores, { Q: 3.8, E: 0, A: 0 });
  }
});

test("E and A cap at 5, so the score tops out at 100", () => {
  const x = calculateCBR({ ratingsCount: 1e12, averageRating: 5, reviewsCount: 1e12, authorTotalRatings: 1e12 });
  assert.equal(x.cbr, 100);
});

test("without reviews the ceiling is 75", () => {
  assert.equal(calculateCBR({ ratingsCount: 1e12, averageRating: 5, reviewsCount: 0, authorTotalRatings: 1e12 }).cbr, 75);
});

test("bands", () => {
  assert.deepEqual([80, 79.9, 60, 59.9].map((s) => getBand(s).key), ["high", "mid", "mid", "low"]);
});
