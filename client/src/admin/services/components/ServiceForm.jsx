// src/admin/services/components/ServiceForm.jsx
import { useState } from "react";
import { Plus, X } from "lucide-react";
import { Button, Card, Field, FormGrid, IconButton, Input, EditorLayout, SeoFields, SubmitButton, Swatches, Switch, TextField } from "../../../panel/ui";

const ACCENT_SWATCHES = [
  "#e9afa3",
  "#99b2dd",
  "#f9dec9",
  "#3a405a",
  "#c0a882",
  "#8ab4a0",
  "rgba(249,222,201,0.45)",
];

function normalizeHighlightItem(item) {
  if (typeof item === "string") return item;
  if (item == null) return "";
  if (typeof item === "number" || typeof item === "boolean") return String(item);

  if (typeof item === "object") {
    return item.label ?? item.text ?? item.title ?? item.value ?? "";
  }

  return "";
}

function normalizeHighlights(value) {
  if (Array.isArray(value)) {
    const cleaned = value.map(normalizeHighlightItem);
    return cleaned.length ? cleaned : [""];
  }

  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!trimmed) return [""];

    try {
      const parsed = JSON.parse(trimmed);
      if (Array.isArray(parsed)) {
        const cleaned = parsed.map(normalizeHighlightItem);
        return cleaned.length ? cleaned : [""];
      }
    } catch {
      return trimmed.includes(",")
        ? trimmed.split(",").map((x) => x.trim()).filter(Boolean)
        : [trimmed];
    }

    return [trimmed];
  }

  return [""];
}

function parseContent(content) {
  if (!content) {
    return {
      tag: "",
      tagline: "",
      subtitle: "",
      fullDesc: "",
      features: "",
      keywords: "",
      accent: "#99b2dd",
      highlights: [""],
    };
  }

  if (typeof content === "object") {
    return {
      tag: content.tag ?? "",
      tagline: content.tagline ?? "",
      subtitle: content.subtitle ?? "",
      fullDesc: content.fullDesc ?? content.contentText ?? content.body ?? content.content ?? "",
      features: content.features ?? "",
      keywords: content.keywords ?? "",
      accent: content.accent ?? "#99b2dd",
      highlights: normalizeHighlights(content.highlights),
    };
  }

  if (typeof content === "string") {
    try {
      const parsed = JSON.parse(content);
      return {
        tag: parsed.tag ?? "",
        tagline: parsed.tagline ?? "",
        subtitle: parsed.subtitle ?? "",
        fullDesc: parsed.fullDesc ?? parsed.contentText ?? parsed.body ?? parsed.content ?? "",
        features: parsed.features ?? "",
        keywords: parsed.keywords ?? "",
        accent: parsed.accent ?? "#99b2dd",
        highlights: normalizeHighlights(parsed.highlights),
      };
    } catch {
      return {
        tag: "",
        tagline: "",
        subtitle: "",
        fullDesc: content,
        features: "",
        keywords: "",
        accent: "#99b2dd",
        highlights: [""],
      };
    }
  }

  return {
    tag: "",
    tagline: "",
    subtitle: "",
    fullDesc: "",
    features: "",
    keywords: "",
    accent: "#99b2dd",
    highlights: [""],
  };
}

function normalizeFormData(initialData) {
  const parsedContent = parseContent(initialData?.content);

  return {
    title: initialData?.title ?? "",
    slug: initialData?.slug ?? "",
    description: initialData?.short_desc ?? initialData?.description ?? "",

    tag: parsedContent.tag ?? "",
    tagline: parsedContent.tagline ?? "",
    subtitle: parsedContent.subtitle ?? "",
    content: parsedContent.fullDesc ?? "",
    features: parsedContent.features ?? "",
    keywords: parsedContent.keywords ?? "",
    accentColor: parsedContent.accent ?? "#99b2dd",

    icon: initialData?.icon ?? "",
    order: initialData?.sort_order ?? initialData?.order ?? 0,
    published:
      typeof initialData?.published === "boolean"
        ? initialData.published
        : initialData?.status === "published" || initialData?.status === "active",

    highlights: normalizeHighlights(parsedContent.highlights),

    metaTitle: initialData?.meta_title ?? initialData?.metaTitle ?? "",
    metaDescription: initialData?.meta_description ?? initialData?.metaDescription ?? "",
  };
}

export default function ServiceForm({ initialData, onSubmit, isSaving }) {
  const isEdit = !!initialData;
  const [form, setForm] = useState(() => normalizeFormData(initialData));

  function set(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function setHL(i, value) {
    setForm((prev) => ({
      ...prev,
      highlights: prev.highlights.map((item, idx) => (idx === i ? value : item)),
    }));
  }

  function addHL() {
    setForm((prev) => ({
      ...prev,
      highlights: [...prev.highlights, ""],
    }));
  }

  function remHL(i) {
    setForm((prev) => ({
      ...prev,
      highlights: prev.highlights.filter((_, idx) => idx !== i),
    }));
  }

  function handleSubmit(e) {
    e.preventDefault();

    const cleanedHighlights = normalizeHighlights(form.highlights)
      .map((h) => String(h || "").trim())
      .filter(Boolean)
      .map((label) => ({ label, detail: "" }));

    const payload = {
      title: form.title,
      slug: form.slug,
      short_desc: form.description,
      icon: form.icon,
      sort_order: Number(form.order || 0),
      status: form.published ? "published" : "draft",
      meta_title: form.metaTitle,
      meta_description: form.metaDescription,
      content: JSON.stringify({
        num: " ",
        tag: form.tag,
        tagline: form.tagline,
        features: form.features,
        keywords: form.keywords,
        accent: form.accentColor,
        subtitle: form.subtitle,
        fullDesc: form.content,
        highlights: cleanedHighlights,
      }),
    };

    onSubmit(payload);
  }

  return (
    <EditorLayout
      onSubmit={handleSubmit}
      publish={
        <>
          <Switch checked={form.published} onChange={(v) => set("published", v)} label={form.published ? "Published" : "Draft"} />
          <SubmitButton saving={isSaving} label={isEdit ? "Update service" : "Create service"} />
        </>
      }
      side={
        <>
          <Card title="Look and order">
          <TextField label="Icon" hint="Emoji or image URL" value={form.icon} onChange={(v) => set("icon", v)} />
          <Field group label="Accent colour">
            <Swatches colors={ACCENT_SWATCHES} value={form.accentColor} onChange={(c) => set("accentColor", c)} />
          </Field>
          <TextField label="Order" type="number" value={form.order} onChange={(v) => set("order", Number(v))} />
          </Card>
          <Card title="Search engines">
            <SeoFields
              title={form.metaTitle}
              description={form.metaDescription}
              onTitle={(v) => set("metaTitle", v)}
              onDescription={(v) => set("metaDescription", v)}
              url={`/services/${form.slug || "service-slug"}`}
              fallbackTitle={form.title}
              fallbackDescription={form.description}
            />
          </Card>
        </>
      }
    >
      <Card title="Basics">
        <FormGrid>
          <TextField full label="Title" value={form.title} onChange={(v) => set("title", v)} required />
          <TextField label="URL slug" value={form.slug} onChange={(v) => set("slug", v)} />
          <TextField label="Tag" value={form.tag} onChange={(v) => set("tag", v)} placeholder="web" />
          <TextField label="Tagline" value={form.tagline} onChange={(v) => set("tagline", v)} />
          <TextField label="Subtitle" value={form.subtitle} onChange={(v) => set("subtitle", v)} />
        </FormGrid>
      </Card>

      <Card title="Description">
        <FormGrid>
          <TextField multiline label="Short description" value={form.description} onChange={(v) => set("description", v)} />
          <TextField label="Features" hint="Separate with commas" value={form.features} onChange={(v) => set("features", v)} />
          <TextField label="Keywords" hint="Separate with commas" value={form.keywords} onChange={(v) => set("keywords", v)} />
          <TextField multiline label="Full description" hint="HTML allowed" rows={10} value={form.content} onChange={(v) => set("content", v)} />
          <Field group full label="Highlights">
            {form.highlights.map((h, i) => (
              <div key={i} className="dm-repeat">
                <Input
                  aria-label={`Highlight ${i + 1}`}
                  placeholder={`Highlight ${i + 1}`}
                  value={typeof h === "string" ? h : normalizeHighlightItem(h)}
                  onChange={(e) => setHL(i, e.target.value)}
                />
                {form.highlights.length > 1 && <IconButton label={`Remove highlight ${i + 1}`} icon={X} onClick={() => remHL(i)} />}
              </div>
            ))}
            <div><Button size="sm" icon={Plus} onClick={addHL}>Add highlight</Button></div>
          </Field>
        </FormGrid>
      </Card>
    </EditorLayout>
  );
}
