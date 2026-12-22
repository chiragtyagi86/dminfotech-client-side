// src/admin/careers/editor.jsx
// Handles both new (/admin/careers/new) and edit (/admin/careers/:id)
import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { adminApi } from "../../lib/api";
import { useFeedback } from "../../panel/context";
import { useAsync } from "../../panel/hooks";
import FormPage from "../../panel/FormPage";
import { Card, FormGrid, SelectField, EditorLayout, SeoFields, SubmitButton, TextField } from "../../panel/ui";

const DEFAULT_FORM = {
  title: "",
  slug: "",
  department: "",
  location: "",
  location_type: "remote",
  job_type: "full-time",
  salary_min: "",
  salary_max: "",
  salary_label: "",
  description: "",
  requirements: "",
  benefits: "",
  status: "open",
  sort_order: 1,
  meta_title: "",
  meta_description: "",
};

function normalizeCareerForm(input = {}) {
  return {
    ...DEFAULT_FORM,
    ...input,
    salary_min: input.salary_min ?? "",
    salary_max: input.salary_max ?? "",
    salary_label: input.salary_label ?? "",
    description: input.description ?? "",
    requirements: input.requirements ?? "",
    benefits: input.benefits ?? "",
    meta_title: input.meta_title ?? "",
    meta_description: input.meta_description ?? "",
    status: input.status ?? "open",
    sort_order: input.sort_order ?? 1,
  };
}

export default function AdminCareerEditor() {
  const { id } = useParams();
  const isEdit = Boolean(id && id !== "new");

  const { data: job, loading, error } = useAsync(async () => {
    if (!isEdit) return DEFAULT_FORM;
    const d = await adminApi.getAdminJob(id);
    // The API may wrap the job as { data } and/or { job }.
    const root = d?.data ?? d ?? {};
    return normalizeCareerForm(root.job ?? root.data ?? root ?? {});
  }, id);

  return (
    <FormPage
      back={{ to: "/admin/careers", label: "Careers" }}
      title={isEdit ? "Edit job" : "New job"}
      error={error}
      loading={loading}
      missing={!job && "Job not found"}
    >
      <JobForm key={id ?? "new"} id={isEdit ? id : null} initial={job} />
    </FormPage>
  );
}

function JobForm({ id, initial }) {
  const navigate = useNavigate();
  const { toast } = useFeedback();
  const [form, setForm] = useState(initial);
  const [saving, setSaving] = useState(false);

  function set(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);

    try {
      const payload = {
        ...form,
        salary_min: form.salary_min === "" ? null : Number(form.salary_min),
        salary_max: form.salary_max === "" ? null : Number(form.salary_max),
        sort_order: Number(form.sort_order || 1),
      };

      if (id) await adminApi.updateJob(id, payload);
      else await adminApi.createJob(payload);

      toast.success(id ? "Job updated." : "Job created.");
      navigate("/admin/careers");
    } catch (err) {
      console.error(err);
      toast.error(err?.message || "Failed to save job.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <EditorLayout
      onSubmit={handleSubmit}
      publish={
        <>
          <SelectField label="Status" value={form.status} onChange={(v) => set("status", v)} options={[["open", "Open"], ["closed", "Closed"], ["draft", "Draft"]]} />
          <TextField label="Sort order" type="number" value={form.sort_order} onChange={(v) => set("sort_order", v)} />
          <SubmitButton saving={saving} label={id ? "Update job" : "Create job"} />
        </>
      }
      side={
        <>
          <Card title="Search engines">
            <SeoFields
              title={form.meta_title}
              description={form.meta_description}
              onTitle={(v) => set("meta_title", v)}
              onDescription={(v) => set("meta_description", v)}
              url={`/careers/${form.slug || "job-slug"}`}
              fallbackTitle={form.title}
            />
          </Card>
        </>
      }
    >
      <Card title="Role">
        <FormGrid>
          <TextField full label="Job title" value={form.title} onChange={(v) => set("title", v)} required />
          <TextField label="URL slug" value={form.slug} onChange={(v) => set("slug", v)} />
          <TextField label="Department" value={form.department} onChange={(v) => set("department", v)} />
        </FormGrid>
        <FormGrid columns={3}>
          <TextField label="Location" value={form.location} onChange={(v) => set("location", v)} placeholder="Meerut, India" />
          <SelectField label="Work mode" value={form.location_type} onChange={(v) => set("location_type", v)} options={[["remote", "Remote"], ["onsite", "Onsite"], ["hybrid", "Hybrid"]]} />
          <SelectField
            label="Job type"
            value={form.job_type}
            onChange={(v) => set("job_type", v)}
            options={[["full-time", "Full-time"], ["part-time", "Part-time"], ["contract", "Contract"], ["internship", "Internship"], ["freelance", "Freelance"]]}
          />
          <TextField label="Minimum salary" type="number" value={form.salary_min} onChange={(v) => set("salary_min", v)} />
          <TextField label="Maximum salary" type="number" value={form.salary_max} onChange={(v) => set("salary_max", v)} />
          <TextField label="Salary shown on site" value={form.salary_label} onChange={(v) => set("salary_label", v)} placeholder="₹3–6 LPA" />
        </FormGrid>
      </Card>

      <Card title="Description">
        <TextField multiline label="Job description" rows={7} value={form.description} onChange={(v) => set("description", v)} />
        <TextField multiline label="Requirements" hint="One per line" rows={6} value={form.requirements} onChange={(v) => set("requirements", v)} />
        <TextField multiline label="Benefits" rows={5} value={form.benefits} onChange={(v) => set("benefits", v)} />
      </Card>
    </EditorLayout>
  );
}
