import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useSearchParams } from "react-router-dom";

export function useDebounced(value, delay = 250) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}

/**
 * Loads data on mount and whenever `key` changes. Late responses from an
 * earlier key are dropped, and existing data stays visible during a reload.
 */
export function useAsync(load, key = "") {
  const [state, setState] = useState({ data: undefined, loading: true, error: "" });
  const loadRef = useRef(load);
  const request = useRef(0);

  useEffect(() => {
    loadRef.current = load;
  });

  const reload = useCallback(async () => {
    const id = ++request.current;
    setState((prev) => ({ ...prev, loading: true, error: "" }));
    try {
      const data = await loadRef.current();
      if (id === request.current) setState({ data, loading: false, error: "" });
    } catch (err) {
      console.error(err);
      if (id === request.current) {
        setState((prev) => ({ ...prev, loading: false, error: err?.message || "Something went wrong." }));
      }
    }
  }, []);

  useEffect(() => {
    const requests = request;
    reload();
    return () => {
      requests.current += 1;
    };
  }, [key, reload]);

  const setData = useCallback((update) => {
    setState((prev) => ({ ...prev, data: typeof update === "function" ? update(prev.data) : update }));
  }, []);

  return { ...state, reload, setData };
}

/**
 * Page state for a list. Whenever `key` (the active filters) changes, it returns to page 1.
 * Pass the total row count to keep the page in range.
 */
export function usePager(key = "", initialSize = 10) {
  const [size, setSizeState] = useState(initialSize);
  const [state, setState] = useState({ key, page: 1 });
  if (state.key !== key) setState({ key, page: 1 });
  return {
    page: state.key === key ? state.page : 1,
    size,
    setPage: (next) => setState({ key, page: next }),
    setSize: (next) => {
      setSizeState(next);
      setState({ key, page: 1 });
    },
  };
}

/** Rows of the current page, plus props for <Pagination>. */
export function paginate(rows, pager) {
  const page = Math.min(pager.page, Math.max(1, Math.ceil(rows.length / pager.size)));
  const start = (page - 1) * pager.size;
  return { start, rows: rows.slice(start, start + pager.size), pagination: { ...pager, page, total: rows.length } };
}

const EMPTY_FILTERS = { search: "", from: "", to: "" };

/**
 * Client-side search and filters. Spread `bar` into <FilterBar>.
 * search: row => text to match
 * selects: [{ key, label, get: row => value, options? }], options default to the values found in rows
 * date: row => date value, adds a from/to range
 */
export function useFilters(rows, { search, selects = [], date } = {}) {
  const [values, setValues] = useState(EMPTY_FILTERS);
  const query = values.search.trim().toLowerCase();

  const shown = rows.filter((row) => {
    if (query && !String(search(row)).toLowerCase().includes(query)) return false;
    if (selects.some(({ key, get }) => values[key] && String(get(row) ?? "") !== values[key])) return false;
    if (date && (values.from || values.to)) {
      const day = String(date(row) ?? "").slice(0, 10);
      if (!day || (values.from && day < values.from) || (values.to && day > values.to)) return false;
    }
    return true;
  });

  const active = Boolean(query || (date && (values.from || values.to)) || selects.some(({ key }) => values[key]));
  return {
    rows: shown,
    key: JSON.stringify(values),
    active,
    bar: {
      values,
      active,
      onChange: (key, value) => setValues((prev) => ({ ...prev, [key]: value })),
      onClear: () => setValues(EMPTY_FILTERS),
      hasSearch: Boolean(search),
      hasDate: Boolean(date),
      selects: selects.map(({ key, label, get, options }) => ({
        key,
        label,
        options: options || [...new Set(rows.map(get).filter(Boolean).map(String))].sort(),
      })),
    },
  };
}

/** Remembers which view (board, table, …) was chosen for a page. */
export function useView(page, options) {
  const storageKey = `dm-view-${page}`;
  const [view, setView] = useState(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      return options.includes(saved) ? saved : options[0];
    } catch {
      return options[0];
    }
  });
  function change(next) {
    setView(next);
    try {
      localStorage.setItem(storageKey, next);
    } catch {
      // The view still changes for this visit.
    }
  }
  return [view, change];
}

/** Id of the record open beside a list, kept in ?open= so refresh and Back work. */
export function useOpenItem() {
  const [params, setParams] = useSearchParams();
  const openId = params.get("open") || "";
  function setOpen(id) {
    const next = String(id ?? "");
    if (next === openId) return;
    setParams(
      (prev) => {
        const copy = new URLSearchParams(prev);
        if (next) copy.set("open", next);
        else copy.delete("open");
        return copy;
      },
      // Opening adds a history entry; switching and closing do not.
      { replace: Boolean(openId) }
    );
  }
  return [openId, setOpen];
}

export function useMedia(query) {
  return useSyncExternalStore(
    (notify) => {
      const media = window.matchMedia(query);
      media.addEventListener("change", notify);
      return () => media.removeEventListener("change", notify);
    },
    () => window.matchMedia(query).matches
  );
}

/**
 * Shows a change before the server confirms it. `action` must refresh the rows before
 * it resolves. When it fails, the patch is dropped and the row returns to where it was.
 */
export function useOptimistic(rows) {
  const [patches, setPatches] = useState({});
  async function move(id, patch, action) {
    setPatches((prev) => ({ ...prev, [id]: patch }));
    try {
      await action();
    } finally {
      setPatches((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
    }
  }
  return [rows.map((row) => (patches[row.id] ? { ...row, ...patches[row.id] } : row)), move];
}

/** Below this width, details open as a sheet instead of beside the list. */
export const NARROW = "(max-width: 1100px), (max-height: 720px)";

/** Which row an inbox shows: the opened one, or the first when there is room beside the list. */
export function useInboxItem(rows, openId, idKey = "id") {
  const narrow = useMedia(NARROW);
  return rows.find((row) => String(row[idKey]) === openId) || (!narrow && !openId ? rows[0] : undefined);
}

const FIT_TOP = 72; // the top bar plus a gap
const FIT_GAP = 16;
const FIT_MIN = 300;

/**
 * Keeps a sticky side panel inside the screen: its height is limited to the space between
 * where it currently starts and the bottom of the window, so its own content scrolls and
 * its footer stays visible. Attach the returned ref to the panel.
 */
export function useFitHeight() {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    function fit() {
      const space = window.innerHeight - Math.max(FIT_TOP, el.getBoundingClientRect().top) - FIT_GAP;
      el.style.setProperty("--fit", `${Math.max(FIT_MIN, Math.floor(space))}px`);
    }
    fit();
    // Content above can change height, for example when filters wrap.
    const observer = new ResizeObserver(fit);
    observer.observe(document.body);
    window.addEventListener("scroll", fit, { passive: true });
    window.addEventListener("resize", fit);
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", fit);
      window.removeEventListener("resize", fit);
    };
  }, []);
  return ref;
}
