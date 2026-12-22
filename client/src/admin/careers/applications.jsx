// src/admin/careers/applications.jsx
import { useState } from "react";
import { useParams } from "react-router-dom";
import { Download, Send } from "lucide-react";
import { adminApi } from "../../lib/api";
import { useFeedback } from "../../panel/context";
import { formatDate, mediaUrl } from "../../panel/format";
import { useAsync, useFilters, useOpenItem, useOptimistic, useView } from "../../panel/hooks";
import {
  Board, Button, ButtonLink, Card, Cell, DataTable, FilterBar, Inspector, PageHeader, SelectField, SplitView,
  StatusPill, TextField, ViewSwitch,
} from "../../panel/ui";
import { STATUS_OPTIONS, STATUS_TONES, toTitleStatus } from "./stages";

const STATUS_LABELS = {
  New: "Application Received",
  Reviewing: "Application Under Review",
  Shortlisted: "You Have Been Shortlisted",
  Rejected: "Application Update",
  Hired: "Congratulations from DM Infotech",
};
function defaultEmailMessage(status, jobTitle) {
  if (status === "Shortlisted") {
    return `Thank you for applying to DM Infotech. We are pleased to let you know that your profile has been shortlisted for ${jobTitle || "this role"}.\n\nOur team will contact you with the next steps shortly.`;
  }
  if (status === "Hired") {
    return `Congratulations. We are happy to inform you that you have been selected for ${jobTitle || "this role"} at DM Infotech.\n\nOur team will reach out with onboarding details.`;
  }
  if (status === "Rejected") {
    return `Thank you for your interest in ${jobTitle || "this role"} at DM Infotech.\n\nAfter careful review, we are unable to move forward with your application at this stage. We appreciate your time and wish you success in your career journey.`;
  }
  if (status === "Reviewing") {
    return `Thank you for applying to DM Infotech. Your application for ${jobTitle || "this role"} is currently under review.\n\nWe will update you once the next decision is available.`;
  }
  return `Thank you for applying to DM Infotech. We have received your application for ${jobTitle || "this role"} and our team will review it shortly.`;
}

const appliedOn = (item) => item.createdAt || item.created_at;

export default function ApplicationsPage() {
  const { id } = useParams();
  const { toast } = useFeedback();
  const [view, setView] = useView("applications", ["board", "table"]);
  const [openId, setOpen] = useOpenItem();
  const [updating, setUpdating] = useState(false);
  const board = view === "board";

  const { data, loading, error, reload } = useAsync(async () => {
    const [appsData, jobData] = await Promise.all([adminApi.getApplications(id), adminApi.getAdminJob(id)]);
    const payload = appsData?.data ?? appsData ?? {};
    const jobRoot = jobData?.data ?? jobData ?? null;
    return {
      apps: Array.isArray(payload) ? payload : payload.applications || payload.apps || [],
      job: jobRoot?.job ?? jobRoot,
    };
  }, id);

  const [apps, move] = useOptimistic(data?.apps || []);
  const job = data?.job;
  const app = apps.find((item) => String(item.id) === openId);

  const statusFilter = { key: "status", label: "All statuses", get: (item) => toTitleStatus(item.status), options: STATUS_OPTIONS };
  const filters = useFilters(apps, {
    search: (item) => `${item.name} ${item.email} ${item.phone}`,
    selects: board ? [] : [statusFilter],
    date: appliedOn,
  });

  // Moving a card or changing the status never emails the applicant.
  async function setStatus(item, status) {
    try {
      await move(item.id, { status: status.toLowerCase() }, async () => {
        await adminApi.updateApplication(item.id, { status });
        await reload();
      });
      toast.success(`Marked as ${status}. No email was sent.`);
    } catch (err) {
      console.error(err);
      toast.error(err?.message || "Failed to update status.");
    }
  }

  async function sendEmail(item, draft, withStatus) {
    if (!draft.message?.trim()) {
      toast.error("Write a message before sending.");
      return;
    }
    const status = toTitleStatus(item.status);
    try {
      setUpdating(true);
      await adminApi.updateApplication(item.id, {
        ...(withStatus && { status }),
        email: { send: true, subject: draft.subject, message: draft.message, statusLabel: draft.statusLabel || (withStatus ? STATUS_LABELS[status] : "Application Update") },
      });
      toast.success(withStatus ? "Status saved and email sent." : "Email sent.");
    } catch (err) {
      console.error(err);
      toast.error(err?.message || "Failed to send email.");
    } finally {
      setUpdating(false);
    }
  }

  const columns = [
    { key: "name", header: "Applicant", render: (item) => <Cell title={item.name} sub={item.email} /> },
    { key: "phone", header: "Phone", className: "is-muted is-nowrap" },
    { key: "applied", header: "Applied", className: "is-muted is-nowrap", render: (item) => formatDate(appliedOn(item)) },
    { key: "status", header: "Status", render: (item) => <StatusPill status={toTitleStatus(item.status)} /> },
    { key: "actions", header: <span className="dm-sr">Actions</span>, className: "is-actions", render: (item) => <Button size="sm" onClick={() => setOpen(item.id)}>Review</Button> },
  ];

  return (
    <div className="dm-stack">
      <PageHeader back={{ to: "/admin/careers", label: "Careers" }} title={job?.title || "Applications"} description={`${apps.length} applicant${apps.length === 1 ? "" : "s"}`} />
      <FilterBar {...filters.bar} placeholder="Search applicants">
        <ViewSwitch views={["board", "table"]} value={view} onChange={setView} />
      </FilterBar>
      <SplitView inspector={app && <ApplicantInspector key={app.id} app={app} jobTitle={job?.title} updating={updating} onStatus={setStatus} onSend={sendEmail} onClose={() => setOpen(null)} />}>
        {board && !error ? (
          <Board
            loading={loading}
            openId={openId}
            onOpen={setOpen}
            onMove={setStatus}
            lanes={STATUS_OPTIONS.map((status) => ({ key: status, label: status, tone: STATUS_TONES[status], rows: filters.rows.filter((item) => toTitleStatus(item.status) === status) }))}
            card={(item) => ({ title: item.name, text: item.coverLetter || item.cover_letter || item.email, meta: formatDate(appliedOn(item)) })}
          />
        ) : (
          <Card flush>
            <DataTable
              columns={columns}
              rows={filters.rows}
              pageKey={filters.key}
              loading={loading}
              error={error}
              onRetry={reload}
              onRowClick={(item) => setOpen(item.id)}
              empty={filters.active ? { title: "Nothing matches", body: "Try another search or filter." } : { title: "No applications yet", body: "People who apply for this job will be listed here." }}
            />
          </Card>
        )}
      </SplitView>
    </div>
  );
}

function ApplicantInspector({ app, jobTitle, updating, onStatus, onSend, onClose }) {
  const [edits, setEdits] = useState({});
  const status = toTitleStatus(app.status);
  const draft = {
    subject: "Update on your DM Infotech application",
    message: defaultEmailMessage(status, jobTitle),
    statusLabel: STATUS_LABELS[status],
    ...edits,
  };
  const edit = (key) => (value) => setEdits((prev) => ({ ...prev, [key]: value }));
  const resume = app.resume || app.resumeUrl || app.resume_url;
  const linkedin = app.linkedin || app.linkedin_url;
  const coverLetter = app.coverLetter || app.cover_letter;

  return (
    <Inspector
      title={app.name || "Applicant"}
      description={app.email}
      onClose={onClose}
      footer={
        <>
          <Button disabled={updating} onClick={() => onSend(app, draft, true)}>Save status and send</Button>
          <Button variant="primary" icon={Send} disabled={updating} onClick={() => onSend(app, draft, false)}>{updating ? "Working…" : "Send email"}</Button>
        </>
      }
    >
      <SelectField label="Status" hint="Does not send an email" options={STATUS_OPTIONS} value={status} disabled={updating} onChange={(next) => onStatus(app, next)} />
      <dl className="dm-details">
        <dt>Phone</dt>
        <dd>{app.phone || "—"}</dd>
        <dt>LinkedIn</dt>
        <dd>{linkedin ? <a className="dm-link" href={linkedin} target="_blank" rel="noreferrer">{linkedin}</a> : "—"}</dd>
      </dl>
      {coverLetter && <div className="dm-prose"><h3>Cover letter</h3><p>{coverLetter}</p></div>}
      {resume && <ButtonLink icon={Download} href={mediaUrl(resume)} target="_blank" rel="noreferrer">Open resume</ButtonLink>}
      <h3 className="dm-section-title">Email to applicant</h3>
      <TextField label="Subject" value={draft.subject} onChange={edit("subject")} />
      <TextField label="Heading in email" value={draft.statusLabel} onChange={edit("statusLabel")} />
      <TextField multiline rows={8} label="Message" value={draft.message} onChange={edit("message")} />
    </Inspector>
  );
}
