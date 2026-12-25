"use client";

import { useEffect, useId, useRef, useState } from "react";

// Suggests popular books as you type. Enter searches the full catalogues for whatever was typed.
export default function SearchBar({ value, onChange, onSearch, loading }) {
  const [items, setItems] = useState([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const input = useRef(null);
  const typed = useRef(false); // only suggest after real typing, not when a result fills the box
  const listId = useId();

  useEffect(() => {
    if (!typed.current || value.trim().length < 2) {
      setItems([]);
      return;
    }
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/suggest?q=${encodeURIComponent(value.trim())}`, { signal: controller.signal });
        const { suggestions } = await res.json();
        setItems(suggestions ?? []);
        setActive(-1);
      } catch {
        // Suggestions are a bonus; the search button still works.
      }
    }, 120);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [value]);

  const go = (query, id) => {
    typed.current = false;
    setOpen(false);
    setItems([]);
    input.current?.blur(); // closes the phone keyboard
    onSearch(query, id);
  };

  const showing = open && items.length > 0;

  const onKeyDown = (e) => {
    if (e.key === "Escape") setOpen(false);
    if (!showing) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const step = e.key === "ArrowDown" ? 1 : -1;
      setActive((i) => ((i + 1 + step + items.length + 1) % (items.length + 1)) - 1);
    }
    if (e.key === "Enter" && active >= 0) {
      e.preventDefault();
      go(items[active].title, items[active].id);
    }
  };

  return (
    <form
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        go(value);
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
      className="relative z-20 mx-auto w-full max-w-2xl text-left"
    >
      <div className="glow flex items-center rounded-2xl bg-panel p-1.5">
        <input
          ref={input}
          type="search"
          role="combobox"
          aria-expanded={showing}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
          enterKeyHint="search"
          autoComplete="off"
          aria-label="Book title or author"
          placeholder="Book title or author"
          value={value}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          onChange={(e) => {
            typed.current = true;
            setOpen(true);
            onChange(e.target.value);
          }}
          className="min-w-0 flex-1 bg-transparent px-4 py-3 text-base outline-none placeholder:text-soft sm:text-lg"
        />
        <button
          type="submit"
          disabled={loading || value.trim().length < 2}
          className="min-h-12 shrink-0 cursor-pointer rounded-xl bg-lamp px-5 font-semibold text-night transition-opacity disabled:cursor-default disabled:opacity-60"
        >
          {loading ? "Rating…" : "Rate book"}
        </button>
      </div>

      <ul
        id={listId}
        role="listbox"
        aria-label="Suggested books"
        hidden={!showing}
        className="absolute inset-x-0 top-full mt-2 overflow-hidden rounded-2xl border border-line bg-panel p-1.5 shadow-2xl"
      >
        {items.map((s, i) => (
          <li
            key={s.id}
            id={`${listId}-${i}`}
            role="option"
            aria-selected={i === active}
            onPointerDown={(e) => e.preventDefault()} // keep focus so the tap isn't lost to blur
            onClick={() => go(s.title, s.id)}
            onPointerMove={() => setActive(i)}
            className={`flex min-h-13 cursor-pointer flex-col justify-center rounded-xl px-4 py-2 ${i === active ? "bg-line" : ""}`}
          >
            <span className="truncate font-book font-semibold">{s.title}</span>
            <span className="truncate text-sm text-soft">
              {s.author}
              {s.year && `, ${s.year}`}
            </span>
          </li>
        ))}
      </ul>
    </form>
  );
}
