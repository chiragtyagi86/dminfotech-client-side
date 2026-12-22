import { useState } from "react";
import { Plus } from "lucide-react";
import { adminApi } from "../../lib/api";
import { useFeedback } from "../../panel/context";
import { dateOnly, formatDate, monthStart } from "../../panel/format";
import { useFilters, useOpenItem, useView } from "../../panel/hooks";
import {
  Button, Card, Cell, DataTable, EmptyState, FilterBar, Inspector, Modal, MonthCalendar, PageHeader, SplitView,
  StatusPill, SubmitButton, TextField, ViewSwitch,
} from "../../panel/ui";

export default function LeavesTab({ data, loading, firstLoad, error, reload, saving, run }) {
  const { confirm } = useFeedback();
  const [holiday, setHoliday] = useState(null);
  const [view, setView] = useView("leave", ["calendar", "table"]);
  const [month, setMonth] = useState(monthStart);
  const [openDay, setOpenDay] = useOpenItem();
  const calendar = view === "calendar";
  const pending = data.leaves.filter((row) => row.status === "Pending");

  const filters = useFilters(data.leaves, {
    search: (row) => `${row.full_name} ${row.intern_code || ""} ${row.reason || ""}`,
    selects: [
      { key: "status", label: "All statuses", get: (row) => row.status, options: ["Pending", "Approved", "Rejected"] },
    ],
    date: (row) => row.start_date,
  });

  const holidayFilters = useFilters(data.holidays, {
    search: (row) => row.name,
    date: (row) => row.holiday_date,
  });

  const review = (row, status) =>
    run(() => adminApi.reviewLeave(row.id, status), `Leave ${status.toLowerCase()}.`, "Unable to update leave request.");

  async function removeHoliday(row) {
    const ok = await confirm({
      title: "Remove this holiday?",
      body: `${row.name} (${dateOnly(row.holiday_date)}) will count as a working day.`,
      confirmLabel: "Remove holiday",
      danger: true,
    });
    if (ok) run(() => adminApi.deleteHoliday(row.id), "Holiday removed.", "Unable to delete holiday.");
  }

  async function saveHoliday(event) {
    event.preventDefault();
    if (await run(() => adminApi.addHoliday(holiday), "Holiday added.", "Unable to save holiday.")) setHoliday(null);
  }

  const leaveColumns = [
    { key: "name", header: "Intern", render: (row) => <Cell title={row.full_name} sub={row.intern_code} /> },
    { key: "from", header: "From", className: "is-nowrap", render: (row) => dateOnly(row.start_date) },
    { key: "to", header: "To", className: "is-nowrap", render: (row) => dateOnly(row.end_date) },
    { key: "reason", header: "Reason", className: "is-muted is-wide" },
    { key: "status", header: "Status", render: (row) => <StatusPill status={row.status} /> },
    {
      key: "review",
      header: "Review",
      render: (row) =>
        row.status === "Pending" ? (
          <div className="dm-row">
            <Button size="sm" disabled={saving} onClick={() => review(row, "Approved")}>Approve</Button>
            <Button size="sm" variant="danger-soft" disabled={saving} onClick={() => review(row, "Rejected")}>Reject</Button>
          </div>
        ) : (
          <span className="dm-muted">{row.reviewed_by ? `By ${row.reviewed_by}` : "—"}</span>
        ),
    },
  ];

  const holidayColumns = [
    { key: "date", header: "Date", className: "is-nowrap", render: (row) => dateOnly(row.holiday_date) },
    { key: "name", header: "Holiday" },
    { key: "actions", header: <span className="dm-sr">Actions</span>, className: "is-actions", render: (row) => <Button size="sm" variant="danger-soft" disabled={saving} onClick={() => removeHoliday(row)}>Remove</Button> },
  ];

  const holidayNames = Object.fromEntries(data.holidays.map((row) => [dateOnly(row.holiday_date), row.name]));
  const awayOn = (date) => data.leaves.filter((row) => row.status !== "Rejected" && dateOnly(row.start_date) <= date && dateOnly(row.end_date) >= date);

  function dayInfo(date) {
    const rows = awayOn(date);
    const approved = rows.filter((row) => row.status === "Approved").length;
    const waiting = rows.length - approved;
    return {
      holiday: Boolean(holidayNames[date]),
      label: [holidayNames[date], approved && `${approved} on leave`, waiting && `${waiting} waiting`].filter(Boolean).join(", "),
      content: rows.length > 0 && (
        <span className="dm-daymarks" aria-hidden="true">
          {approved > 0 && <span className="is-green">{approved}</span>}
          {waiting > 0 && <span className="is-amber">{waiting}</span>}
        </span>
      ),
    };
  }

  return (
    <>
      <PageHeader
        title="Leave"
        description="Requests, who is away, and company holidays."
        loading={firstLoad}
        figures={[{ label: "Waiting for you", value: pending.length }, { label: "All requests", value: data.leaves.length }, { label: "Holidays", value: data.holidays.length }]}
        actions={<Button variant="primary" icon={Plus} onClick={() => setHoliday({ holiday_date: "", name: "" })}>Add holiday</Button>}
      />
      {pending.length > 0 && (
        <Card title="Waiting for a decision" flush>
          <div className="dm-approvals">
            {pending.map((row) => (
              <div key={row.id} className="dm-approval">
                <Cell title={row.full_name} sub={`${formatDate(row.start_date)} to ${formatDate(row.end_date)}`} />
                <p>{row.reason || "No reason given"}</p>
                <div className="dm-row">
                  <Button size="sm" disabled={saving} onClick={() => review(row, "Approved")}>Approve</Button>
                  <Button size="sm" variant="danger-soft" disabled={saving} onClick={() => review(row, "Rejected")}>Reject</Button>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}
      {calendar ? (
        <div className="dm-toolbar"><ViewSwitch views={["calendar", "table"]} value={view} onChange={setView} /></div>
      ) : (
        <FilterBar {...filters.bar} placeholder="Search intern or reason"><ViewSwitch views={["calendar", "table"]} value={view} onChange={setView} /></FilterBar>
      )}
      {calendar && !error ? (
        <SplitView inspector={openDay && <DayInspector date={openDay} holiday={holidayNames[openDay]} rows={awayOn(openDay)} onClose={() => setOpenDay(null)} />}>
          <MonthCalendar month={month} onMonth={setMonth} day={dayInfo} selected={openDay} onSelect={setOpenDay}>
            <div className="dm-legend">
              <span><i className="is-dot is-green" />On leave</span>
              <span><i className="is-dot is-amber" />Waiting</span>
              <span><i className="is-holiday" />Holiday</span>
            </div>
          </MonthCalendar>
        </SplitView>
      ) : (
        <Card flush>
          <DataTable columns={leaveColumns} rows={filters.rows} pageKey={filters.key} loading={loading} error={error} onRetry={reload} empty={filters.active ? { title: "Nothing matches", body: "Try another search or filter." } : { title: "No leave requests yet" }} />
        </Card>
      )}
      <Card title="Company holidays" flush>
        <FilterBar inset {...holidayFilters.bar} placeholder="Search holidays" />
        <DataTable columns={holidayColumns} rows={holidayFilters.rows} pageKey={holidayFilters.key} loading={loading} error={error} onRetry={reload} empty={holidayFilters.active ? { title: "Nothing matches", body: "Try another search or filter." } : { title: "No holidays added yet" }} />
      </Card>
      {holiday && (
        <Modal
          title="Add holiday"
          size="sm"
          onClose={() => setHoliday(null)}
          onSubmit={saveHoliday}
          footer={
            <>
              <Button onClick={() => setHoliday(null)}>Cancel</Button>
              <SubmitButton saving={saving} label="Add holiday" />
            </>
          }
        >
          <TextField label="Name" data-autofocus required value={holiday.name} onChange={(name) => setHoliday((prev) => ({ ...prev, name }))} />
          <TextField label="Date" type="date" required value={holiday.holiday_date} onChange={(holiday_date) => setHoliday((prev) => ({ ...prev, holiday_date }))} />
        </Modal>
      )}
    </>
  );
}

function DayInspector({ date, holiday, rows, onClose }) {
  return (
    <Inspector title={formatDate(date)} description={holiday || `${rows.length} away`} onClose={onClose}>
      {!rows.length && <EmptyState title={holiday ? "Company holiday" : "Nobody is away"} />}
      <ul className="dm-list is-flat">
        {rows.map((row) => (
          <li key={row.id}>
            <Cell title={row.full_name} sub={[`${formatDate(row.start_date)} to ${formatDate(row.end_date)}`, row.reason].filter(Boolean).join(" · ")} />
            <StatusPill status={row.status} />
          </li>
        ))}
      </ul>
    </Inspector>
  );
}
