// src/admin/careers/index.jsx
import { useState } from "react";
import { Link } from "react-router-dom";
import { Pencil, Plus, Trash2, Users } from "lucide-react";
import { adminApi } from "../../lib/api";
import { useFeedback } from "../../panel/context";
import { paginate, useAsync, useFilters, usePager, useView } from "../../panel/hooks";
import {
  Button, ButtonLink, Card, Cell, DataTable, EmptyState, FilterBar, IconButton, PageHeader, Pagination, PanelLoading,
  StatusPill, ViewSwitch,
} from "../../panel/ui";
import { STATUS_TONES, toTitleStatus } from "./stages";

export default function AdminCareersPage() {
  const { toast, confirm } = useFeedback();
  const [busyId, setBusyId] = useState(null);

  const { data: jobs = [], loading, error, reload, setData } = useAsync(async () => {
    const res = await adminApi.getAdminJobs();
    const payload = res?.data ?? res ?? {};
    return Array.isArray(payload) ? payload : payload.jobs || [];
  });

  const filters = useFilters(jobs, {
    search: (job) => `${job.title} ${job.department} ${job.location}`,
    selects: [
      { key: "department", label: "All departments", get: (job) => job.department },
      { key: "type", label: "All job types", get: (job) => job.job_type },
      { key: "status", label: "All statuses", get: (job) => job.status, options: [["open", "Open"], ["closed", "Closed"], ["draft", "Draft"]] },
    ],
  });

  const [view, setView] = useView("careers", ["cards", "table"]);
  const pager = usePager(filters.key, 12);
  const { rows, pagination } = paginate(filters.rows, pager);

  async function toggleStatus(job) {
    const status = job.status === "open" ? "closed" : "open";
    try {
      setBusyId(job.id);
      await adminApi.patchJobStatus(job.id, status);
      setData((prev) => prev.map((item) => (item.id === job.id ? { ...item, status } : item)));
      toast.success(status === "open" ? "Job reopened." : "Job closed.");
    } catch (err) {
      console.error(err);
      toast.error(err?.message || "Failed to update status.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(job) {
    const ok = await confirm({
      title: "Delete this job?",
      body: `“${job.title}” will be removed for good. To stop new applications but keep the listing, close it instead.`,
      confirmLabel: "Delete job",
      danger: true,
    });
    if (!ok) return;

    try {
      setBusyId(job.id);
      await adminApi.deleteJob(job.id);
      setData((prev) => prev.filter((item) => item.id !== job.id));
      toast.success("Job deleted.");
    } catch (err) {
      console.error(err);
      toast.error(err?.message || "Failed to delete job.");
    } finally {
      setBusyId(null);
    }
  }

  const columns = [
    { key: "title", header: "Job", render: (job) => <Cell title={job.title} sub={job.department} /> },
    {
      key: "location",
      header: "Location",
      className: "is-muted",
      render: (job) => `${job.location || "—"}${job.location_type ? ` (${job.location_type})` : ""}`,
    },
    { key: "job_type", header: "Type", className: "is-muted is-nowrap" },
    { key: "applications", header: "Applicants", render: (job) => job._applicationCount ?? 0 },
    { key: "status", header: "Status", render: (job) => <StatusPill status={job.status} /> },
    {
      key: "actions",
      header: <span className="dm-sr">Actions</span>,
      className: "is-actions",
      render: (job) => (
        <div className="dm-row">
          <ButtonLink size="sm" icon={Users} to={`/admin/careers/${job.id}/applications`}>Applications</ButtonLink>
          <Button size="sm" disabled={busyId === job.id} onClick={() => toggleStatus(job)}>{job.status === "open" ? "Close" : "Open"}</Button>
          <ButtonLink size="sm" icon={Pencil} to={`/admin/careers/${job.id}`}>Edit</ButtonLink>
          <IconButton label={`Delete ${job.title}`} icon={Trash2} disabled={busyId === job.id} onClick={() => handleDelete(job)} />
        </div>
      ),
    },
  ];

  const empty = filters.active ? { title: "Nothing matches", body: "Try another search or filter." } : { title: "No jobs posted yet", body: "Post a job to start taking applications." };

  return (
    <div className="dm-stack">
      <PageHeader
        title="Careers"
        description="Job listings and the people who applied."
        loading={loading && !jobs.length}
        figures={[{ label: "Open jobs", value: jobs.filter((job) => job.status === "open").length }, { label: "All jobs", value: jobs.length }, { label: "Applicants", value: jobs.reduce((sum, job) => sum + Number(job._applicationCount || 0), 0) }]}
        actions={<ButtonLink variant="primary" icon={Plus} to="/admin/careers/new">New job</ButtonLink>}
      />
      <FilterBar {...filters.bar} placeholder="Search jobs"><ViewSwitch views={["cards", "table"]} value={view} onChange={setView} /></FilterBar>
      {view === "table" || error ? (
        <Card flush>
          <DataTable columns={columns} rows={filters.rows} pageKey={filters.key} loading={loading} error={error} onRetry={reload} empty={empty} />
        </Card>
      ) : loading && !jobs.length ? (
        <PanelLoading />
      ) : !rows.length ? (
        <Card><EmptyState title={empty.title}>{empty.body}</EmptyState></Card>
      ) : (
        <>
          <div className="dm-people">
            {rows.map((job) => (
              <article key={job.id} className="dm-pcard">
                <div className="dm-person">
                  <div className="dm-cell">
                    <Link className="dm-ticket-title" to={`/admin/careers/${job.id}/applications`}>{job.title}</Link>
                    <span>{job.department}</span>
                  </div>
                  <StatusPill status={job.status} />
                </div>
                <div className="dm-meta">
                  {job.location && <span>{job.location}</span>}
                  {job.location_type && <span>{job.location_type}</span>}
                  {job.job_type && <span>{job.job_type}</span>}
                </div>
                <Stages jobId={job.id} count={Number(job._applicationCount || 0)} />
                <div className="dm-row is-above is-end">
                  <ButtonLink size="sm" icon={Pencil} to={`/admin/careers/${job.id}`}>Edit</ButtonLink>
                  <Button size="sm" disabled={busyId === job.id} onClick={() => toggleStatus(job)}>{job.status === "open" ? "Close" : "Open"}</Button>
                  <IconButton label={`Delete ${job.title}`} icon={Trash2} disabled={busyId === job.id} onClick={() => handleDelete(job)} />
                </div>
              </article>
            ))}
          </div>
          <Pagination {...pagination} sizes={[12, 24, 48]} />
        </>
      )}
    </div>
  );
}

/** Applicants per stage. The jobs API only gives a total, so each visible job loads its own. */
function Stages({ jobId, count }) {
  const { data } = useAsync(async () => {
    if (!count) return [];
    const res = await adminApi.getApplications(jobId);
    const payload = res?.data ?? res ?? {};
    return Array.isArray(payload) ? payload : payload.applications || payload.apps || [];
  }, `${jobId}|${count}`);

  const stages = Object.entries(STATUS_TONES)
    .map(([stage, tone]) => [stage, tone, (data || []).filter((app) => toTitleStatus(app.status) === stage).length])
    .filter(([, , n]) => n);

  return (
    <div>
      <strong>{count} applicant{count === 1 ? "" : "s"}</strong>
      <div className="dm-bars" aria-hidden="true">
        {stages.map(([stage, tone, n]) => <i key={stage} className={`is-${tone}`} style={{ flexGrow: n }} />)}
      </div>
      <div className="dm-legend">
        {stages.map(([stage, tone, n]) => <span key={stage}><i className={`is-dot is-${tone}`} />{stage} {n}</span>)}
      </div>
    </div>
  );
}
