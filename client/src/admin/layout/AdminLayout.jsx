// src/admin/layout/AdminLayout.jsx
// Admin navigation. The shell itself is shared with the intern panel.
import { Suspense } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  Award, Briefcase, CalendarCheck, CalendarX, ClipboardList, FileText, Globe, GraduationCap, House, Images, Inbox,
  Layers, ListChecks, MessageSquareQuote, Newspaper, PenLine, Plus, Search, Settings, Users,
} from "lucide-react";
import { adminApi } from "../../lib/api";
import { useAsync } from "../../panel/hooks";
import PanelShell from "../../panel/PanelShell";
import { PanelLoading } from "../../panel/ui";

const INTERNSHIPS = "/admin/internships";

const buildNav = (newLeads) => [
  { label: "Home", icon: House, items: [{ label: "Home", href: "/admin", icon: House, exact: true }] },
  {
    label: "Content",
    icon: PenLine,
    items: [
      { label: "Blog", href: "/admin/blog", icon: Newspaper },
      { label: "Pages", href: "/admin/pages", icon: FileText },
      { label: "Portfolio", href: "/admin/portfolio", icon: Images },
      { label: "Services", href: "/admin/services", icon: Layers },
      { label: "Testimonials", href: "/admin/testimonials", icon: MessageSquareQuote },
    ],
  },
  {
    label: "People",
    icon: Users,
    items: [
      { label: "Leads", href: "/admin/leads", icon: Inbox, count: newLeads },
      { label: "Careers", href: "/admin/careers", icon: Briefcase },
      { label: "Team", href: "/admin/team", icon: Users },
    ],
  },
  {
    label: "Interns",
    icon: GraduationCap,
    items: [
      { label: "Interns", href: `${INTERNSHIPS}?tab=interns`, icon: GraduationCap, isDefault: true },
      { label: "Attendance", href: `${INTERNSHIPS}?tab=attendance`, icon: CalendarCheck },
      { label: "Leave", href: `${INTERNSHIPS}?tab=leaves`, icon: CalendarX },
      { label: "Reports", href: `${INTERNSHIPS}?tab=reports`, icon: ClipboardList },
      { label: "Tasks", href: `${INTERNSHIPS}?tab=tasks`, icon: ListChecks },
      { label: "Certificates", href: `${INTERNSHIPS}?tab=certificates`, icon: Award },
    ],
  },
  {
    label: "Site",
    icon: Globe,
    items: [
      { label: "SEO", href: "/admin/seo", icon: Search },
      { label: "Settings", href: "/admin/settings", icon: Settings },
    ],
  },
];

const ACTIONS = [
  { label: "New blog post", href: "/admin/blog/new", icon: Plus },
  { label: "New project", href: "/admin/portfolio/new", icon: Plus },
  { label: "New service", href: "/admin/services/new", icon: Plus },
  { label: "New job", href: "/admin/careers/new", icon: Plus },
];

export default function AdminLayout({ user }) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  // Shared with the home page through the outlet context. Refreshed on each page change.
  const summary = useAsync(() => adminApi.getDashboard().then((d) => d.data ?? d), pathname);

  async function handleLogout() {
    try {
      await adminApi.logout();
    } catch (err) {
      console.error("Logout failed:", err);
    } finally {
      navigate("/admin/login", { replace: true });
    }
  }

  return (
    <PanelShell name="Admin" home="/admin" nav={buildNav(summary.data?.newLeads)} actions={ACTIONS} user={user} onLogout={handleLogout}>
      <Suspense fallback={<PanelLoading />}>
        <Outlet context={summary} />
      </Suspense>
    </PanelShell>
  );
}
