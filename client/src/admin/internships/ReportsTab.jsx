import { useState } from "react";
import { Paperclip, Plus } from "lucide-react";
import { adminApi } from "../../lib/api";
import { useFeedback } from "../../panel/context";
import { formatDate, mediaUrl, today } from "../../panel/format";
import { paginate, useFilters, useInboxItem, useOpenItem, usePager } from "../../panel/hooks";
import {
  Button, ButtonLink, Card, EmptyState, FilterBar, FormGrid, InboxList, Inspector, Modal, PageHeader, Pagination,
  PanelLoading, SelectField, SplitView, StatusPill, SubmitButton, TextField,
} from "../../panel/ui";

const REVIEWS = {
  Approved: { title: "Approve this report?", confirmLabel: "Approve", success: "Report approved." },
  "Needs Revision": { title: "Ask for a revision?", confirmLabel: "Request revision", success: "Revision requested." },
  Rejected: { title: "Reject this report?", confirmLabel: "Reject", success: "Report rejected.", danger: true },
};

export default function ReportsTab({ data, firstLoad, error, reload, saving, run }) {
  const { prompt } = useFeedback();
  const [adding, setAdding] = useState(false);
  const [openId, setOpen] = useOpenItem();

  const filters = useFilters(data.reports, {
    search: (row) => `${row.full_name} ${row.tasks_completed || ""}`,
    selects: [
      { key: "status", label: "All statuses", get: (row) => row.mentor_status, options: ["Pending", "Approved", "Needs Revision", "Rejected"] },
      { key: "mentor", label: "All mentors", get: (row) => row.mentor_name },
    ],
    date: (row) => row.report_date,
  });

  const pager = usePager(filters.key);
  const { rows, pagination } = paginate(filters.rows, pager);
  const inList = useInboxItem(rows, openId);
  // A linked report can sit on another page of the list.
  const current = inList || data.reports.find((row) => String(row.id) === openId);

  async function review(row, mentor_status) {
    const { success, ...dialog } = REVIEWS[mentor_status];
    const mentor_feedback = await prompt({ ...dialog, body: `${row.full_name}, ${formatDate(row.report_date)}`, label: "Mentor feedback" });
    if (mentor_feedback === null) return;
    run(() => adminApi.reviewInternReport(row.id, { mentor_status, mentor_feedback }), success, "Unable to review report.");
  }

  const count = (status) => data.reports.filter((row) => row.mentor_status === status).length;

  return (
    <>
      <PageHeader
        title="Daily reports"
        description="Read, give feedback, move on."
        loading={firstLoad}
        figures={[{ label: "To review", value: count("Pending") }, { label: "Needs revision", value: count("Needs Revision") }, { label: "Approved", value: count("Approved") }]}
        actions={<Button variant="primary" icon={Plus} onClick={() => setAdding(true)}>Add report</Button>}
      />
      <FilterBar {...filters.bar} placeholder="Search intern or work" />
      {error ? (
        <Card><EmptyState title="Could not load reports" action={<Button size="sm" onClick={reload}>Try again</Button>}>{error}</EmptyState></Card>
      ) : firstLoad ? (
        <PanelLoading />
      ) : (
        <SplitView inbox inspector={current && <ReportInspector key={current.id} report={current} saving={saving} onReview={review} onClose={openId ? () => setOpen(null) : undefined} />}>
          <InboxList
            rows={rows}
            current={current}
            onOpen={setOpen}
            empty={filters.active ? "Nothing matches" : "No daily reports yet"}
            render={(row) => (
              <>
                <span className="is-line"><strong>{row.full_name}</strong><StatusPill status={row.mentor_status} /></span>
                <span className="dm-muted">{formatDate(row.report_date)} · {row.hours_worked || 0} hours</span>
                <p>{row.tasks_completed}</p>
              </>
            )}
          />
          <Pagination {...pagination} />
        </SplitView>
      )}
      {adding && <ReportForm interns={data.interns} saving={saving} run={run} onClose={() => setAdding(false)} />}
    </>
  );
}

function ReportInspector({ report, saving, onReview, onClose }) {
  const parts = [
    ["Completed", report.tasks_completed],
    ["Assigned", report.tasks_assigned],
    ["Challenges", report.challenges],
    ["Plan for tomorrow", report.tomorrow_plan],
    ["Your feedback", report.mentor_feedback],
  ].filter(([, text]) => text);

  return (
    <Inspector
      title={report.full_name}
      description={`${formatDate(report.report_date)} · ${report.hours_worked || 0} hours · ${report.mentor_name || "No mentor"}`}
      onClose={onClose}
      footer={
        <>
          <Button variant="danger-soft" disabled={saving} onClick={() => onReview(report, "Rejected")}>Reject</Button>
          <Button disabled={saving} onClick={() => onReview(report, "Needs Revision")}>Ask for revision</Button>
          <Button variant="primary" disabled={saving} onClick={() => onReview(report, "Approved")}>Approve</Button>
        </>
      }
    >
      <StatusPill status={report.mentor_status} />
      {parts.map(([title, text]) => <div key={title} className="dm-prose"><h3>{title}</h3><p>{text}</p></div>)}
      {report.attachment && <ButtonLink size="sm" icon={Paperclip} href={mediaUrl(report.attachment)} target="_blank" rel="noreferrer">Open attachment</ButtonLink>}
    </Inspector>
  );
}

function ReportForm({ interns, saving, run, onClose }) {
  const [form, setForm] = useState({
    intern_id: "", report_date: today(), tasks_assigned: "", tasks_completed: "", hours_worked: 8, challenges: "", tomorrow_plan: "", attachment: "",
  });
  const bind = (key) => ({ value: form[key], onChange: (value) => setForm((prev) => ({ ...prev, [key]: value })) });

  async function handleSubmit(event) {
    event.preventDefault();
    if (await run(() => adminApi.saveInternReport(form), "Report saved.", "Unable to save report.")) onClose();
  }

  return (
    <Modal
      size="lg"
      title="Add report"
      onClose={onClose}
      onSubmit={handleSubmit}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <SubmitButton saving={saving} label="Save report" />
        </>
      }
    >
      <FormGrid>
        <SelectField label="Intern" required placeholder="Choose an intern" options={interns.map((i) => [i.id, i.full_name])} {...bind("intern_id")} />
        <TextField label="Date" type="date" required {...bind("report_date")} />
        <TextField label="Hours worked" type="number" min="0" max="24" step="0.5" {...bind("hours_worked")} />
        <TextField label="Attachment URL" {...bind("attachment")} />
        <TextField multiline label="Tasks assigned" {...bind("tasks_assigned")} />
        <TextField multiline label="Tasks completed" {...bind("tasks_completed")} />
        <TextField multiline label="Challenges" {...bind("challenges")} />
        <TextField multiline label="Plan for tomorrow" {...bind("tomorrow_plan")} />
      </FormGrid>
    </Modal>
  );
}
