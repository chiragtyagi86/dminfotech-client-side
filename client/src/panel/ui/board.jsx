import { useState } from "react";
import { Button } from "./basic";

const STEP = 15;

/**
 * lanes: [{ key, label, tone, rows, total?, onMore?, locked? }]. Without onMore, long lanes are
 * cut here and extended on request. locked lanes cannot receive cards.
 * card(row) -> { title, text?, meta?, extra? }
 */
export function Board({ lanes, card, onMove, onOpen, openId, loading }) {
  const [drag, setDrag] = useState(null); // { id, from }
  const [over, setOver] = useState("");
  const [shown, setShown] = useState({});

  function drop(lane) {
    const row = drag && lanes.find((l) => l.key === drag.from)?.rows.find((r) => r.id === drag.id);
    setDrag(null);
    setOver("");
    if (row && lane.key !== drag.from && !lane.locked) onMove(row, lane.key);
  }

  return (
    <div className="dm-board" aria-busy={loading || undefined}>
      {lanes.map((lane) => {
        const limit = lane.onMore ? lane.rows.length : shown[lane.key] || STEP;
        const total = lane.total ?? lane.rows.length;
        const rows = lane.rows.slice(0, limit);
        const accepts = drag && drag.from !== lane.key && !lane.locked;
        return (
          <section
            key={lane.key}
            className={`dm-lane is-${lane.tone} ${accepts && over === lane.key ? "is-over" : ""}`}
            aria-label={lane.label}
            onDragOver={(e) => {
              if (!accepts) return;
              e.preventDefault();
              if (over !== lane.key) setOver(lane.key);
            }}
            onDragLeave={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget)) setOver("");
            }}
            onDrop={(e) => {
              e.preventDefault();
              drop(lane);
            }}
          >
            <header>
              <h2>{lane.label}</h2>
              <span>{total}</span>
            </header>
            <ul>
              {!rows.length && <li className="dm-lane-empty">{loading ? "Loading…" : "Nothing here"}</li>}
              {rows.map((row) => (
                <Ticket
                  key={row.id}
                  row={row}
                  {...card(row)}
                  lane={lane}
                  lanes={lanes}
                  current={String(row.id) === String(openId)}
                  dragging={drag?.id === row.id}
                  onDragStart={() => setDrag({ id: row.id, from: lane.key })}
                  onDragEnd={() => { setDrag(null); setOver(""); }}
                  onMove={onMove}
                  onOpen={onOpen}
                />
              ))}
            </ul>
            {rows.length < total && (
              <Button size="sm" disabled={loading} onClick={lane.onMore || (() => setShown((prev) => ({ ...prev, [lane.key]: limit + STEP })))}>
                Load more ({total - rows.length})
              </Button>
            )}
          </section>
        );
      })}
    </div>
  );
}

function Ticket({ row, title, text, meta, extra, lane, lanes, current, dragging, onDragStart, onDragEnd, onMove, onOpen }) {
  const targets = lanes.filter((l) => l.key !== lane.key && !l.locked);
  return (
    <li
      className={`dm-ticket ${current ? "is-current" : ""} ${dragging ? "is-dragging" : ""}`}
      draggable
      onDragStart={(e) => {
        e.dataTransfer.effectAllowed = "move";
        e.dataTransfer.setData("text/plain", title || "");
        onDragStart();
      }}
      onDragEnd={onDragEnd}
    >
      <button type="button" className="dm-ticket-title" onClick={() => onOpen(row.id)}>{title || "Untitled"}</button>
      {text && <p>{text}</p>}
      {extra}
      <div className="dm-ticket-foot">
        <span>{meta}</span>
        <select className="dm-move" aria-label={`Move ${title || "card"}`} value="" onChange={(e) => onMove(row, e.target.value)}>
          <option value="" disabled>Move to</option>
          {targets.map((l) => <option key={l.key} value={l.key}>{l.label}</option>)}
        </select>
      </div>
    </li>
  );
}
