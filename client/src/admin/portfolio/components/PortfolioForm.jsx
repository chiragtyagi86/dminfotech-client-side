// src/admin/portfolio/components/PortfolioForm.jsx
import { useState } from "react";
import { Plus, X } from "lucide-react";
import { adminApi } from "../../../lib/api";
import { useFeedback } from "../../../panel/context";
import { mediaUrl } from "../../../panel/format";
import { Button, Card, Field, FileInput, FormGrid, IconButton, Input, EditorLayout, SeoFields, SubmitButton, Swatches, Switch, TextField } from "../../../panel/ui";

const ACCENT_SWATCHES = ["#e9afa3", "#99b2dd", "#f9dec9", "#3a405a", "#c0a882", "#8ab4a0", "#d4a5c9", "#f2c97e"];

function parseContent(content) {
  const fallback = {
    industry: "",
    accent: "#e9afa3",
    year: "",
    featured: false,
    projectLink: "",
    caseStudyEnabled: false,
    problem: "",
    solution: "",
    results: [],
  };

  if (!content) return fallback;

  if (typeof content === "string") {
    try {
      return { ...fallback, ...JSON.parse(content) };
    } catch {
      return fallback;
    }
  }

  if (typeof content === "object") {
    return { ...fallback, ...content };
  }

  return fallback;
}

function normalizeResult(r) {
  if (!r) return { metric: "", label: "" };
  if (typeof r === "string") return { metric: r, label: "" };
  return {
    metric: r.metric ?? r.value ?? r.result ?? "",
    label: r.label ?? r.name ?? r.text ?? "",
  };
}

function normalizeResults(raw) {
  if (!raw) return [{ metric: "", label: "" }];
  let arr = raw;
  if (typeof raw === "string") {
    try {
      arr = JSON.parse(raw);
    } catch {
      return [{ metric: "", label: "" }];
    }
  }
  if (!Array.isArray(arr) || arr.length === 0) return [{ metric: "", label: "" }];
  return arr.map(normalizeResult);
}

function normalizePortfolioData(initialData) {
  const parsed = parseContent(initialData?.content);

  return {
    title: initialData?.title ?? "",
    slug: initialData?.slug ?? "",
    category: initialData?.category ?? "",
    clientName: initialData?.client ?? initialData?.client_name ?? initialData?.clientName ?? "",
    year: initialData?.year ?? parsed.year ?? "",
    industry: initialData?.industry ?? parsed.industry ?? "",
    projectLink: initialData?.project_url ?? initialData?.projectLink ?? parsed.projectLink ?? "",
    featured: initialData?.featured ?? parsed.featured ?? false,
    caseStudyEnabled: initialData?.caseStudyEnabled ?? parsed.caseStudyEnabled ?? false,
    accent: initialData?.accent_color ?? initialData?.accentColor ?? parsed.accent ?? "#e9afa3",
    summary: initialData?.short_desc ?? initialData?.summary ?? "",
    problem: initialData?.problem ?? parsed.problem ?? "",
    solution: initialData?.solution ?? parsed.solution ?? "",
    results: normalizeResults(parsed.results),
    coverImage: initialData?.image ?? initialData?.cover_image ?? initialData?.coverImage ?? "",
    published:
      typeof initialData?.published === "boolean"
        ? initialData.published
        : initialData?.status === "published" ||
          initialData?.status === "active" ||
          initialData?.status === "live",
    metaTitle: initialData?.meta_title ?? initialData?.metaTitle ?? "",
    metaDescription: initialData?.meta_description ?? initialData?.metaDescription ?? "",
  };
}

export default function PortfolioForm({ initialData, onSubmit, isSaving }) {
  const isEdit = !!initialData;
  const { toast } = useFeedback();
  const [form, setForm] = useState(() => normalizePortfolioData(initialData));
  const [imgPreview, setImgPreview] = useState(() => mediaUrl(form.coverImage));
  const [uploadingImage, setUploadingImage] = useState(false);

  function set(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function handleImg(file) {
    const localPreview = URL.createObjectURL(file);
    setImgPreview(localPreview);
    setUploadingImage(true);

    try {
      const fd = new FormData();
      fd.append("image", file);

      const res = await adminApi.uploadPortfolioImage(fd);
      const imagePath = res?.image || res?.data?.image || "";

      if (!imagePath) {
        throw new Error("Image path not returned from server.");
      }

      set("coverImage", imagePath);
      setImgPreview(mediaUrl(imagePath));
    } catch (err) {
      console.error(err);
      toast.error(err?.message || "Image upload failed.");
      setImgPreview(mediaUrl(form.coverImage));
    } finally {
      setUploadingImage(false);
    }
  }

  function setResult(i, key, value) {
    setForm((prev) => ({
      ...prev,
      results: prev.results.map((r, idx) => (idx === i ? { ...r, [key]: value } : r)),
    }));
  }

  function addResult() {
    setForm((prev) => ({
      ...prev,
      results: [...prev.results, { metric: "", label: "" }],
    }));
  }

  function removeResult(i) {
    setForm((prev) => ({
      ...prev,
      results: prev.results.filter((_, idx) => idx !== i),
    }));
  }

  function handleSubmit(e) {
    e.preventDefault();

    const cleanResults = form.results
      .map((r) => ({
        metric: String(r.metric || "").trim(),
        label: String(r.label || "").trim(),
      }))
      .filter((r) => r.metric || r.label);

    const contentObject = {
      industry: form.industry,
      accent: form.accent,
      year: form.year,
      featured: form.featured,
      projectLink: form.projectLink,
      caseStudyEnabled: form.caseStudyEnabled,
      problem: form.problem,
      solution: form.solution,
      results: cleanResults,
    };

    const payload = {
      title: form.title,
      slug: form.slug,
      category: form.category,
      client: form.clientName,
      short_desc: form.summary,
      image: form.coverImage,
      status: form.published ? "published" : "draft",
      published: form.published,
      meta_title: form.metaTitle,
      meta_description: form.metaDescription,
      sort_order: initialData?.sort_order ?? 1,
      content: JSON.stringify(contentObject),
    };

    onSubmit(payload);
  }

  return (
    <EditorLayout
      onSubmit={handleSubmit}
      publish={
        <>
          <Switch checked={form.published} onChange={(v) => set("published", v)} label={form.published ? "Published" : "Draft"} />
          <SubmitButton saving={isSaving} disabled={uploadingImage} label={isEdit ? "Update project" : "Create project"} />
        </>
      }
      side={
        <>
          <Card title="Look">
          <Field group label="Cover image">
            <FileInput accept="image/*" onFile={handleImg} busy={uploadingImage} preview={imgPreview} label={imgPreview ? "Replace image" : "Choose image"} />
          </Field>
          <Field group label="Accent colour">
            <Swatches colors={ACCENT_SWATCHES} value={form.accent} onChange={(c) => set("accent", c)} />
          </Field>
        <Switch checked={Boolean(form.featured)} onChange={(v) => set("featured", v)} label="Feature this project" />
          </Card>
          <Card title="Search engines">
            <SeoFields
              title={form.metaTitle}
              description={form.metaDescription}
              onTitle={(v) => set("metaTitle", v)}
              onDescription={(v) => set("metaDescription", v)}
              url={`/portfolio/${form.slug || "project-slug"}`}
              fallbackTitle={form.title}
              fallbackDescription={form.summary}
            />
          </Card>
        </>
      }
    >
      <Card title="Project">
        <FormGrid>
          <TextField full label="Title" value={form.title} onChange={(v) => set("title", v)} required />
          <TextField label="URL slug" value={form.slug} onChange={(v) => set("slug", v)} />
          <TextField label="Category" value={form.category} onChange={(v) => set("category", v)} placeholder="Branding" />
          <TextField label="Client" value={form.clientName} onChange={(v) => set("clientName", v)} />
          <TextField label="Year" value={form.year} onChange={(v) => set("year", v)} />
          <TextField label="Industry" value={form.industry} onChange={(v) => set("industry", v)} placeholder="Finance" />
          <TextField label="Project link" value={form.projectLink} onChange={(v) => set("projectLink", v)} placeholder="https://" />
          <TextField multiline label="Summary" value={form.summary} onChange={(v) => set("summary", v)} />
        </FormGrid>
      </Card>

      <Card
        title="Case study"
        actions={<Switch checked={Boolean(form.caseStudyEnabled)} onChange={(v) => set("caseStudyEnabled", v)} label="Show on site" />}
      >
        <FormGrid>
          <TextField multiline label="Problem" value={form.problem} onChange={(v) => set("problem", v)} />
          <TextField multiline label="Solution" value={form.solution} onChange={(v) => set("solution", v)} />
          <Field group full label="Results">
            {form.results.map((r, i) => (
              <div key={i} className="dm-repeat">
                <Input aria-label={`Result ${i + 1} metric`} placeholder="+42%" value={r.metric ?? ""} onChange={(e) => setResult(i, "metric", e.target.value)} />
                <Input aria-label={`Result ${i + 1} label`} placeholder="Revenue growth" value={r.label ?? ""} onChange={(e) => setResult(i, "label", e.target.value)} />
                {form.results.length > 1 && <IconButton label={`Remove result ${i + 1}`} icon={X} onClick={() => removeResult(i)} />}
              </div>
            ))}
            <div><Button size="sm" icon={Plus} onClick={addResult}>Add result</Button></div>
          </Field>
        </FormGrid>
      </Card>
    </EditorLayout>
  );
}
