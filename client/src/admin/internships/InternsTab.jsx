import { useState } from "react";
import { FileText, Pencil, Plus, Trash2 } from "lucide-react";
import { adminApi } from "../../lib/api";
import { useFeedback } from "../../panel/context";
import { API_BASE, dateOnly, formatDate, mediaUrl } from "../../panel/format";
import { paginate, useFilters, useOpenItem, usePager, useView } from "../../panel/hooks";
import {
  Button, ButtonLink, Card, Cell, DataTable, EmptyState, FilterBar, FormGrid, Inspector, Modal, PageHeader, Pagination,
  PanelLoading, Progress, SelectField, SplitView, StatusPill, SubmitButton, Switch, TextField, ViewSwitch,
} from "../../panel/ui";

const STATUSES = ["Applied", "Selected", "Active", "On Hold", "Completed", "Terminated"];

const EMPTY_INTERN = {
  intern_id: "", full_name: "", email: "", mobile: "", college: "", course: "", specialization: "", role: "",
  mentor_id: "", batch_id: "", start_date: "", end_date: "", status: "Applied", resume: "", password: "", login_enabled: true,
};

function toForm(intern) {
  const form = Object.fromEntries(Object.keys(EMPTY_INTERN).map((key) => [key, intern[key] || EMPTY_INTERN[key]]));
  return {
    ...form,
    start_date: dateOnly(intern.start_date, ""),
    end_date: dateOnly(intern.end_date, ""),
    password: "",
    login_enabled: Boolean(intern.login_enabled ?? true),
  };
}

const documentUrl = (internId, type) => `${API_BASE}/api/admin/internships/interns/${internId}/documents/${type}`;

/** Share of the internship period that has passed, or null without dates. */
function timeDone(intern) {
  const start = Date.parse(dateOnly(intern.start_date, ""));
  const end = Date.parse(dateOnly(intern.end_date, ""));
  if (!start || !end || end <= start) return null;
  return Math.round(Math.min(1, Math.max(0, (Date.now() - start) / (end - start))) * 100);
}

export default function InternsTab({ data, loading, firstLoad, error, reload, saving, run }) {
  const { confirm } = useFeedback();
  const [view, setView] = useView("interns", ["cards", "table"]);
  const [openId, setOpen] = useOpenItem();
  const [editing, setEditing] = useState(null); // { id, form }
  const open = data.interns.find((intern) => String(intern.id) === openId);

  const filters = useFilters(data.interns, {
    search: (intern) => `${intern.full_name} ${intern.email} ${intern.intern_id}`,
    selects: [
      { key: "batch", label: "All batches", get: (intern) => intern.batch_id, options: data.batches.map((b) => [b.id, b.batch_name]) },
      { key: "college", label: "All colleges", get: (intern) => intern.college },
      { key: "role", label: "All roles", get: (intern) => intern.role },
      { key: "status", label: "All statuses", get: (intern) => intern.status, options: STATUSES },
    ],
  });

  const pager = usePager(filters.key, 12);
  const { rows, pagination } = paginate(filters.rows, pager);
  const edit = (intern) => setEditing({ id: intern.id, form: toForm(intern) });

  async function handleDelete(intern) {
    const ok = await confirm({
      title: "Delete this intern?",
      body: `${intern.full_name} and their attendance, reports and other related records will be deleted for good.`,
      confirmLabel: "Delete intern",
      danger: true,
    });
    if (ok && (await run(() => adminApi.deleteIntern(intern.id), "Intern deleted.", "Unable to delete intern."))) setOpen(null);
  }

  const columns = [
    { key: "name", header: "Intern", render: (intern) => <Cell title={intern.full_name} sub={`${intern.intern_id} · ${intern.email}`} /> },
    { key: "status", header: "Status", render: (intern) => <StatusPill status={intern.status} /> },
    { key: "role", header: "Role", render: (intern) => <Cell title={intern.role} sub={intern.batch_name} /> },
    { key: "mentor_name", header: "Mentor", className: "is-muted" },
    { key: "college", header: "College", className: "is-muted" },
    { key: "duration", header: "Duration", className: "is-muted is-nowrap", render: (intern) => `${dateOnly(intern.start_date)} to ${dateOnly(intern.end_date)}` },
    { key: "actions", header: <span className="dm-sr">Actions</span>, className: "is-actions", render: (intern) => <Button size="sm" onClick={() => setOpen(intern.id)}>Open</Button> },
  ];
  const { stats } = data;

  return (
    <>
      <PageHeader
        title="Interns"
        description="Everyone in the internship programme."
        loading={firstLoad}
        figures={[{ label: "All interns", value: stats.totalInterns || 0 }, { label: "Active", value: stats.activeInterns || 0 }, { label: "Present today", value: stats.presentToday || 0 }, { label: "Absent today", value: stats.absentToday || 0 }]}
        actions={<Button variant="primary" icon={Plus} onClick={() => setEditing({ id: null, form: EMPTY_INTERN })}>Add intern</Button>}
      />
      <FilterBar {...filters.bar} placeholder="Search interns"><ViewSwitch views={["cards", "table"]} value={view} onChange={setView} /></FilterBar>
      <SplitView inspector={open && <InternInspector key={open.id} intern={open} data={data} saving={saving} onEdit={edit} onDelete={handleDelete} onClose={() => setOpen(null)} />}>
        {view === "table" || error ? (
          <Card flush>
            <DataTable
              columns={columns}
              rows={filters.rows}
              pageKey={filters.key}
              loading={loading}
              error={error}
              onRetry={reload}
              onRowClick={(intern) => setOpen(intern.id)}
              empty={filters.active ? { title: "No interns match", body: "Try another search or filter." } : { title: "No interns yet", body: "Add the first intern to get started." }}
            />
          </Card>
        ) : firstLoad ? (
          <PanelLoading />
        ) : !rows.length ? (
          <Card><EmptyState title={filters.active ? "No interns match" : "No interns yet"}>{filters.active ? "Try another search or filter." : "Add the first intern to get started."}</EmptyState></Card>
        ) : (
          <>
            <div className="dm-people">
              {rows.map((intern) => <InternCard key={intern.id} intern={intern} current={intern === open} onOpen={setOpen} />)}
            </div>
            <Pagination {...pagination} sizes={[12, 24, 48]} />
          </>
        )}
      </SplitView>
      {editing && <InternForm {...editing} data={data} saving={saving} run={run} onClose={() => setEditing(null)} />}
    </>
  );
}

function InternCard({ intern, current, onOpen }) {
  const done = timeDone(intern);
  return (
    <article className={`dm-pcard ${current ? "is-current" : ""}`}>
      <div className="dm-person">
        <span className="dm-face" aria-hidden="true">{intern.full_name?.charAt(0)}</span>
        <div className="dm-cell">
          <button type="button" className="dm-ticket-title" onClick={() => onOpen(intern.id)}>{intern.full_name}</button>
          <span>{intern.role || "No role set"}</span>
        </div>
        <StatusPill status={intern.status} />
      </div>
      <div className="dm-meta">
        <span>{intern.intern_id}</span>
        {intern.batch_name && <span>{intern.batch_name}</span>}
        {intern.mentor_name && <span>Mentor: {intern.mentor_name}</span>}
      </div>
      <div className="is-end">
        <small className="dm-muted">{done === null ? "No dates set" : `Ends ${formatDate(intern.end_date)}`}</small>
        {done !== null && <Progress value={done} />}
      </div>
    </article>
  );
}

function InternInspector({ intern, data, saving, onEdit, onDelete, onClose }) {
  const attendance = data.attendance.filter((row) => row.intern_id === intern.id);
  const tasks = data.tasks.filter((task) => task.assigned_to === intern.id);
  const reports = data.reports.filter((row) => row.intern_id === intern.id);
  const documents = [
    intern.resume && ["Resume", mediaUrl(intern.resume)],
    intern.aadhaar_card_document && ["Aadhaar", documentUrl(intern.id, "aadhaar")],
    intern.cancelled_cheque_document && ["Cheque", documentUrl(intern.id, "cancelled_cheque")],
  ].filter(Boolean);
  const years = (intern.college_start_year || intern.college_passing_year) && `${intern.college_start_year || "—"} to ${intern.college_passing_year || "—"}`;
  const details = [
    ["Intern ID", intern.intern_id],
    ["Mobile", intern.mobile],
    ["Role", intern.role],
    ["Batch", intern.batch_name],
    ["Mentor", intern.mentor_name],
    ["Duration", `${formatDate(intern.start_date)} to ${formatDate(intern.end_date)}`],
    ["College", [intern.college, intern.college_university, years, intern.college_percentage && `${intern.college_percentage}%`].filter(Boolean).join("\n")],
    ["Course", [intern.course, intern.specialization].filter(Boolean).join(", ")],
    ["School", (intern.tenth_passing_year || intern.twelfth_passing_year) && `10th: ${intern.tenth_passing_year || "—"} · 12th: ${intern.twelfth_passing_year || "—"}`],
    ["Bank", intern.bank_account_last4 && `${intern.bank_name || "Bank"} · XXXX${intern.bank_account_last4}`],
  ].filter(([, value]) => value);

  return (
    <Inspector
      title={intern.full_name}
      description={intern.email}
      onClose={onClose}
      footer={
        <>
          <Button variant="danger-soft" icon={Trash2} disabled={saving} onClick={() => onDelete(intern)}>Delete</Button>
          <Button variant="primary" icon={Pencil} onClick={() => onEdit(intern)}>Edit</Button>
        </>
      }
    >
      <StatusPill status={intern.status} />
      <dl className="dm-details">
        {details.map(([label, value]) => [<dt key={label}>{label}</dt>, <dd key={`${label}-value`}>{value}</dd>])}
      </dl>
      {documents.length > 0 && (
        <div className="dm-row">
          {documents.map(([label, href]) => <ButtonLink key={label} size="sm" icon={FileText} href={href} target="_blank" rel="noreferrer">{label}</ButtonLink>)}
        </div>
      )}
      <Recent title="Tasks" rows={tasks} render={(task) => [task.title, `${task.progress || 0}%`, task.status]} />
      <Recent title="Attendance" rows={attendance} render={(row) => [formatDate(row.attendance_date), `${row.check_in || "—"} to ${row.check_out || "—"}`, row.status]} />
      <Recent title="Reports" rows={reports} render={(row) => [formatDate(row.report_date), `${row.hours_worked || 0} hours`, row.mentor_status]} />
    </Inspector>
  );
}

function Recent({ title, rows, render }) {
  return (
    <div>
      <h3 className="dm-section-title">{title}</h3>
      {!rows.length && <p className="dm-muted">Nothing yet</p>}
      <ul className="dm-list is-flat">
        {rows.slice(0, 4).map((row) => {
          const [main, sub, status] = render(row);
          return <li key={row.id}><Cell title={main} sub={sub} /><StatusPill status={status} /></li>;
        })}
      </ul>
    </div>
  );
}

function InternForm({ id, form: initial, data, saving, run, onClose }) {
  const [form, setForm] = useState(initial);
  const set = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));
  const bind = (key) => ({ value: form[key], onChange: (value) => set(key, value) });

  async function handleSubmit(event) {
    event.preventDefault();
    const ok = await run(
      () => (id ? adminApi.updateIntern(id, form) : adminApi.createIntern(form)),
      id ? "Intern updated." : "Intern added.",
      "Unable to save intern."
    );
    if (ok) onClose();
  }

  return (
    <Modal
      size="lg"
      title={id ? "Edit intern" : "Add intern"}
      onClose={onClose}
      onSubmit={handleSubmit}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <SubmitButton saving={saving} label={id ? "Update intern" : "Add intern"} />
        </>
      }
    >
      <FormGrid>
        <TextField label="Full name" data-autofocus required {...bind("full_name")} />
        <TextField label="Intern ID" hint="Created for you if blank" {...bind("intern_id")} />
        <TextField label="Email" type="email" required {...bind("email")} />
        <TextField label="Mobile" type="tel" {...bind("mobile")} />
      </FormGrid>
      <h3 className="dm-section-title">Education</h3>
      <FormGrid>
        <TextField full label="College" {...bind("college")} />
        <TextField label="Course" {...bind("course")} />
        <TextField label="Specialization" {...bind("specialization")} />
      </FormGrid>
      <h3 className="dm-section-title">Internship</h3>
      <FormGrid>
        <TextField label="Role" {...bind("role")} placeholder="Web Development" />
        <SelectField label="Status" options={STATUSES} {...bind("status")} />
        <SelectField label="Mentor" placeholder="No mentor" options={data.mentors.map((m) => [m.id, m.name])} {...bind("mentor_id")} />
        <SelectField label="Batch" placeholder="No batch" options={data.batches.map((b) => [b.id, b.batch_name])} {...bind("batch_id")} />
        <TextField label="Start date" type="date" {...bind("start_date")} />
        <TextField label="End date" type="date" {...bind("end_date")} />
        <TextField full label="Resume URL" {...bind("resume")} placeholder="/uploads/resumes/file.pdf" />
      </FormGrid>
      <h3 className="dm-section-title">Portal login</h3>
      <FormGrid>
        <TextField label={id ? "New password" : "Temporary password"} hint={id ? "Blank keeps the current one" : ""} type="password" autoComplete="new-password" {...bind("password")} />
      </FormGrid>
      <Switch label="Allow this intern to log in" checked={form.login_enabled} onChange={(v) => set("login_enabled", v)} />
    </Modal>
  );
}
