// Shared text matching helpers.

// Lower-case, strip punctuation and Latin accents. Keeps every script, including Bangla.
export const normalizeText = (s = "") =>
  String(s)
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, " ")
    .trim();

const dropArticle = (s) => s.replace(/^(the|a|an) (?=.)/, "");

export const mainTitle = (s = "") =>
  dropArticle(normalizeText(String(s).split(/[:(]/)[0]) || normalizeText(s));

export const lastName = (s = "") => normalizeText(s).split(" ").pop() || "";

export const sharesAuthor = (a = [], b = []) => a.some((x) => b.some((y) => lastName(x) === lastName(y)));
