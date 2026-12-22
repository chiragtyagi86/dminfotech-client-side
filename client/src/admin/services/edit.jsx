import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { adminApi } from "../../lib/api";
import { useFeedback } from "../../panel/context";
import { useAsync } from "../../panel/hooks";
import FormPage from "../../panel/FormPage";
import ServiceForm from "./components/ServiceForm";

function extractService(payload) {
  if (!payload) return null;
  return payload.service ?? payload.data ?? payload;
}

export default function EditServicePage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { toast } = useFeedback();
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");

  const { data: service, loading, error } = useAsync(async () => {
    const res = await adminApi.getService(slug);
    return extractService(res?.data ?? res ?? {});
  }, slug);

  async function handleSubmit(data) {
    setSaving(true);
    setSaveError("");
    try {
      const payload = {
        id: service?.id,
        slug: service?.slug,                              // always use original slug, not URL param
        title: data.title,
        short_desc: data.short_desc,
        icon: data.icon ?? service?.icon ?? "",
        sort_order: data.sort_order ?? service?.sort_order ?? 0,
        status: data.status ?? service?.status ?? "draft",
        published: (data.status ?? service?.status) === "published", // explicitly derive boolean
        meta_title: data.meta_title ?? service?.meta_title ?? "",
        meta_description: data.meta_description ?? service?.meta_description ?? "",
        content: data.content,                            // already a JSON string from ServiceForm
        image: service?.image ?? "",
      };

      await adminApi.updateService(service.slug, payload);
      toast.success("Service updated.");
      navigate("/admin/services");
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
      back={{ to: "/admin/services", label: "Services" }}
      title="Edit service"
      error={saveError || error}
      loading={loading}
      missing={!service && "Service not found"}
    >
      <ServiceForm key={slug} initialData={service} onSubmit={handleSubmit} isSaving={saving} />
    </FormPage>
  );
}
