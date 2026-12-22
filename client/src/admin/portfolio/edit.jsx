import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { adminApi } from "../../lib/api";
import { useFeedback } from "../../panel/context";
import { useAsync } from "../../panel/hooks";
import FormPage from "../../panel/FormPage";
import PortfolioForm from "./components/PortfolioForm";

function extractProject(payload) {
  if (!payload) return null;
  return payload.project ?? payload.portfolioItem ?? payload.item ?? payload.data ?? payload;
}

export default function EditPortfolioPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { toast } = useFeedback();
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");

  const { data: project, loading, error } = useAsync(async () => {
    const res = await adminApi.getPortfolioItem(slug);
    return extractProject(res?.data ?? res ?? {});
  }, slug);

  async function handleSubmit(data) {
    setSaving(true);
    setSaveError("");
    try {
      // PortfolioForm already sends correct field names matching the DB schema.
      // Only preserve fields the form doesn't touch: gallery, og_*, canonical_url etc.
      const payload = {
        ...data,
        gallery:       project?.gallery ?? "[]",
        og_title:      project?.og_title ?? "",
        og_description: project?.og_description ?? "",
        canonical_url: project?.canonical_url ?? "",
        index_enabled: project?.index_enabled ?? 1,
      };

      await adminApi.updatePortfolioItem(project.slug, payload);
      toast.success("Project updated.");
      navigate("/admin/portfolio");
    } catch (err) {
      console.error(err);
      setSaveError(err?.message || "Failed to save.");
      window.scrollTo(0, 0);
    } finally {
      setSaving(false);
    }
  }

  return (
    <FormPage
      back={{ to: "/admin/portfolio", label: "Portfolio" }}
      title="Edit project"
      error={saveError || error}
      loading={loading}
      missing={!project && "Project not found"}
    >
      <PortfolioForm key={slug} initialData={project} onSubmit={handleSubmit} isSaving={saving} />
    </FormPage>
  );
}
