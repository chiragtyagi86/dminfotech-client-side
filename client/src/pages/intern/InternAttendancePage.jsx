import { useState } from "react";
import { Plus } from "lucide-react";
import { internApi } from "../../lib/api";
import { useFeedback } from "../../panel/context";
import { dateOnly, monthStart } from "../../panel/format";
import { useAsync, useFilters } from "../../panel/hooks";
import { Button, Card, DataTable, FilterBar, FormGrid, Modal, MonthCalendar, Notice, PageHeader, StatusPill, SubmitButton, TextField } from "../../panel/ui";
import { CODES, dayFor } from "./attendanceCodes";

const ATTENDANCE_COLUMNS = [
  { key: "date", header: "Date", className: "is-nowrap", render: (row) => dateOnly(row.attendance_date) },
  { key: "check_in", header: "In" },
  { key: "check_out", header: "Out" },
  { key: "working_hours", header: "Hours" },
  { key: "status", header: "Status", render: (row) => <StatusPill status={row.status} /> },
];
const LEAVE_COLUMNS = [
  { key: "from", header: "From", className: "is-nowrap", render: (row) => dateOnly(row.start_date) },
  { key: "to", header: "To", className: "is-nowrap", render: (row) => dateOnly(row.end_date) },
  { key: "reason", header: "Reason", className: "is-muted is-wide" },
  { key: "status", header: "Status", render: (row) => <StatusPill status={row.status} /> },
];

export default function InternAttendancePage() {
  const history = useAsync(() => internApi.getHistory("attendance"));
  const leaves = useAsync(async () => (await internApi.getMyLeaves()) || []);
  const [requesting, setRequesting] = useState(false);
  const filters = useFilters(history.data?.rows || [], {
    selects: [
      { key: "status", label: "All statuses", get: (row) => row.status, options: ["Present", "Late", "Half Day", "Absent"] },
    ],
    date: (row) => row.attendance_date,
  });

  const leaveFilters = useFilters(leaves.data || [], {
    selects: [
      { key: "status", label: "All statuses", get: (row) => row.status, options: ["Pending", "Approved", "Rejected"] },
    ],
    date: (row) => row.start_date,
  });

  const summary = history.data?.summary || {};

  return (
    <>
      <PageHeader
        title="Attendance"
        loading={history.loading && !history.data}
        figures={[{ label: "Days", value: summary.totalDays || 0 }, { label: "Present", value: summary.presentDays || 0 }, { label: "Absent", value: summary.absentDays || 0 }, { label: "Hours worked", value: summary.totalHours || 0 }]}
        actions={<Button variant="primary" icon={Plus} onClick={() => setRequesting(true)}>Request leave</Button>}
      />
      <CalendarCard />
      <Card title="Leave requests" flush>
        <FilterBar inset {...leaveFilters.bar} />
        <DataTable columns={LEAVE_COLUMNS} rows={leaveFilters.rows} pageKey={leaveFilters.key} loading={leaves.loading} error={leaves.error} onRetry={leaves.reload} empty={leaveFilters.active ? { title: "Nothing matches", body: "Try another search or filter." } : { title: "No leave requests yet" }} />
      </Card>
      <Card title="History" flush>
        <FilterBar inset {...filters.bar} />
        <DataTable columns={ATTENDANCE_COLUMNS} rows={filters.rows} pageKey={filters.key} loading={history.loading} error={history.error} onRetry={history.reload} empty={filters.active ? { title: "Nothing matches", body: "Try another search or filter." } : { title: "No attendance yet" }} />
      </Card>
      {requesting && <LeaveForm onClose={() => setRequesting(false)} onSaved={leaves.reload} />}
    </>
  );
}

function CalendarCard() {
  const [month, setMonth] = useState(monthStart);
  const key = month.toLocaleDateString("en-CA").slice(0, 7);
  // Keeping the key with the result stops one month's marks showing under another.
  const { data, error } = useAsync(async () => ({ key, days: (await internApi.getCalendar(month.getFullYear(), month.getMonth() + 1)).days || {} }), key);
  const days = data?.key === key ? data.days : {};

  function dayInfo(date) {
    const { mark, ...info } = dayFor(days[date]);
    return { ...info, content: mark && <strong>{mark}</strong> };
  }

  return (
    <MonthCalendar month={month} onMonth={setMonth} day={dayInfo}>
      {error && <Notice tone="error">{error}</Notice>}
      <div className="dm-legend">
        {CODES.map(([code, label, tone]) => <span key={code}><i className={`is-${tone}`}>{code}</i>{label}</span>)}
        <span><i className="is-holiday" />Holiday</span>
      </div>
    </MonthCalendar>
  );
}

function LeaveForm({ onClose, onSaved }) {
  const { toast } = useFeedback();
  const [form, setForm] = useState({ start_date: "", end_date: "", reason: "" });
  const [saving, setSaving] = useState(false);
  const bind = (key) => ({ value: form[key], onChange: (value) => setForm((prev) => ({ ...prev, [key]: value })) });

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    try {
      await internApi.requestLeave(form);
      toast.success("Leave request submitted.");
      onSaved();
      onClose();
    } catch (err) {
      toast.error(err?.message || "Unable to request leave.");
      setSaving(false);
    }
  }

  return (
    <Modal
      title="Request leave"
      onClose={onClose}
      onSubmit={handleSubmit}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <SubmitButton saving={saving} label="Submit request" />
        </>
      }
    >
      <FormGrid>
        <TextField label="From" type="date" required {...bind("start_date")} />
        <TextField label="To" type="date" required min={form.start_date || undefined} {...bind("end_date")} />
        <TextField multiline label="Reason" {...bind("reason")} />
      </FormGrid>
    </Modal>
  );
}
