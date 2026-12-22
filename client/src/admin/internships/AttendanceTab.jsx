import { useState } from "react";
import { Plus, Wifi } from "lucide-react";
import { adminApi } from "../../lib/api";
import { useFeedback } from "../../panel/context";
import { dateOnly, formatDate, monthStart, today, toneOf } from "../../panel/format";
import { useFilters, useOpenItem, useView } from "../../panel/hooks";
import {
  Button, Card, Cell, DataTable, EmptyState, FilterBar, FormGrid, Inspector, Modal, MonthCalendar, PageHeader,
  SelectField, SplitView, StatusPill, SubmitButton, TextField, ViewSwitch,
} from "../../panel/ui";

const STATUSES = ["Present", "Late", "Half Day", "Absent"];

export default function AttendanceTab({ data, loading, firstLoad, error, reload, saving, run }) {
  const { confirm } = useFeedback();
  const [marking, setMarking] = useState(false);
  const [view, setView] = useView("attendance", ["calendar", "table"]);
  const [month, setMonth] = useState(monthStart);
  const [openDay, setOpenDay] = useOpenItem();
  const network = data.officeNetwork;
  const calendar = view === "calendar";
  const pending = data.attendance.filter((row) => row.verification_status === "Pending");

  const filters = useFilters(data.attendance, {
    search: (row) => `${row.full_name} ${row.intern_code || ""}`,
    selects: [
      { key: "status", label: "All statuses", get: (row) => row.status, options: ["Present", "Late", "Half Day", "Absent"] },
      { key: "mode", label: "All modes", get: (row) => row.work_mode, options: ["Office", "Remote", "Hybrid"] },
      { key: "verification", label: "Any verification", get: (row) => row.verification_status, options: ["Pending", "Approved", "Rejected"] },
    ],
    date: (row) => row.attendance_date,
  });

  const setNetwork = () => run(() => adminApi.setOfficeNetwork(), "Office network set.", "Unable to set office network.");

  async function clearNetwork() {
    const ok = await confirm({
      title: "Remove the office network?",
      body: "Interns will be able to mark attendance from any network.",
      confirmLabel: "Remove network",
      danger: true,
    });
    if (ok) run(() => adminApi.unsetOfficeNetwork(), "Office network removed.", "Unable to unset office network.");
  }

  const verify = (row, status) =>
    run(() => adminApi.verifyAttendance(row.id, status), `Attendance ${status.toLowerCase()}.`, "Unable to update verification.");

  const columns = [
    { key: "date", header: "Date", className: "is-nowrap", render: (row) => dateOnly(row.attendance_date) },
    { key: "name", header: "Intern", render: (row) => <Cell title={row.full_name} sub={row.intern_code} /> },
    { key: "check_in", header: "In", className: "is-nowrap" },
    { key: "check_out", header: "Out", className: "is-nowrap" },
    { key: "work_mode", header: "Mode", className: "is-muted" },
    { key: "status", header: "Status", render: (row) => <StatusPill status={row.status} /> },
    { key: "late_reason", header: "Late reason", className: "is-muted is-wide" },
    {
      key: "verification",
      header: "Verification",
      render: (row) =>
        row.verification_status === "Pending" ? (
          <div className="dm-row">
            <Button size="sm" disabled={saving} onClick={() => verify(row, "Approved")}>Approve</Button>
            <Button size="sm" variant="danger-soft" disabled={saving} onClick={() => verify(row, "Rejected")}>Reject</Button>
          </div>
        ) : row.verification_status ? (
          <StatusPill status={row.verification_status} />
        ) : (
          "—"
        ),
    },
  ];

  const byDay = Object.groupBy(data.attendance, (row) => dateOnly(row.attendance_date));
  const holidays = Object.fromEntries(data.holidays.map((row) => [dateOnly(row.holiday_date), row.name]));

  function dayInfo(date) {
    const rows = byDay[date] || [];
    const marks = STATUSES.map((status) => [status, rows.filter((row) => row.status === status).length]).filter(([, n]) => n);
    return {
      holiday: Boolean(holidays[date]),
      label: [holidays[date], ...marks.map(([status, n]) => `${n} ${status.toLowerCase()}`)].filter(Boolean).join(", "),
      content: marks.length > 0 && (
        <span className="dm-daymarks" aria-hidden="true">{marks.map(([status, n]) => <span key={status} className={`is-${toneOf(status)}`}>{n}</span>)}</span>
      ),
    };
  }

  return (
    <>
      <PageHeader
        title="Attendance"
        description="Pick a day to see who was in."
        loading={firstLoad}
        figures={[{ label: "Present today", value: data.stats.presentToday || 0 }, { label: "Absent today", value: data.stats.absentToday || 0 }, { label: "To verify", value: pending.length }]}
        actions={<Button variant="primary" icon={Plus} onClick={() => setMarking(true)}>Mark attendance</Button>}
      />
      {pending.length > 0 && (
        <Card title="Late check-ins to verify" flush>
          <div className="dm-approvals">
            {pending.map((row) => (
              <div key={row.id} className="dm-approval">
                <Cell title={row.full_name} sub={`${formatDate(row.attendance_date)}, ${row.check_in || "—"}`} />
                <p>{row.late_reason || "No reason given"}</p>
                <div className="dm-row">
                  <Button size="sm" disabled={saving} onClick={() => verify(row, "Approved")}>Approve</Button>
                  <Button size="sm" variant="danger-soft" disabled={saving} onClick={() => verify(row, "Rejected")}>Reject</Button>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}
      {calendar ? (
        <div className="dm-toolbar"><ViewSwitch views={["calendar", "table"]} value={view} onChange={setView} /></div>
      ) : (
        <FilterBar {...filters.bar} placeholder="Search intern"><ViewSwitch views={["calendar", "table"]} value={view} onChange={setView} /></FilterBar>
      )}
      {calendar && !error ? (
        <SplitView inspector={openDay && <DayInspector date={openDay} holiday={holidays[openDay]} rows={byDay[openDay] || []} onClose={() => setOpenDay(null)} />}>
          <MonthCalendar month={month} onMonth={setMonth} day={dayInfo} selected={openDay} onSelect={setOpenDay}>
            <div className="dm-legend">
              {STATUSES.map((status) => <span key={status}><i className={`is-dot is-${toneOf(status)}`} />{status}</span>)}
              <span><i className="is-holiday" />Holiday</span>
            </div>
          </MonthCalendar>
        </SplitView>
      ) : (
        <Card flush>
          <DataTable columns={columns} rows={filters.rows} pageKey={filters.key} loading={loading} error={error} onRetry={reload} empty={filters.active ? { title: "Nothing matches", body: "Try another search or filter." } : { title: "No attendance records yet" }} />
        </Card>
      )}
      <Card
        title="Office network"
        description="Interns can only mark attendance from this network. Connect to the office Wi-Fi before setting it."
        actions={
          <>
            {network.office_ip && <Button size="sm" variant="danger-soft" disabled={saving} onClick={clearNetwork}>Remove</Button>}
            <Button size="sm" icon={Wifi} disabled={saving} onClick={setNetwork}>Use my current network</Button>
          </>
        }
      >
        {!loading && !error && (
          <Cell
            title={network.office_ip || "Not set. Attendance is allowed from any network."}
            sub={network.set_by && `Set by ${network.set_by} on ${dateOnly(network.set_at)}`}
          />
        )}
      </Card>
      {marking && <AttendanceForm interns={data.interns} saving={saving} run={run} onClose={() => setMarking(false)} />}
    </>
  );
}

function DayInspector({ date, holiday, rows, onClose }) {
  return (
    <Inspector title={formatDate(date)} description={holiday || `${rows.length} marked`} onClose={onClose}>
      {!rows.length && <EmptyState title="Nobody marked">{holiday ? "This day is a company holiday." : "No attendance was recorded for this day."}</EmptyState>}
      <ul className="dm-list is-flat">
        {rows.map((row) => (
          <li key={row.id}>
            <Cell title={row.full_name} sub={[`${row.check_in || "—"} to ${row.check_out || "—"}`, row.work_mode, row.late_reason].filter(Boolean).join(" · ")} />
            <StatusPill status={row.status} />
          </li>
        ))}
      </ul>
    </Inspector>
  );
}

function AttendanceForm({ interns, saving, run, onClose }) {
  const [form, setForm] = useState({
    intern_id: "", attendance_date: today(), check_in: "10:00", check_out: "", work_mode: "Office", status: "Present", remarks: "",
  });
  const bind = (key) => ({ value: form[key], onChange: (value) => setForm((prev) => ({ ...prev, [key]: value })) });

  async function handleSubmit(event) {
    event.preventDefault();
    if (await run(() => adminApi.saveInternAttendance(form), "Attendance saved.", "Unable to save attendance.")) onClose();
  }

  return (
    <Modal
      title="Mark attendance"
      onClose={onClose}
      onSubmit={handleSubmit}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <SubmitButton saving={saving} label="Save attendance" />
        </>
      }
    >
      <FormGrid>
        <SelectField label="Intern" required placeholder="Choose an intern" options={interns.map((i) => [i.id, i.full_name])} {...bind("intern_id")} />
        <TextField label="Date" type="date" required {...bind("attendance_date")} />
        <TextField label="Check in" type="time" {...bind("check_in")} />
        <TextField label="Check out" type="time" {...bind("check_out")} />
        <SelectField label="Work mode" options={["Office", "Remote", "Hybrid"]} {...bind("work_mode")} />
        <SelectField label="Status" options={["Present", "Absent", "Late", "Half Day"]} {...bind("status")} />
        <TextField full label="Remarks" {...bind("remarks")} />
      </FormGrid>
    </Modal>
  );
}
