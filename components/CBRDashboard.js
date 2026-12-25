"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { calculateCBR } from "@/lib/calculateCBR";
import { lastName, mainTitle } from "@/lib/text";
import { loadNotes, loadShelf, saveNotes, saveShelf } from "@/lib/storage";
import SearchBar from "./SearchBar";
import BookProfileCard from "./BookProfileCard";
import ScoreDial from "./ScoreDial";
import MetricCard from "./MetricCard";
import GoodreadsPanel from "./GoodreadsPanel";
import InputEditor from "./InputEditor";
import Shelf from "./Shelf";
import TopBooks from "./TopBooks";

const EXAMPLES = ["The Intelligent Investor", "Thinking, Fast and Slow", "Dune"];
const METRICS = [
  { key: "Q", name: "Quality", explanation: "The average rating, pulled towards 3.8 when few people have rated the book." },
  { key: "E", name: "Review engagement", explanation: "How many readers wrote a review, in total and per rating." },
  { key: "A", name: "Author authority", explanation: "How many ratings all of this author's books have received." },
];

const bookKey = (book) => `${mainTitle(book.title)}|${lastName(book.authors[0])}`;

function Skeleton() {
  const block = "glass animate-pulse rounded-2xl motion-reduce:animate-none";
  return (
    <div role="status" className="grid gap-4 lg:grid-cols-[20rem_1fr] lg:gap-6">
      <span className="sr-only">Fetching ratings and calculating the score</span>
      <div className={`${block} h-44 lg:h-[36rem]`} />
      <div className="grid gap-4 lg:gap-6">
        <div className={`${block} h-80`} />
        <div className="grid gap-4 md:grid-cols-3">
          {METRICS.map((m) => (
            <div key={m.key} className={`${block} h-32 md:h-52`} />
          ))}
        </div>
      </div>
    </div>
  );
}

export default function CBRDashboard({ top = [], percentiles = [] }) {
  const [text, setText] = useState("");
  const [status, setStatus] = useState("idle"); // idle | loading | ready | error
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [notes, setNotes] = useState({}); // { pasted, edits, source } for the open book
  const [shelf, setShelf] = useState([]);
  const [shared, setShared] = useState(false);
  const inFlight = useRef(null);

  /* ---------- Navigation: each book is a history entry, so Android's back button works ---------- */

  const load = useCallback(async (query, id) => {
    inFlight.current?.abort();
    const controller = new AbortController();
    inFlight.current = controller;
    setText(query);
    setStatus("loading");
    setShared(false);
    try {
      const params = new URLSearchParams(id ? { q: query, id } : { q: query });
      const res = await fetch(`/api/cbr?${params}`, { signal: controller.signal });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error);
      setNotes(loadNotes(bookKey(body.book)));
      setData(body);
      setStatus("ready");
    } catch (e) {
      if (controller.signal.aborted) return;
      setError(e instanceof TypeError || e instanceof SyntaxError ? "Could not reach the server. Check your connection and try again." : e.message);
      setStatus("error");
    }
  }, []);

  const search = useCallback(
    (query, id) => {
      const q = query.trim();
      if (q.length < 2) return;
      window.history.pushState(null, "", `?${new URLSearchParams(id ? { q, id } : { q })}`);
      window.scrollTo({ top: 0 });
      load(q, id);
    },
    [load]
  );

  const showUrl = useCallback(() => {
    const p = new URLSearchParams(window.location.search);
    if (p.get("q")) return load(p.get("q"), p.get("id") ?? undefined);
    inFlight.current?.abort();
    setText("");
    setStatus("idle");
  }, [load]);

  const goHome = () => {
    window.history.pushState(null, "", window.location.pathname);
    window.scrollTo({ top: 0 });
    showUrl();
  };

  useEffect(() => {
    setShelf(loadShelf());
    showUrl();
    window.addEventListener("popstate", showUrl);
    return () => {
      window.removeEventListener("popstate", showUrl);
      inFlight.current?.abort();
    };
  }, [showUrl]);

  /* ---------- Figures for the open book ---------- */

  const book = data?.book;
  const key = book && bookKey(book);
  const { pasted, edits = {} } = notes;

  const updateNotes = (change) => {
    const next = { ...notes, ...change };
    for (const k of Object.keys(next)) {
      if (next[k] === undefined || (k === "edits" && Object.keys(next[k]).length === 0)) delete next[k];
    }
    setNotes(next);
    saveNotes(key, next);
  };

  // Each source keeps its own complete set. Mixing one site's reviews with another's ratings would distort engagement.
  const sets = useMemo(() => {
    if (!book) return null;
    const catalogues = {
      ratingsCount: book.ratingsCount,
      averageRating: book.averageRating,
      reviewsCount: book.reviewsCount,
      authorTotalRatings: pasted?.authorTotalRatings ?? book.authorTotalRatings,
      authorEstimated: book.authorTotalEstimated && !pasted?.authorTotalRatings,
    };
    const g = pasted?.ratingsCount ? pasted : book.goodreads;
    const goodreads = g && {
      ratingsCount: g.ratingsCount,
      averageRating: g.averageRating,
      reviewsCount: g.reviewsCount,
      authorTotalRatings:
        pasted?.authorTotalRatings ??
        Math.max(g.ratingsCount, book.goodreads?.authorTotalRatings ?? 0, book.goodreadsAuthorTotal ?? 0, book.authorTotalRatings),
      authorEstimated: false,
    };
    return { goodreads, catalogues };
  }, [book, pasted]);

  const source = sets?.goodreads && notes.source !== "catalogues" ? "goodreads" : "catalogues";
  const base = sets?.[source];
  const inputs = useMemo(() => {
    if (!base) return null;
    const pick = (k) => (edits[k] === undefined ? base[k] : Number(edits[k]) || 0);
    return {
      ratingsCount: pick("ratingsCount"),
      averageRating: Math.min(5, pick("averageRating")),
      reviewsCount: pick("reviewsCount"),
      authorTotalRatings: pick("authorTotalRatings"),
      authorEstimated: base.authorEstimated && edits.authorTotalRatings === undefined,
    };
  }, [base, notes.edits]); // eslint-disable-line react-hooks/exhaustive-deps
  const rating = useMemo(() => (inputs ? calculateCBR(inputs) : null), [inputs]);

  const beats = rating ? percentiles.filter((p) => p < rating.cbr).length : 0;

  /* ---------- Shelf and sharing ---------- */

  const changeShelf = (next) => {
    setShelf(next);
    saveShelf(next);
  };
  const saved = shelf.find((b) => b.key === key);
  const entry = () => ({ key, id: book.id, q: data.query, title: book.title, author: book.authors[0], cbr: rating.cbr });

  // Keep a saved book's score in step with any figures changed since.
  useEffect(() => {
    if (status === "ready" && saved && rating && saved.cbr !== rating.cbr) {
      changeShelf(shelf.map((b) => (b.key === key ? { ...b, cbr: rating.cbr } : b)));
    }
  }, [rating, status]); // eslint-disable-line react-hooks/exhaustive-deps

  const share = async () => {
    const message = `${book.title} by ${book.authors[0]} scores ${rating.cbr.toFixed(1)} out of 100 on CBR.`;
    try {
      if (navigator.share) return await navigator.share({ title: book.title, text: message, url: window.location.href });
      await navigator.clipboard.writeText(`${message} ${window.location.href}`);
      setShared(true);
    } catch {
      // The person closed the share sheet, or the browser refused the clipboard.
    }
  };

  const idle = status === "idle";
  const ready = status === "ready" && data;
  const quiet = "min-h-12 cursor-pointer rounded-xl border border-line px-5 font-semibold hover:border-lamp";

  return (
    <MotionConfig reducedMotion="user">
      <main className="mx-auto flex max-w-7xl flex-col gap-6 px-4 pt-6 pb-16 sm:gap-8 sm:px-6 lg:pt-10">
        <header className={`flex flex-col items-center text-center ${idle ? "pt-10 pb-8 sm:pt-20 sm:pb-14" : ""}`}>
          {idle ? (
            <>
              <h1 className="font-book text-4xl font-semibold tracking-tight text-balance sm:text-6xl">How good is this book?</h1>
              <p className="mt-4 max-w-xl text-lg leading-relaxed text-pretty text-soft">
                The Comprehensive Book Rating turns reader ratings, written reviews and the author&apos;s record into one score out of 100.
              </p>
            </>
          ) : (
            <h1>
              <button type="button" onClick={goHome} className="min-h-11 cursor-pointer px-3 font-book text-xl font-semibold sm:text-2xl">
                CBR Dashboard
              </button>
            </h1>
          )}
          <div className={`w-full ${idle ? "mt-7" : "mt-3"}`}>
            <SearchBar value={text} onChange={setText} onSearch={search} loading={status === "loading"} />
          </div>
          {idle && (
            <div className="mt-6 flex flex-wrap items-center justify-center gap-2 text-soft">
              Try
              {EXAMPLES.map((t) => (
                <button key={t} type="button" onClick={() => search(t)} className="min-h-11 cursor-pointer rounded-lg border border-line px-3.5 text-ink hover:border-lamp">
                  {t}
                </button>
              ))}
            </div>
          )}
        </header>

        {status === "loading" && <Skeleton />}

        {status === "error" && (
          <p role="alert" className="glass mx-auto max-w-xl rounded-2xl p-6 text-center leading-relaxed">{error}</p>
        )}

        <AnimatePresence mode="wait">
          {ready && (
            <motion.div key={book.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.25 }} className="flex flex-col gap-4 lg:gap-6">
              {data.warnings.map((w) => (
                <p key={w} role="status" className="rounded-xl border border-mid/40 px-4 py-3 text-sm">{w}</p>
              ))}

              <div className="grid items-start gap-4 lg:grid-cols-[20rem_1fr] lg:gap-6">
                <BookProfileCard book={book} inputs={inputs}>
                  {data.matches.length > 1 && (
                    <label className="mt-4 block text-sm text-soft">
                      Not the right book?
                      <select
                        value={book.id}
                        onChange={(e) => search(data.query, e.target.value)}
                        className="mt-1 min-h-12 w-full rounded-lg border border-line bg-panel px-3 text-base text-ink"
                      >
                        {data.matches.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.title}{m.author && `, ${m.author}`}{m.year && ` (${m.year})`}
                          </option>
                        ))}
                      </select>
                    </label>
                  )}
                </BookProfileCard>

                <div className="flex min-w-0 flex-col gap-4 lg:gap-6">
                  <section aria-label="CBR score" className="flex flex-col items-center gap-4 px-2 py-2 text-center">
                    <ScoreDial score={rating.cbr} />

                    <div className="max-w-md text-sm leading-relaxed text-balance text-soft">
                      {source === "goodreads" && percentiles.length > 0 && (
                        <p className="text-base text-ink">
                          {beats === 0 ? "Among the lowest scores" : `Scores higher than ${Math.min(beats, 99)}%`} of 10,000 popular books.
                        </p>
                      )}
                      {inputs.reviewsCount === 0 && (
                        <p>
                          Provisional: the number of text reviews is missing, so this score can&apos;t pass 75.
                          {!sets.goodreads && " Add the Goodreads figures below to complete it."}
                        </p>
                      )}
                      {inputs.ratingsCount === 0 && <p>With no ratings, its quality score is just the 3.8 starting average.</p>}
                    </div>

                    {sets.goodreads && (
                      <fieldset className="flex w-full max-w-md rounded-xl border border-line p-1">
                        <legend className="sr-only">Which ratings to use</legend>
                        {[
                          ["goodreads", "Goodreads"],
                          ["catalogues", "Open Library + Google"],
                        ].map(([value, label]) => (
                          <label
                            key={value}
                            className="flex min-h-11 flex-1 cursor-pointer items-center justify-center rounded-lg px-2 text-sm font-semibold text-soft has-checked:bg-line has-checked:text-ink has-focus-visible:outline-2 has-focus-visible:outline-lamp"
                          >
                            <input
                              type="radio"
                              name="source"
                              value={value}
                              checked={source === value}
                              onChange={() => updateNotes({ source: value === "catalogues" ? value : undefined })}
                              className="sr-only"
                            />
                            {label}
                          </label>
                        ))}
                      </fieldset>
                    )}

                    <div className="flex w-full max-w-md gap-2">
                      <button
                        type="button"
                        aria-pressed={Boolean(saved)}
                        onClick={() => changeShelf(saved ? shelf.filter((b) => b.key !== key) : [...shelf, entry()])}
                        className={`flex-1 ${saved ? quiet : "min-h-12 cursor-pointer rounded-xl bg-lamp px-5 font-semibold text-night"}`}
                      >
                        {saved ? "On your shelf" : "Save to shelf"}
                      </button>
                      <button type="button" onClick={share} className={`flex-1 ${quiet}`}>
                        {shared ? "Link copied" : "Share score"}
                      </button>
                    </div>
                  </section>

                  {!sets.goodreads && (
                    <GoodreadsPanel key={key} book={book} pasted={pasted} onPasted={(p) => updateNotes({ pasted: { ...pasted, ...p }, edits: undefined, source: undefined })} onClear={() => updateNotes({ pasted: undefined })} />
                  )}
                  <div className="grid gap-3 sm:gap-4 md:grid-cols-3">
                    {METRICS.map((m) => (
                      <MetricCard key={m.key} name={m.name} explanation={m.explanation} score={rating.scores[m.key]} points={rating.points[m.key]} max={rating.maxPoints[m.key]} />
                    ))}
                  </div>
                  {sets.goodreads && (
                    <GoodreadsPanel key={key} book={book} pasted={pasted} onPasted={(p) => updateNotes({ pasted: { ...pasted, ...p }, edits: undefined, source: undefined })} onClear={() => updateNotes({ pasted: undefined })} />
                  )}
                  <InputEditor
                    key={`edit-${key}`}
                    base={base}
                    edits={edits}
                    onEdit={(k, v) => updateNotes({ edits: { ...edits, [k]: v } })}
                    onReset={() => updateNotes({ edits: undefined })}
                  />
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {(idle || ready) && (
          <Shelf shelf={shelf} currentKey={ready ? key : undefined} onOpen={(b) => search(b.q, b.id)} onRemove={(k) => changeShelf(shelf.filter((b) => b.key !== k))} />
        )}
        {idle && top.length > 0 && <TopBooks books={top} onOpen={search} />}

        <footer className="border-t border-line pt-5 text-sm leading-relaxed text-soft">
          Goodreads figures come from the{" "}
          <a href="https://github.com/zygmuntz/goodbooks-10k" target="_blank" rel="noreferrer" className="text-ink underline underline-offset-4">goodbooks-10k</a>{" "}
          dataset (2017), used under{" "}
          <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noreferrer" className="text-ink underline underline-offset-4">CC BY-SA 4.0</a>.
          Other data is from Open Library and Google Books. This site isn&apos;t affiliated with Goodreads.
        </footer>
      </main>
    </MotionConfig>
  );
}
