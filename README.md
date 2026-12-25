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
| `app/api/cbr/route.js` | `GET /api/cbr?q=dune` |
| `components/CBRDashboard.js` | Page state, loading, errors, layout |
| `components/` (others) | Search bar, book card, score dial, metric cards, input editor |

## Where the numbers come from

- **Ratings (v, R):** Open Library plus Google Books, averaged by number of ratings. For Google, only the most-rated edition is used, so shared ratings are not counted twice.
- **Text reviews (r):** neither API publishes this. It defaults to 0 until someone types it in, which caps the score at 75.
- **Author total (A_total):** the author's 100 most-shelved Open Library works plus up to 40 Google Books results. If both lookups fail it is estimated as 5 times this book's ratings, and labelled as an estimate.
