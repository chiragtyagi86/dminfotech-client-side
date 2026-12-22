import { ChevronLeft, ChevronRight } from "lucide-react";
import { today } from "../format";
import { Card, IconButton } from "./basic";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/**
 * day(date) -> { tone?, holiday?, label?, content? } for a YYYY-MM-DD date.
 * month is any Date on the first of the month. With onSelect, days become buttons.
 */
export function MonthCalendar({ month, onMonth, day, selected, onSelect, children }) {
  const year = month.getFullYear();
  const index = month.getMonth();
  const count = new Date(year, index + 1, 0).getDate();
  const move = (delta) => onMonth(new Date(year, index + delta, 1));

  return (
    <Card
      title={month.toLocaleDateString("en-IN", { month: "long", year: "numeric" })}
      actions={
        <>
          <IconButton label="Previous month" icon={ChevronLeft} onClick={() => move(-1)} />
          <IconButton label="Next month" icon={ChevronRight} onClick={() => move(1)} />
        </>
      }
    >
      <div className="dm-cal">
        {WEEKDAYS.map((name) => <b key={name}>{name}</b>)}
        {Array.from({ length: month.getDay() }, (_, i) => <span key={`blank-${i}`} />)}
        {Array.from({ length: count }, (_, i) => {
          const date = `${year}-${String(index + 1).padStart(2, "0")}-${String(i + 1).padStart(2, "0")}`;
          return <Day key={date} date={date} info={day(date) || {}} selected={selected === date} onSelect={onSelect} />;
        })}
      </div>
      {children}
    </Card>
  );
}

export function Day({ date, info, heading, selected, onSelect }) {
  const className = ["dm-day", info.tone && `is-${info.tone}`, info.holiday && "is-holiday", date === today() && "is-today"].filter(Boolean).join(" ");
  const body = (
    <>
      <span>{heading || Number(date.slice(8))}</span>
      {info.content}
      {info.label && <span className="dm-sr">{info.label}</span>}
    </>
  );
  if (!onSelect) return <div className={className} title={info.label}>{body}</div>;
  return <button type="button" className={className} title={info.label} aria-pressed={selected} onClick={() => onSelect(date)}>{body}</button>;
}
