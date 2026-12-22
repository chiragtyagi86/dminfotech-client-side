// src/admin/internships/index.jsx
// Each ?tab= is its own screen; the section menu links to them.
import { useSearchParams } from "react-router-dom";
import AttendanceTab from "./AttendanceTab";
import CertificatesTab from "./CertificatesTab";
import InternsTab from "./InternsTab";
import LeavesTab from "./LeavesTab";
import ReportsTab from "./ReportsTab";
import TasksTab from "./TasksTab";
import useInternships from "./useInternships";

const TABS = {
  interns: InternsTab,
  attendance: AttendanceTab,
  leaves: LeavesTab,
  reports: ReportsTab,
  tasks: TasksTab,
  certificates: CertificatesTab,
};

export default function InternshipsPage() {
  const [params] = useSearchParams();
  const module = useInternships();
  const ActiveTab = TABS[params.get("tab")] || InternsTab;

  return (
    <div className="dm-stack">
      <ActiveTab {...module} firstLoad={module.loading && !module.data.interns.length} />
    </div>
  );
}
