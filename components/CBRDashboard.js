"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { calculateCBR } from "@/lib/calculateCBR";
import SearchBar from "./SearchBar";
import BookProfileCard from "./BookProfileCard";
import ScoreDial from "./ScoreDial";
import MetricCard from "./MetricCard";
import InputEditor from "./InputEditor";

const EXAMPLES = ["Atomic Habits", "The Intelligent Investor", "Dune"];
const METRICS = [
  { key: "Q", name: "Quality", explanation: "The average rating, pulled towards 3.8 when few people have rated the book." },
  { key: "E", name: "Review engagement", explanation: "How many readers wrote a review, in total and per rating." },
  { key: "A", name: "Author authority", explanation: "How many ratings all of this author's books have received." },
];

function Skeleton() {
  const block = "glass animate-pulse rounded-2xl motion-reduce:animate-none";
  return (
    <div role="status" className="grid gap-4 lg:grid-cols-[20rem_1fr] lg:gap-6">
      <span className="sr-only">Fetching ratings and calculating the score</span>
      <div className={`${block} h-80 lg:h-[36rem]`} />
      <div className="grid gap-4 lg:gap-6">
        <div className={`${block} h-80`} />
        <div className="grid gap-4 md:grid-cols-3">
          {METRICS.map((m) => (
            <div key={m.key} className={`${block} h-52`} />
          ))}
        </div>
      </div>
    </div>
  );
}

export default function CBRDashboard() {
  const [text, setText] = useState("");
  const [status, setStatus] = useState("idle"); // idle | loading | ready | error
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [edits, setEdits] = useState({});
  const inFlight = useRef(null);

  const search = useCallback(async (query, id) => {
    const q = query.trim();
    if (q.length < 2) return;
    inFlight.current?.abort();
    const controller = new AbortController();
    inFlight.current = controller;

    setText(q);
    setStatus("loading");
    setEdits({});
    const params = new URLSearchParams(id ? { q, id } : { q });
    window.history.replaceState(null, "", `?${params}`); // so a result can be refreshed or shared

    try {
      const res = await fetch(`/api/cbr?${params}`, { signal: controller.signal });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error);
      setData({ ...body, query: q });
      setStatus("ready");
    } catch (e) {
      if (controller.signal.aborted) return;
      setError(e instanceof TypeError || e instanceof SyntaxError ? "Could not reach the server. Check your connection and try again." : e.message);
      setStatus("error");
    }
  }, []);

  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    if (p.get("q")) search(p.get("q"), p.get("id") ?? undefined);
    return () => inFlight.current?.abort();
  }, [search]);

  const inputs = useMemo(() => {
    if (!data) return null;
    const pick = (k) => (edits[k] === undefined ? data.book[k] : Number(edits[k]) || 0);
    return {
      ratingsCount: pick("ratingsCount"),
      averageRating: Math.min(5, pick("averageRating")),
      reviewsCount: pick("reviewsCount"),
      authorTotalRatings: pick("authorTotalRatings"),
      authorEstimated: data.book.authorTotalEstimated && edits.authorTotalRatings === undefined,
    };
  }, [data, edits]);
  const rating = useMemo(() => (inputs ? calculateCBR(inputs) : null), [inputs]);

  const idle = status === "idle";

  return (
    <MotionConfig reducedMotion="user">
      <main className="mx-auto flex max-w-7xl flex-col gap-8 px-4 pt-10 pb-16 sm:px-6 lg:pt-14">
        <header className={`flex flex-col items-center text-center ${idle ? "min-h-[60dvh] justify-center" : ""}`}>
          <h1 className={`font-book font-semibold tracking-tight text-balance ${idle ? "text-4xl sm:text-6xl" : "text-2xl sm:text-3xl"}`}>
            How good is this book?
          </h1>
          {idle && (
            <p className="mt-4 max-w-xl text-lg leading-relaxed text-pretty text-soft">
              The Comprehensive Book Rating turns reader ratings, written reviews and the author&apos;s record into one score out of 100.
            </p>
          )}
          <div className="mt-7 w-full">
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
          {status === "ready" && data && (
            <motion.div key={data.book.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.25 }} className="flex flex-col gap-4 lg:gap-6">
              {data.warnings.map((w) => (
                <p key={w} role="status" className="rounded-xl border border-mid/40 px-4 py-3 text-sm">{w}</p>
              ))}

              <div className="grid items-start gap-4 lg:grid-cols-[20rem_1fr] lg:gap-6">
                <div className="flex flex-col gap-4 lg:gap-6">
                  <BookProfileCard book={data.book} inputs={inputs} />
                  {data.matches.length > 1 && (
                    <label className="block text-sm text-soft">
                      Not the right book?
                      <select
                        value={data.book.id}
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
                </div>

                <div className="flex min-w-0 flex-col gap-4 lg:gap-6">
                  <section aria-label="CBR score" className="px-4 py-2">
                    <ScoreDial score={rating.cbr} />
                    {inputs.reviewsCount === 0 && (
                      <p className="mx-auto mt-4 max-w-md text-center text-sm leading-relaxed text-soft">
                        Provisional: the number of text reviews is missing, so this score can&apos;t pass 75.{" "}
                        <button
                          type="button"
                          onClick={() => document.getElementById("reviewsCount")?.focus()}
                          className="min-h-11 cursor-pointer font-semibold text-lamp underline underline-offset-4"
                        >
                          Add review count
                        </button>
                      </p>
                    )}
                    {inputs.ratingsCount === 0 && (
                      <p className="mx-auto mt-4 max-w-md text-center text-sm text-soft">
                        Nobody has rated this book on either site, so its quality score is just the 3.8 starting average.
                      </p>
                    )}
                  </section>
                  <div className="grid gap-4 md:grid-cols-3">
                    {METRICS.map((m) => (
                      <MetricCard key={m.key} name={m.name} explanation={m.explanation} score={rating.scores[m.key]} points={rating.points[m.key]} max={rating.maxPoints[m.key]} />
                    ))}
                  </div>
                  <InputEditor
                    book={data.book}
                    edits={edits}
                    onEdit={(k, v) => setEdits((prev) => ({ ...prev, [k]: v }))}
                    onReset={() => setEdits({})}
                  />
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </MotionConfig>
  );
}
