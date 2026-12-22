import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { adminApi } from "../../lib/api";
import AuthLayout from "../../panel/AuthLayout";
import { Button, Notice, TextField } from "../../panel/ui";

export default function AdminLoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      await adminApi.login(email, password);
      navigate("/admin");
    } catch (err) {
      setError(err.message || "Invalid credentials");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthLayout
      headline="Run the website from one place"
      points={["Publish pages, posts and projects", "Follow up leads and applicants", "Manage interns, attendance and reports"]}
      title="Sign in to admin"
      description="Use your staff email and password."
    >
      <form onSubmit={handleSubmit}>
        {error && <Notice tone="error">{error}</Notice>}
        <TextField label="Email" type="email" autoComplete="username" value={email} onChange={setEmail} required autoFocus />
        <TextField label="Password" type="password" autoComplete="current-password" value={password} onChange={setPassword} required />
        <Button type="submit" variant="primary" className="is-block" disabled={loading}>
          {loading ? "Signing in…" : "Sign in"}
        </Button>
      </form>
    </AuthLayout>
  );
}
