import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { internApi } from "../../lib/api";
import AuthLayout from "../../panel/AuthLayout";
import { Button, Notice, TextField } from "../../panel/ui";

export default function InternLoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [resetToken, setResetToken] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    try {
      setLoading(true);
      setError("");
      setMessage("");
      await internApi.login(email, password);
      navigate(location.state?.from || "/intern/dashboard", { replace: true });
    } catch (err) {
      setError(err?.message || "Invalid email or password.");
    } finally {
      setLoading(false);
    }
  }

  async function requestReset() {
    if (!email) {
      setError("Enter your email first.");
      return;
    }
    try {
      setLoading(true);
      setError("");
      const res = await internApi.forgotPassword(email);
      setResetToken(res.resetToken || "");
      setMessage(res.resetToken ? "Reset token generated for local testing." : "If the email exists, a reset link will be sent.");
    } catch (err) {
      setError(err?.message || "Unable to request reset.");
    } finally {
      setLoading(false);
    }
  }

  async function handleReset(event) {
    event.preventDefault();
    try {
      setLoading(true);
      setError("");
      await internApi.resetPassword(resetToken, newPassword);
      setMessage("Password reset. You can sign in now.");
      setPassword("");
      setNewPassword("");
      setResetToken("");
    } catch (err) {
      setError(err?.message || "Unable to reset password.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout
      headline="Your internship, day by day"
      points={["Check in and check out", "Send your daily report", "Track tasks, leave and certificates"]}
      title="Sign in to the intern portal"
      description="Use the email and password you were given."
    >
      <form onSubmit={handleSubmit}>
        {error && <Notice tone="error">{error}</Notice>}
        {message && <Notice>{message}</Notice>}
        <TextField label="Email" type="email" autoComplete="email" value={email} onChange={setEmail} required autoFocus />
        <TextField label="Password" type="password" autoComplete="current-password" value={password} onChange={setPassword} required />
        <Button type="submit" variant="primary" className="is-block" disabled={loading}>
          {loading ? "Signing in…" : "Sign in"}
        </Button>
        <button type="button" className="dm-link" onClick={requestReset} disabled={loading}>Forgot password?</button>
      </form>

      {resetToken && (
        <form onSubmit={handleReset}>
          <TextField label="Reset token" value={resetToken} onChange={setResetToken} required />
          <TextField label="New password" type="password" autoComplete="new-password" minLength={8} hint="At least 8 characters" value={newPassword} onChange={setNewPassword} required />
          <Button type="submit" className="is-block" disabled={loading}>Reset password</Button>
        </form>
      )}
    </AuthLayout>
  );
}
