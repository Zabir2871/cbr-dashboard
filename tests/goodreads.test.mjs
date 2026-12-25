import test from "node:test";
import assert from "node:assert/strict";
import { parseGoodreads } from "../lib/parseGoodreads.js";
import { findGoodreads, getRankings, suggest } from "../lib/goodreads.js";

test("reads figures from pasted Goodreads text", () => {
  const want = { averageRating: 4.33, ratingsCount: 1234567, reviewsCount: 89012 };
  for (const s of [
    "4.33\n1,234,567\u00a0ratings89,012\u00a0reviews",
    "4.33 · 1,234,567 ratings · 89,012 reviews",
    "Atomic Habits\nJames Clear\n4.33\n1,234,567 ratings\n89,012 reviews\nTiny Changes, 320 pages, 2018. 5 stars 700,000 (57%)",
  ]) assert.deepEqual(parseGoodreads(s), want);
  assert.deepEqual(parseGoodreads("4.19 avg rating — 1.2m ratings"), { averageRating: 4.19, ratingsCount: 1200000 });
  assert.deepEqual(parseGoodreads("812 reviews"), { reviewsCount: 812 });
  assert.equal(parseGoodreads("hello 42"), null);
});

test("an author page sets the author total only", () => {
  assert.deepEqual(parseGoodreads("Average rating: 4.35 · 2,345,678 ratings · 90,000 reviews · 12 distinct works"), { authorTotalRatings: 2345678 });
});

test("matches books by title and author, however they are written", () => {
  assert.equal(findGoodreads({ title: "Dune", authors: ["Frank Herbert"] }).reviewsCount, 13239);
  assert.equal(findGoodreads({ title: "Rich Dad Poor Dad", authors: ["Robert Kiyosaki"] }).reviewsCount, 6790);
  assert.equal(findGoodreads({ title: "The Intelligent Investor: The Definitive Book", authors: ["Benjamin Graham"] }).reviewsCount, 894);
  assert.equal(findGoodreads({ title: "Dune", authors: ["Someone Else"] }), null);
});

test("suggestions and rankings", () => {
  assert.equal(suggest("dun")[0].title, "Dune");
  assert.equal(suggest("graham invest")[0].author, "Benjamin Graham");
  const { top, percentiles } = getRankings();
  assert.equal(top.length, 12);
  assert.equal(percentiles.length, 100);
  assert.ok(percentiles.every((p, i) => i === 0 || p >= percentiles[i - 1]));
});
