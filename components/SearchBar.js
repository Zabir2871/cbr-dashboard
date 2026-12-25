"use client";

export default function SearchBar({ value, onChange, onSearch, loading }) {
  return (
    <form
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        e.currentTarget.querySelector("input")?.blur(); // closes the phone keyboard
        onSearch(value);
      }}
      className="glow mx-auto flex w-full max-w-2xl items-center rounded-2xl bg-panel p-1.5"
    >
      <input
        type="search"
        enterKeyHint="search"
        autoComplete="off"
        aria-label="Book title or author"
        placeholder="Book title or author"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="min-w-0 flex-1 bg-transparent px-4 py-3 text-base outline-none placeholder:text-soft sm:text-lg"
      />
      <button
        type="submit"
        disabled={loading || value.trim().length < 2}
        className="min-h-12 shrink-0 cursor-pointer rounded-xl bg-lamp px-5 font-semibold text-night transition-opacity disabled:cursor-default disabled:opacity-60"
      >
        {loading ? "Rating…" : "Rate book"}
      </button>
    </form>
  );
}
