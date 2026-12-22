import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search } from "lucide-react";

/** Keyboard-first jump menu over panel pages and quick actions. */
export default function CommandMenu({ items, onClose }) {
  const navigate = useNavigate();
  const dialog = useRef(null);
  const [query, setQuery] = useState("");
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const el = dialog.current;
    el.showModal();
    return () => el.close();
  }, []);

  const q = query.trim().toLowerCase();
  const results = items.filter((item) => item.label.toLowerCase().includes(q));

  function open(item) {
    onClose();
    navigate(item.href);
  }

  function onKeyDown(event) {
    if (event.key === "Enter" && results[index]) {
      event.preventDefault();
      open(results[index]);
    }
    if ((event.key === "ArrowDown" || event.key === "ArrowUp") && results.length) {
      event.preventDefault();
      const next = (index + (event.key === "ArrowDown" ? 1 : -1) + results.length) % results.length;
      setIndex(next);
      document.getElementById(`dm-cmd-${next}`)?.scrollIntoView({ block: "nearest" });
    }
  }

  return (
    <dialog
      ref={dialog}
      className="dm-dialog dm-command"
      aria-label="Search"
      onCancel={(e) => { e.preventDefault(); onClose(); }}
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="dm-command-input">
        <Search size={17} aria-hidden="true" />
        <input
          role="combobox"
          aria-expanded="true"
          aria-controls="dm-cmd-list"
          aria-activedescendant={results[index] ? `dm-cmd-${index}` : undefined}
          aria-label="Search pages and actions"
          placeholder="Go to a page or start something new"
          value={query}
          onChange={(e) => { setQuery(e.target.value); setIndex(0); }}
          onKeyDown={onKeyDown}
        />
      </div>
      <ul id="dm-cmd-list" role="listbox" aria-label="Results">
        {results.map((item, i) => {
          const { icon: Icon, label, href } = item;
          return (
            <li
              key={href}
              id={`dm-cmd-${i}`}
              role="option"
              aria-selected={i === index}
              onMouseMove={() => setIndex(i)}
              onClick={() => open(item)}
            >
              <Icon size={16} aria-hidden="true" /> {label}
            </li>
          );
        })}
      </ul>
      {!results.length && <p className="dm-command-none">Nothing matches “{query}”.</p>}
    </dialog>
  );
}
