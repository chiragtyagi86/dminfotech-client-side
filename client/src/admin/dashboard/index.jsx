import { Briefcase, CalendarX, ClipboardList, Clock, Images, Inbox, Layers, Newspaper } from "lucide-react";
import { Link, useOutletContext } from "react-router-dom";
import { adminApi } from "../../lib/api";
import { useFeedback } from "../../panel/context";
import { dateOnly, formatDate, today } from "../../panel/format";
import { useAsync } from "../../panel/hooks";
import { Button, ButtonLink, Card, Cell, EmptyState, Notice, PageHeader, PanelLoading } from "../../panel/ui";
import useInternships from "../internships/useInternships";

const FIGURES = [
  { label: "New leads", key: "newLeads", to: "/admin/leads" },
  { label: "All leads", key: "leads", to: "/admin/leads" },
  { label: "Published posts", key: "blogPosts", to: "/admin/blog" },
  { label: "Drafts", key: "draftPosts", to: "/admin/blog" },
  { label: "Team", key: "teamMembers", to: "/admin/team" },
];

const SHORTCUTS = [
  { label: "Blog post", href: "/admin/blog/new", icon: Newspaper },
  { label: "Project", href: "/admin/portfolio/new", icon: Images },
  { label: "Service", href: "/admin/services/new", icon: Layers },
  { label: "Job", href: "/admin/careers/new", icon: Briefcase },
];

const ATTENDANCE = [["Present", "green"], ["Late", "amber"], ["Half Day", "blue"], ["Absent", "red"]];
const PER_KIND = 4;

function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  return hour < 17 ? "Good afternoon" : "Good evening";
}

export default function DashboardPage() {
  const { toast } = useFeedback();
  const summary = useOutletContext();
  const internships = useInternships();
  const leads = useAsync(async () => {
    const res = await adminApi.getLeads({ status: "new", limit: PER_KIND });
    const list = res?.data ?? res;
    return Array.isArray(list) ? list.slice(0, PER_KIND) : [];
  });

  async function markContacted(lead) {
    try {
      await adminApi.updateLead(lead.id, { ...lead, status: "contacted" });
      toast.success("Lead marked as contacted.");
      leads.reload();
      summary.reload();
    } catch (err) {
      toast.error(err?.message || "Failed to update lead.");
    }
  }

  return (
    <div className="dm-stack">
      <PageHeader
        title={greeting()}
        description={new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" })}
        loading={summary.loading && !summary.data}
        figures={FIGURES.map(({ key, ...rest }) => ({ ...rest, value: summary.data?.[key] }))}
      />
      <div className="dm-home">
        <div>
          <Queue leads={leads} internships={internships} onContacted={markContacted} />
        </div>
        <div>
          <AttendanceToday internships={internships} />
          <Card title="Create">
            <div className="dm-shortcuts">
              {SHORTCUTS.map(({ label, href, icon }) => {
                const Icon = icon;
                return <Link key={href} to={href}><Icon size={20} aria-hidden="true" /> {label}</Link>;
              })}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

function Queue({ leads, internships, onContacted }) {
  const { data, saving, run } = internships;
  const pendingLeave = data.leaves.filter((row) => row.status === "Pending");
  const lateCheckIns = data.attendance.filter((row) => row.verification_status === "Pending");
  const reports = data.reports.filter((row) => row.mentor_status === "Pending");
  const count = (leads.data?.length || 0) + pendingLeave.length + lateCheckIns.length + reports.length;
  const loading = (leads.loading && !leads.data) || (internships.loading && !data.interns.length);

  const reviewLeave = (row, status) => run(() => adminApi.reviewLeave(row.id, status), `Leave ${status.toLowerCase()}.`, "Unable to update leave request.");
  const verify = (row, status) => run(() => adminApi.verifyAttendance(row.id, status), `Attendance ${status.toLowerCase()}.`, "Unable to update verification.");
  const decide = (row, action) => (
    <>
      <Button size="sm" disabled={saving} onClick={() => action(row, "Approved")}>Approve</Button>
      <Button size="sm" variant="danger-soft" disabled={saving} onClick={() => action(row, "Rejected")}>Reject</Button>
    </>
  );

  return (
    <Card title="Needs attention" flush>
      {leads.error && <div className="dm-card-body"><Notice tone="error">{leads.error}</Notice></div>}
      {internships.error && <div className="dm-card-body"><Notice tone="error">{internships.error}</Notice></div>}
      {loading ? <PanelLoading /> : !count && !leads.error && !internships.error && <EmptyState title="All clear">New leads, leave requests, late check-ins and reports will wait for you here.</EmptyState>}
      <ul className="dm-queue">
        {(leads.data || []).map((lead) => (
          <QueueItem key={`lead-${lead.id}`} icon={Inbox} tone="green" title={lead.name || lead.email} sub={`New lead · ${formatDate(lead.submittedAt || lead.created_at)}`}>
            <Button size="sm" onClick={() => onContacted(lead)}>Mark contacted</Button>
            <ButtonLink size="sm" to={`/admin/leads?open=${lead.id}`}>Open</ButtonLink>
          </QueueItem>
        ))}
        {lateCheckIns.slice(0, PER_KIND).map((row) => (
          <QueueItem key={`late-${row.id}`} icon={Clock} tone="amber" title={row.full_name} sub={`Late check-in · ${formatDate(row.attendance_date)}, ${row.check_in || "—"}${row.late_reason ? ` · ${row.late_reason}` : ""}`}>
            {decide(row, verify)}
          </QueueItem>
        ))}
        {pendingLeave.slice(0, PER_KIND).map((row) => (
          <QueueItem key={`leave-${row.id}`} icon={CalendarX} tone="blue" title={row.full_name} sub={`Leave · ${formatDate(row.start_date)} to ${formatDate(row.end_date)}${row.reason ? ` · ${row.reason}` : ""}`}>
            {decide(row, reviewLeave)}
          </QueueItem>
        ))}
        {reports.slice(0, PER_KIND).map((row) => (
          <QueueItem key={`report-${row.id}`} icon={ClipboardList} tone="neutral" title={row.full_name} sub={`Report · ${formatDate(row.report_date)}`}>
            <ButtonLink size="sm" to={`/admin/internships?tab=reports&open=${row.id}`}>Review</ButtonLink>
          </QueueItem>
        ))}
      </ul>
    </Card>
  );
}

function QueueItem({ icon, tone, title, sub, children }) {
  const Icon = icon;
  return (
    <li>
      <span className={`dm-queue-icon is-${tone}`}><Icon size={19} aria-hidden="true" /></span>
      <Cell title={title} sub={sub} />
      <div className="dm-row">{children}</div>
    </li>
  );
}

function AttendanceToday({ internships }) {
  const { data } = internships;
  const rows = data.attendance.filter((row) => dateOnly(row.attendance_date) === today());
  const counts = ATTENDANCE.map(([status, tone]) => [status, tone, rows.filter((row) => row.status === status).length]);
  const unmarked = Math.max(0, (data.stats.activeInterns || 0) - rows.length);

  return (
    <Card title="Interns today" actions={<ButtonLink size="sm" to="/admin/internships?tab=attendance">Calendar</ButtonLink>}>
      <div className="dm-bars" aria-hidden="true">
        {counts.map(([status, tone, n]) => n > 0 && <i key={status} className={`is-${tone}`} style={{ flexGrow: n }} />)}
        {unmarked > 0 && <span style={{ flexGrow: unmarked }} />}
      </div>
      <div className="dm-legend">
        {counts.map(([status, tone, n]) => <span key={status}><i className={`is-dot is-${tone}`} />{status} {n}</span>)}
        <span>Not marked {unmarked}</span>
      </div>
    </Card>
  );
}
