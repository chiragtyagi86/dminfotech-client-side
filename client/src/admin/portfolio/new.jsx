import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { adminApi } from "../../lib/api";
import { useFeedback } from "../../panel/context";
import FormPage from "../../panel/FormPage";
import PortfolioForm from "./components/PortfolioForm";

export default function NewPortfolioPage() {
  const navigate = useNavigate();
  const { toast } = useFeedback();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(data) {
    setSaving(true);
    setError("");
    try {
      await adminApi.createPortfolioItem(data);
      toast.success("Project created.");
      navigate("/admin/portfolio");
    } catch (err) {
      console.error(err);
      setError(err?.message || "Failed to save.");
      window.scrollTo(0, 0);
    } finally {
      setSaving(false);
    }
  }

  return (
    <FormPage back={{ to: "/admin/portfolio", label: "Portfolio" }} title="New project" error={error}>
      <PortfolioForm onSubmit={handleSubmit} isSaving={saving} />
    </FormPage>
  );
}
