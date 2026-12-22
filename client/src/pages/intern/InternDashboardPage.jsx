import { useEffect, useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import { FileText, LogIn, LogOut } from "lucide-react";
import { internApi } from "../../lib/api";
import { useFeedback } from "../../panel/context";
import { dateOnly, formatDate, today } from "../../panel/format";
import { useAsync } from "../../panel/hooks";
import { Button, ButtonLink, Card, Cell, Day, EmptyState, Modal, Notice, StatusPill, SubmitButton, TextField } from "../../panel/ui";
import { dayFor } from "./attendanceCodes";

export default function InternDashboardPage() {
  const { data, refresh } = useOutletContext();
  const { toast } = useFeedback();
  const [saving, setSaving] = useState(false);
  const [late, setLate] = useState(null); // { text, reason }
  const [confirmHalfDay, setConfirmHalfDay] = useState(false);

  const attendance = data.todayAttendance;
  const checkedIn = Boolean(attendance?.check_in);
  const checkedOut = Boolean(attendance?.check_out);

  async function handleCheckIn(reason) {
    try {
      setSaving(true);
      await internApi.checkIn(reason);
      setLate(null);
      toast.success(reason ? "Checked in. Your late arrival was sent for verification." : "Checked in.");
      await refresh();
    } catch (err) {
      if (err.code === "LATE_REASON_REQUIRED") setLate({ text: err.message, reason: "" });
      else toast.error(err?.message || "Something went wrong.");
    } finally {
      setSaving(false);
    }
  }

  async function handleCheckOut(halfDay) {
    try {
      setSaving(true);
      await internApi.checkOut(halfDay);
      setConfirmHalfDay(false);
      toast.success(halfDay ? "Checked out. Today is marked as a half day." : "Checked out.");
      await refresh();
    } catch (err) {
      if (err.code === "EARLY_CHECKOUT_CONFIRM") setConfirmHalfDay(true);
      else toast.error(err?.message || "Something went wrong.");
    } finally {
      setSaving(false);
    }
  }

  const reported = data.reports?.some((row) => dateOnly(row.report_date) === today());
  const timeline = [
    ["Check in", attendance?.check_in, checkedIn],
    ["Daily report", reported ? "Submitted" : "Not yet", reported],
    ["Check out", attendance?.check_out, checkedOut],
  ];

  return (
    <>
      <section className="dm-clock">
        <div>
          <h1>Hello, {data.profile?.full_name || "Intern"}</h1>
          <Clock />
          <p>{[data.profile?.role || "Intern", data.profile?.intern_id].filter(Boolean).join(" · ")}</p>
        </div>
        <div className="dm-clock-card">
          <div className="dm-toolbar">
            <strong>{checkedOut ? "Done for today" : checkedIn ? "You are checked in" : "Ready to start?"}</strong>
            {attendance?.status && <StatusPill status={attendance.status} />}
          </div>
          <ol className="dm-timeline">
            {timeline.map(([label, value, done]) => <li key={label} className={done ? "is-done" : ""}>{label}<span>{value || "Not yet"}</span></li>)}
          </ol>
          {!checkedIn && <Button variant="primary" icon={LogIn} disabled={saving} onClick={() => handleCheckIn()}>Check in</Button>}
          {checkedIn && !checkedOut && <Button variant="primary" icon={LogOut} disabled={saving} onClick={() => handleCheckOut()}>Check out</Button>}
          {checkedIn && !reported && <ButtonLink to="/intern/reports?new=1" icon={FileText}>Write today&apos;s report</ButtonLink>}
        </div>
      </section>

      {attendance?.verification_status === "Pending" && <Notice tone="warning">Your late check-in today is waiting for approval.</Notice>}
      {attendance?.verification_status === "Rejected" && <Notice tone="error">Your late check-in today was rejected by an admin.</Notice>}

      <Week key={attendance?.status} />
      <div className="dm-cols">
        <Recent title="Your tasks" link="/intern/tasks" rows={data.tasks} render={(row) => <><Cell title={row.title} sub={`${row.progress || 0}% done`} /><StatusPill status={row.status} /></>} />
        <Recent title="Latest reports" link="/intern/reports" rows={data.reports} render={(row) => <><Cell title={formatDate(row.report_date)} sub={`${row.hours_worked || 0} hours`} /><StatusPill status={row.mentor_status} /></>} />
      </div>

      {late && (
        <Modal
          size="sm"
          title="You are checking in late"
          description={late.text}
          onClose={() => setLate(null)}
          onSubmit={(e) => { e.preventDefault(); handleCheckIn(late.reason.trim()); }}
          footer={
            <>
              <Button onClick={() => setLate(null)}>Cancel</Button>
              <SubmitButton saving={saving} disabled={!late.reason.trim()} label="Send for verification" />
            </>
          }
        >
          <TextField multiline label="Reason" data-autofocus required value={late.reason} onChange={(reason) => setLate((prev) => ({ ...prev, reason }))} />
        </Modal>
      )}
      {confirmHalfDay && (
        <Modal
          size="sm"
          title="Check out before 5:30 PM?"
          onClose={() => setConfirmHalfDay(false)}
          footer={
            <>
              <Button onClick={() => setConfirmHalfDay(false)}>Cancel</Button>
              <Button variant="primary" disabled={saving} onClick={() => handleCheckOut(true)}>Mark half day</Button>
            </>
          }
        >
          <p className="dm-text">Checking out now marks today as a half day.</p>
        </Modal>
      )}
    </>
  );
}

function Clock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);
  return (
    <>
      <time>{now.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}</time>
      <p>{now.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" })}</p>
    </>
  );
}

function Week() {
  const now = new Date();
  const days = Array.from({ length: 7 }, (_, i) => new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7) + i));
  const { data: marks = {} } = useAsync(async () => {
    // A week can cross into another month.
    const months = [...new Map([days[0], days[6]].map((d) => [d.getMonth(), d])).values()];
    const results = await Promise.all(months.map((d) => internApi.getCalendar(d.getFullYear(), d.getMonth() + 1)));
    return Object.assign({}, ...results.map((result) => result.days));
  });

  return (
    <Card title="This week" actions={<Link className="dm-link" to="/intern/attendance">Full calendar</Link>}>
      <div className="dm-week">
        {days.map((day) => {
          const date = day.toLocaleDateString("en-CA");
          const { mark, ...info } = dayFor(marks[date]);
          return <Day key={date} date={date} heading={day.toLocaleDateString("en-IN", { weekday: "short", day: "numeric" })} info={{ ...info, content: mark && <strong>{mark}</strong> }} />;
        })}
      </div>
    </Card>
  );
}

function Recent({ title, link, rows, render }) {
  return (
    <Card title={title} flush actions={<Link className="dm-link" to={link}>View all</Link>}>
      {rows.length ? <ul className="dm-list">{rows.slice(0, 5).map((row) => <li key={row.id}>{render(row)}</li>)}</ul> : <EmptyState title="Nothing here yet" />}
    </Card>
  );
}
