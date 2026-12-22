// src/pages/intern/InternLayout.jsx
// Loads the dashboard once and shares it with every portal page through the outlet context.
import { Suspense, useState } from "react";
import { Navigate, Outlet, useLocation, useNavigate } from "react-router-dom";
import { Award, CalendarCheck, Clock, FileText, ListChecks, User } from "lucide-react";
import { internApi } from "../../lib/api";
import { useFeedback } from "../../panel/context";
import { useAsync } from "../../panel/hooks";
import PanelShell from "../../panel/PanelShell";
import { Button, Card, EmptyState, Modal, Notice, PanelLoading, SubmitButton, TextField } from "../../panel/ui";

const page = (label, href, icon) => ({ label, icon, items: [{ label, href, icon }] });

const NAV = [
  page("Today", "/intern/dashboard", Clock),
  {
    label: "Work",
    icon: ListChecks,
    items: [
      { label: "Tasks", href: "/intern/tasks", icon: ListChecks },
      { label: "Reports", href: "/intern/reports", icon: FileText },
    ],
  },
  page("Attendance", "/intern/attendance", CalendarCheck),
  page("Profile", "/intern/profile", User),
  page("Certificates", "/intern/certificates", Award),
];

export default function InternLayout() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { data, loading, error, reload, setData } = useAsync(internApi.getDashboard);
  const [changingPassword, setChangingPassword] = useState(false);

  async function logout() {
    try {
      await internApi.logout();
    } catch (err) {
      console.error("Logout failed:", err);
    } finally {
      navigate("/intern/login", { replace: true });
    }
  }

  const complete = Boolean(data?.profileCompletion?.complete);
  const user = data && { name: data.profile?.full_name, email: data.profile?.email };

  function content() {
    if (!data) {
      if (loading) return <PanelLoading />;
      return (
        <Card>
          <EmptyState title="Could not load your portal" action={<Button size="sm" onClick={reload}>Try again</Button>}>{error}</EmptyState>
        </Card>
      );
    }
    if (!complete && pathname !== "/intern/profile") return <Navigate to="/intern/profile" replace />;
    return (
      <div className="dm-stack">
        {Boolean(data.profile?.must_change_password) && (
          <Notice tone="warning" title="Change your temporary password">
            Check-in and daily reports stay locked until you do.{" "}
            <button type="button" className="dm-link" onClick={() => setChangingPassword(true)}>Change password</button>
          </Notice>
        )}
        <Suspense fallback={<PanelLoading />}>
          <Outlet context={{ data, setData, refresh: reload }} />
        </Suspense>
      </div>
    );
  }

  return (
    <PanelShell name="Intern portal" home="/intern/dashboard" nav={NAV} user={user} onLogout={logout} onChangePassword={() => setChangingPassword(true)}>
      {content()}
      {changingPassword && (
        <PasswordModal
          onClose={() => setChangingPassword(false)}
          onChanged={() => setData((prev) => prev && { ...prev, profile: { ...prev.profile, must_change_password: 0 } })}
        />
      )}
    </PanelShell>
  );
}

function PasswordModal({ onClose, onChanged }) {
  const { toast } = useFeedback();
  const [form, setForm] = useState({ current: "", next: "", repeat: "" });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const bind = (key) => ({ value: form[key], onChange: (value) => setForm((prev) => ({ ...prev, [key]: value })) });

  async function handleSubmit(event) {
    event.preventDefault();
    if (form.next !== form.repeat) {
      setError("The new passwords do not match.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      await internApi.changePassword(form.current, form.next);
      toast.success("Password changed.");
      onChanged();
      onClose();
    } catch (err) {
      setError(err?.message || "Unable to change password.");
      setSaving(false);
    }
  }

  return (
    <Modal
      size="sm"
      title="Change password"
      onClose={onClose}
      onSubmit={handleSubmit}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <SubmitButton saving={saving} label="Change password" />
        </>
      }
    >
      {error && <Notice tone="error">{error}</Notice>}
      <TextField label="Current password" type="password" autoComplete="current-password" data-autofocus required {...bind("current")} />
      <TextField label="New password" hint="At least 8 characters" type="password" autoComplete="new-password" minLength={8} required {...bind("next")} />
      <TextField label="Repeat new password" type="password" autoComplete="new-password" required {...bind("repeat")} />
    </Modal>
  );
}
