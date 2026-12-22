import { useState } from "react";
import { useOutletContext, useSearchParams } from "react-router-dom";
import { Download, Plus } from "lucide-react";
import { internApi } from "../../lib/api";
import { useFeedback } from "../../panel/context";
import { API_BASE, formatDate } from "../../panel/format";
import { paginate, useAsync, useFilters, useInboxItem, useOpenItem, usePager } from "../../panel/hooks";
import {
  Button, ButtonLink, Card, EmptyState, Field, FileInput, FilterBar, FormGrid, InboxList, Inspector, Modal, PageHeader,
  Pagination, PanelLoading, SplitView, StatusPill, SubmitButton, TextField,
} from "../../panel/ui";

const EMPTY_REPORT = { tasks_assigned: "", tasks_completed: "", hours_worked: 8, challenges: "", tomorrow_plan: "", attachment: "" };

export default function InternReportsPage() {
  const { refresh } = useOutletContext();
  const { toast } = useFeedback();
  const { data: rows = [], loading, error, reload } = useAsync(() => internApi.getHistory("reports").then((r) => r.rows || []));
  const [form, setForm] = useState(EMPTY_REPORT);
  const [params] = useSearchParams();
  const [open, setOpen] = useState(params.has("new")); // closing keeps the draft
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const set = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));
  const bind = (key) => ({ value: form[key], onChange: (value) => set(key, value) });

  const filters = useFilters(rows, {
    search: (row) => `${row.tasks_completed || ""} ${row.mentor_feedback || ""}`,
    selects: [
      { key: "status", label: "All statuses", get: (row) => row.mentor_status, options: ["Pending", "Approved", "Needs Revision", "Rejected"] },
    ],
    date: (row) => row.report_date,
  });

  const [openId, setOpenId] = useOpenItem();
  const { rows: shown, pagination } = paginate(filters.rows, usePager(filters.key));
  const inList = useInboxItem(shown, openId);
  const current = inList || rows.find((row) => String(row.id) === openId);

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    try {
      await internApi.submitReport(form);
      toast.success("Daily report submitted.");
      setForm(EMPTY_REPORT);
      setOpen(false);
      reload();
      refresh();
    } catch (err) {
      toast.error(err?.message || "Unable to submit report.");
    } finally {
      setSaving(false);
    }
  }

  async function upload(file) {
    const fd = new FormData();
    fd.append("file", file);
    setUploading(true);
    try {
      const result = await internApi.uploadFile(fd);
      set("attachment", result.url);
    } catch (err) {
      toast.error(err?.message || "Upload failed.");
    } finally {
      setUploading(false);
    }
  }

  return (
    <>
      <PageHeader
        title="Daily reports"
        description="Log what you worked on each day."
        loading={loading && !rows.length}
        figures={[{ label: "Sent", value: rows.length }, { label: "Needs revision", value: rows.filter((row) => row.mentor_status === "Needs Revision").length }]}
        actions={<Button variant="primary" icon={Plus} onClick={() => setOpen(true)}>New report</Button>}
      />
      <FilterBar {...filters.bar} placeholder="Search reports" />
      {error ? (
        <Card><EmptyState title="Could not load reports" action={<Button size="sm" onClick={reload}>Try again</Button>}>{error}</EmptyState></Card>
      ) : loading && !rows.length ? (
        <PanelLoading />
      ) : (
        <SplitView inbox inspector={current && <ReportInspector key={current.id} report={current} onClose={openId ? () => setOpenId(null) : undefined} />}>
          <InboxList
            rows={shown}
            current={current}
            onOpen={setOpenId}
            empty={filters.active ? "Nothing matches" : "No reports yet"}
            render={(row) => (
              <>
                <span className="is-line"><strong>{formatDate(row.report_date)}</strong><StatusPill status={row.mentor_status} /></span>
                <p>{row.tasks_completed}</p>
              </>
            )}
          />
          <Pagination {...pagination} />
        </SplitView>
      )}
      {open && (
        <Modal
          size="lg"
          title="Today's report"
          onClose={() => setOpen(false)}
          onSubmit={handleSubmit}
          footer={
            <>
              <Button onClick={() => setOpen(false)}>Cancel</Button>
              <SubmitButton saving={saving} disabled={uploading} label="Submit report" />
            </>
          }
        >
          <FormGrid>
            <TextField multiline label="Tasks completed" data-autofocus required {...bind("tasks_completed")} />
            <TextField multiline label="Tasks assigned" {...bind("tasks_assigned")} />
            <TextField multiline label="Challenges" {...bind("challenges")} />
            <TextField multiline label="Plan for tomorrow" {...bind("tomorrow_plan")} />
            <TextField label="Hours worked" type="number" min="0" max="24" step="0.5" {...bind("hours_worked")} />
            <Field group label="Attachment">
              <FileInput busy={uploading} fileName={form.attachment && "Attached"} label={form.attachment ? "Replace file" : "Choose file"} onFile={upload} onClear={form.attachment ? () => set("attachment", "") : undefined} />
            </Field>
          </FormGrid>
        </Modal>
      )}
    </>
  );
}

function ReportInspector({ report, onClose }) {
  const parts = [
    ["Mentor feedback", report.mentor_feedback],
    ["Completed", report.tasks_completed],
    ["Assigned", report.tasks_assigned],
    ["Challenges", report.challenges],
    ["Plan for tomorrow", report.tomorrow_plan],
  ].filter(([, text]) => text);
  return (
    <Inspector
      title={formatDate(report.report_date)}
      description={`${report.hours_worked || 0} hours`}
      onClose={onClose}
      footer={<ButtonLink icon={Download} href={`${API_BASE}/api/intern/reports/${report.id}/download`}>Download PDF</ButtonLink>}
    >
      <StatusPill status={report.mentor_status} />
      {parts.map(([title, text]) => <div key={title} className="dm-prose"><h3>{title}</h3><p>{text}</p></div>)}
    </Inspector>
  );
}
