import { useEffect, useId, useRef } from "react";
import { CalendarDays, Columns3, LayoutGrid, Table2, X } from "lucide-react";
import { NARROW, useFitHeight, useMedia } from "../hooks";
import { EmptyState, IconButton } from "./basic";
import { Modal } from "./overlay";

const VIEWS = {
  board: ["Board", Columns3],
  table: ["Table", Table2],
  cards: ["Cards", LayoutGrid],
  calendar: ["Calendar", CalendarDays],
};

export function ViewSwitch({ views, value, onChange }) {
  return (
    <div className="dm-viewswitch" role="group" aria-label="View">
      {views.map((key) => {
        const [label, Icon] = VIEWS[key];
        return (
          <button key={key} type="button" aria-pressed={value === key} onClick={() => onChange(key)}>
            <Icon size={15} aria-hidden="true" /> {label}
          </button>
        );
      })}
    </div>
  );
}

/** A list with an Inspector beside it. Pass the Inspector (or nothing) as `inspector`. */
export function SplitView({ children, inspector, inbox = false }) {
  return (
    <div className={`dm-work ${inbox ? "is-inbox" : ""} ${inspector ? "is-open" : ""}`}>
      <div className="dm-stack">{children}</div>
      {inspector}
    </div>
  );
}

/** Details of the selected record: a side panel on wide screens, a sheet on narrow ones. */
export function Inspector(props) {
  const narrow = useMedia(NARROW);
  if (narrow) return <Modal variant="drawer" size="lg" {...props} />;
  return <InspectorPanel {...props} />;
}

function InspectorPanel({ title, description, onClose, footer, children }) {
  const titleId = useId();
  const panel = useFitHeight();
  const heading = useRef(null);
  const close = useRef(onClose);

  useEffect(() => {
    close.current = onClose;
  });

  useEffect(() => {
    if (!close.current) return undefined;
    const opener = document.activeElement;
    heading.current.focus({ preventScroll: true });
    function onKey(event) {
      if (event.key === "Escape" && !document.querySelector("dialog[open]")) close.current?.();
    }
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      if (opener?.isConnected) opener.focus({ preventScroll: true });
    };
  }, []);

  return (
    <aside ref={panel} className="dm-inspector" aria-labelledby={titleId}>
      <header>
        <div>
          <h2 id={titleId} ref={heading} tabIndex={-1}>{title}</h2>
          {description && <p>{description}</p>}
        </div>
        {onClose && <IconButton label="Close details" icon={X} onClick={onClose} />}
      </header>
      <div className="dm-inspector-body">{children}</div>
      {footer && <footer>{footer}</footer>}
    </aside>
  );
}

export function InboxList({ rows, current, idKey = "id", onOpen, render, empty = "Nothing here yet" }) {
  if (!rows.length) return <div className="dm-card"><EmptyState title={empty} /></div>;
  return (
    <ul className="dm-inbox">
      {rows.map((row) => (
        <li key={row[idKey]}>
          <button type="button" aria-current={row === current} onClick={() => onOpen(row[idKey])}>{render(row)}</button>
        </li>
      ))}
    </ul>
  );
}

/** Editor frame: writing area on the left, publish controls and extras on the right. */
export function EditorLayout({ publish, side, onSubmit, children }) {
  const panel = useFitHeight();
  const Tag = onSubmit ? "form" : "div";
  return (
    <Tag className="dm-editor" onSubmit={onSubmit}>
      <div className="dm-form">{children}</div>
      <div ref={panel} className="dm-editor-side">
        <div className="dm-publish">{publish}</div>
        {side}
      </div>
    </Tag>
  );
}

/** Vertical section list with its content beside it. tabs: [[key, label, marker?, markerClass?]] */
export function SideTabs({ tabs, value, onChange, children }) {
  return (
    <div className="dm-sidetabs">
      <nav aria-label="Sections">
        {tabs.map(([key, label, marker, tone]) => (
          <button key={key} type="button" aria-pressed={value === key} onClick={() => onChange(key)}>
            {marker && <i className={tone}>{marker}</i>}
            {label}
          </button>
        ))}
      </nav>
      <div className="dm-form">{children}</div>
    </div>
  );
}
