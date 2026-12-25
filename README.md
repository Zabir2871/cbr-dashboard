# CBR Dashboard

Rates a book out of 100 from its star ratings, text reviews and author's record.

## Run it

Needs Node.js 20.9 or newer.

```bash
npm install
cp .env.example .env.local   # then fill in the two values
npm run dev                  # http://localhost:3000
npm test                     # checks the formulas
```

To deploy on Vercel, push the folder to GitHub, import the repo, and add
`GOOGLE_BOOKS_API_KEY` and `CONTACT_EMAIL` under Environment Variables.

## Starting from an empty folder instead

```bash
npx create-next-app@latest cbr-dashboard --js --tailwind --app --no-src-dir --import-alias "@/*"
cd cbr-dashboard
npm install framer-motion recharts @fontsource-variable/literata @fontsource-variable/schibsted-grotesk
mkdir -p lib components tests app/api/cbr
```

Then copy in the files below.

## Files

| File | Job |
|---|---|
| `lib/fetchBooks.js` | Searches both APIs, merges ratings, fills missing values with 0 |
| `lib/calculateCBR.js` | The Q, E, A and CBR formulas |
| `lib/goodreads.js`, `lib/data/goodreads.json` | Goodreads figures for 10,000 books, suggestions, rankings |
| `lib/parseGoodreads.js` | Reads the numbers from text pasted from a Goodreads page |
| `lib/storage.js`, `lib/text.js` | Saved shelf and pasted figures; title matching |
| `app/api/cbr/route.js` | `GET /api/cbr?q=dune` |
| `app/api/suggest/route.js` | `GET /api/suggest?q=dun` |
| `components/CBRDashboard.js` | Page state, loading, errors, layout |
| `components/` (others) | Search bar, book card, score dial, metric cards, input editor |

## Where the numbers come from

- **Goodreads (used first):** ratings, average, text reviews and author totals for 10,000 popular books, from the open [goodbooks-10k](https://github.com/zygmuntz/goodbooks-10k) dataset (2017, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)), trimmed to the columns used here. `goodreads.json` stays under that licence, so keep the credit in the page footer.
- **Books outside that list:** the reader opens Goodreads, copies the ratings line and pastes it in. It is saved in their browser. The app never contacts goodreads.com, which has no public API and forbids scraping.
- **Open Library plus Google Books:** the alternative source, averaged by number of ratings. For Google, only the most-rated edition is used. Neither publishes a text review count, so without Goodreads figures r is 0 and the score is capped at 75.
- **Author total without Goodreads:** the author's 100 most-shelved Open Library works plus up to 40 Google Books results. If both lookups fail it is estimated as 5 times this book's ratings, and labelled as an estimate.
