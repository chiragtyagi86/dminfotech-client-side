// src/admin/pages/testimonials/TestimonialsAdminPage.jsx
import { useState } from "react";
import { Plus } from "lucide-react";
import { adminApi } from "../../../lib/api";
import { useFeedback } from "../../../panel/context";
import { useAsync } from "../../../panel/hooks";
import { Button, PageHeader } from "../../../panel/ui";
import TestimonialForm from "./TestimonialForm";
import TestimonialsList from "./TestimonialsList";

function getTestimonialsList(payload) {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.testimonials)) return payload.testimonials;
  if (Array.isArray(payload?.items)) return payload.items;
  return [];
}

function transformTestimonial(t) {
  return {
    id: Number(t.id),
    clientName: t.clientName ?? t.client_name ?? "",
    clientCompany: t.clientCompany ?? t.client_company ?? "",
    clientRole: t.clientRole ?? t.client_role ?? "",
    quote: t.quote ?? "",
    rating: Number(t.rating ?? 5),
    shortHighlight: t.shortHighlight ?? t.short_highlight ?? "",
    featured: Boolean(t.featured),
    clientPhoto: t.clientPhoto ?? t.client_photo ?? "",
    client_photo: t.client_photo ?? "",
    client_name: t.client_name ?? "",
    client_company: t.client_company ?? "",
    client_role: t.client_role ?? "",
    short_highlight: t.short_highlight ?? "",
    createdAt: t.createdAt ?? t.created_at ?? "",
    created_at: t.created_at ?? "",
  };
}

export default function TestimonialsAdminPage() {
  const { toast, confirm } = useFeedback();
  const [view, setView] = useState("list");
  const [editingTestimonial, setEditingTestimonial] = useState(null);

  const { data: testimonials = [], loading, error, reload } = useAsync(async () => {
    const res = await adminApi.getTestimonials();
    return getTestimonialsList(res?.data ?? res ?? {}).map(transformTestimonial);
  });

  async function handleFormSubmit(data, photoFile) {
    try {
      const formDataObj = new FormData();
      formDataObj.append("clientName", data.clientName ?? "");
      formDataObj.append("clientCompany", data.clientCompany ?? "");
      formDataObj.append("clientRole", data.clientRole ?? "");
      formDataObj.append("quote", data.quote ?? "");
      formDataObj.append("rating", String(data.rating ?? 5));
      formDataObj.append("shortHighlight", data.shortHighlight ?? "");
      formDataObj.append("featured", data.featured ? "true" : "false");

      if (photoFile) {
        formDataObj.append("photo", photoFile);
      }

      const isEdit = view === "edit" && editingTestimonial;

      if (isEdit) {
        const res = await adminApi.updateTestimonial(editingTestimonial.id, formDataObj);
        if (res?.message && String(res.message).toLowerCase().includes("error")) {
          throw new Error(res.message);
        }
      } else {
        await adminApi.createTestimonial({
          clientName: data.clientName ?? "",
          clientCompany: data.clientCompany ?? "",
          clientRole: data.clientRole ?? "",
          quote: data.quote ?? "",
          rating: Number(data.rating ?? 5),
          shortHighlight: data.shortHighlight ?? "",
          featured: Boolean(data.featured),
        });
      }

      toast.success(isEdit ? "Testimonial updated." : "Testimonial added.");
      showList();
      await reload();
    } catch (err) {
      console.error("Failed to submit form:", err);
      toast.error(err?.message || "Failed to save testimonial.");
    }
  }

  async function handleDelete(item) {
    const ok = await confirm({
      title: "Delete this testimonial?",
      body: `The quote from ${item.clientName} will be removed for good.`,
      confirmLabel: "Delete testimonial",
      danger: true,
    });
    if (!ok) return;

    try {
      await adminApi.deleteTestimonial(item.id);
      toast.success("Testimonial deleted.");
      await reload();
    } catch (err) {
      console.error("Failed to delete testimonial:", err);
      toast.error(err?.message || "Failed to delete testimonial.");
    }
  }

  async function handleToggleFeatured(item) {
    try {
      await adminApi.toggleFeatured(item.id);
      toast.success(item.featured ? "Removed from featured." : "Added to featured.");
      await reload();
    } catch (err) {
      console.error("Failed to toggle featured:", err);
      toast.error(err?.message || "Failed to change featured status.");
    }
  }

  function openForm(item) {
    setEditingTestimonial(item);
    setView(item ? "edit" : "new");
    window.scrollTo(0, 0);
  }

  function showList() {
    setView("list");
    setEditingTestimonial(null);
  }

  if (view !== "list") {
    return (
      <div className="dm-stack is-narrow">
        <PageHeader slim title={view === "new" ? "New testimonial" : "Edit testimonial"} />
        <TestimonialForm initialData={editingTestimonial} onSubmit={handleFormSubmit} onCancel={showList} isEdit={view === "edit"} />
      </div>
    );
  }

  return (
    <div className="dm-stack">
      <PageHeader
        title="Testimonials"
        description="Client quotes. Featured ones appear on the home page."
        actions={<Button variant="primary" icon={Plus} onClick={() => openForm(null)}>Add testimonial</Button>}
      />
      <TestimonialsList
        testimonials={testimonials}
        loading={loading}
        error={error}
        onRetry={reload}
        onEdit={openForm}
        onDelete={handleDelete}
        onToggleFeatured={handleToggleFeatured}
      />
    </div>
  );
}
