// Small per-browser store. Every call is safe when storage is blocked or full.

const read = (key, fallback) => {
  try {
    return JSON.parse(window.localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
};
const write = (key, value) => {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Private browsing or a full disk: the app still works, it just won't remember.
  }
};

export const loadShelf = () => read("cbr-shelf", []);
export const saveShelf = (shelf) => write("cbr-shelf", shelf);

// Figures the reader pasted or typed, kept per book.
export const loadNotes = (key) => read("cbr-notes", {})[key] ?? {};
export const saveNotes = (key, notes) => {
  const all = read("cbr-notes", {});
  if (Object.keys(notes).length) all[key] = notes;
  else delete all[key];
  write("cbr-notes", all);
};
