import { ChevronLeft, ChevronRight, Search, X } from "lucide-react";
import { toneOf } from "../format";
import { paginate, usePager } from "../hooks";
import { Button, EmptyState, IconButton } from "./basic";
import { Select } from "./form";

export function StatusPill({ status, children }) {
  const tone = toneOf(status);
  return <span className={`dm-pill is-${tone}`}>{children ?? status ?? "—"}</span>;
}

/**
 * columns: [{ key, header, render?(row, index), className? }]. Pass empty={{ title, body, action }}.
 * Rows are paged here. Change pageKey to go back to page 1, for example when filters change.
 * When the server does the paging, pass pagination and give only the current page as rows.
 */
export function DataTable({ columns, rows, rowKey = "id", loading, error, onRetry, empty = {}, onRowClick, pageKey, pagination }) {
  const pager = usePager(pageKey);
  const view = pagination ? { start: 0, rows: rows || [], pagination } : paginate(rows || [], pager);

  if (error) {
    return (
      <EmptyState title="Could not load this data" action={onRetry && <Button size="sm" onClick={onRetry}>Try again</Button>}>
        {error}
      </EmptyState>
    );
  }
  const firstLoad = loading && !rows?.length;
  if (!firstLoad && !rows?.length) {
    return <EmptyState title={empty.title || "No records yet"} action={empty.action}>{empty.body}</EmptyState>;
  }

  function handleRowClick(event, row) {
    if (!event.target.closest("a, button, input, select, label")) onRowClick(row);
  }

  return (
    <>
      <div className="dm-table-wrap" aria-busy={loading || undefined}>
        <table className="dm-table">
          <thead>
            <tr>
              {columns.map((c) => (
                <th key={c.key} scope="col" className={c.className}>{c.header}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {firstLoad
              ? [0, 1, 2, 3].map((n) => (
                  <tr key={n}>
                    {columns.map((c) => (
                      <td key={c.key}><span className="dm-skel" /></td>
                    ))}
                  </tr>
                ))
              : view.rows.map((row, index) => (
                  <tr
                    key={row[rowKey] ?? view.start + index}
                    className={onRowClick ? "is-clickable" : undefined}
                    onClick={onRowClick ? (e) => handleRowClick(e, row) : undefined}
                  >
                    {columns.map((c) => (
                      <td key={c.key} className={c.className}>
                        {c.render ? c.render(row, view.start + index) : row[c.key] || "—"}
                      </td>
                    ))}
                  </tr>
                ))}
          </tbody>
        </table>
      </div>
      {!firstLoad && <Pagination {...view.pagination} />}
    </>
  );
}

const PAGE_SIZES = [10, 25, 50, 100];

/** Hidden while everything fits on the smallest page. */
export function Pagination({ page, size, total, setPage, setSize, sizes = PAGE_SIZES }) {
  if (total <= sizes[0]) return null;
  const pages = Math.max(1, Math.ceil(total / size));
  return (
    <nav className="dm-pager" aria-label="Pages">
      <label>
        Rows
        <Select options={sizes.map((n) => [n, n])} value={size} onChange={(e) => setSize(Number(e.target.value))} />
      </label>
      <span role="status">{(page - 1) * size + 1}–{Math.min(page * size, total)} of {total}</span>
      <div className="dm-row">
        <IconButton label="Previous page" icon={ChevronLeft} disabled={page <= 1} onClick={() => setPage(page - 1)} />
        <span>Page {page} of {pages}</span>
        <IconButton label="Next page" icon={ChevronRight} disabled={page >= pages} onClick={() => setPage(page + 1)} />
      </div>
    </nav>
  );
}

/** Toolbar for useFilters: <FilterBar {...filters.bar} placeholder="Search posts" /> */
export function FilterBar({ values, active, onChange, onClear, hasSearch, hasDate, selects, placeholder, inset, children }) {
  return (
    <div className={`dm-toolbar ${inset ? "is-inset" : ""}`}>
      {hasSearch && <SearchInput value={values.search} onChange={(v) => onChange("search", v)} placeholder={placeholder} />}
      {selects.map(({ key, label, options }) => (
        <Select key={key} aria-label={label} placeholder={label} options={options} value={values[key] || ""} onChange={(e) => onChange(key, e.target.value)} />
      ))}
      {hasDate && (
        <>
          <label className="dm-date">From <input type="date" className="dm-input" value={values.from} max={values.to || undefined} onChange={(e) => onChange("from", e.target.value)} /></label>
          <label className="dm-date">To <input type="date" className="dm-input" value={values.to} min={values.from || undefined} onChange={(e) => onChange("to", e.target.value)} /></label>
        </>
      )}
      {active && <Button variant="ghost" icon={X} onClick={onClear}>Clear</Button>}
      {children}
    </div>
  );
}

/** Two-line table cell: bold primary text and a muted second line. */
export function Cell({ title, sub }) {
  return (
    <div className="dm-cell">
      <strong>{title || "—"}</strong>
      {sub && <span>{sub}</span>}
    </div>
  );
}

export function SearchInput({ value, onChange, placeholder }) {
  return (
    <div className="dm-search">
      <Search size={15} aria-hidden="true" />
      <input
        type="search"
        className="dm-input"
        value={value}
        placeholder={placeholder}
        aria-label={placeholder}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}

function toOption(item) {
  return Array.isArray(item) ? item : [item, item];
}

export function Segmented({ options, value, onChange, label }) {
  return (
    <div className="dm-segmented" role="group" aria-label={label}>
      {options.map(toOption).map(([key, text]) => (
        <button key={key} type="button" aria-pressed={value === key} onClick={() => onChange(key)}>
          {text}
        </button>
      ))}
    </div>
  );
}

export function Tabs({ tabs, value, onChange }) {
  return (
    <div className="dm-tabs" role="group" aria-label="Sections">
      {tabs.map(toOption).map(([key, text]) => (
        <button key={key} type="button" aria-pressed={value === key} onClick={() => onChange(key)}>
          {text}
        </button>
      ))}
    </div>
  );
}
