import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { adminApi } from "../../lib/api";
import { useFeedback } from "../../panel/context";
import FormPage from "../../panel/FormPage";
import ServiceForm from "./components/ServiceForm";

export default function NewServicePage() {
  const navigate = useNavigate();
  const { toast } = useFeedback();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(data) {
    setSaving(true);
    setError("");
    try {
      await adminApi.createService(data);
      toast.success("Service created.");
      navigate("/admin/services");
    } catch (err) {
      console.error(err);
      setError(err?.message || "Failed to save.");
      window.scrollTo(0, 0);
    } finally {
      setSaving(false);
    }
  }

  return (
    <FormPage back={{ to: "/admin/services", label: "Services" }} title="New service" error={error}>
      <ServiceForm onSubmit={handleSubmit} isSaving={saving} />
    </FormPage>
  );
}
