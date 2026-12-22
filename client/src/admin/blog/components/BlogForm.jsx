// src/admin/blog/components/BlogForm.jsx
import { useState } from "react";
import { api } from "../../../lib/api";
import { mediaUrl } from "../../../panel/format";
import { useAsync } from "../../../panel/hooks";
import { Card, Field, FileInput, SelectField, EditorLayout, SeoFields, SubmitButton, Switch, TextField } from "../../../panel/ui";

function slugify(str) {
  return str
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function normalizeFormData(initialData) {
  if (!initialData)
    return {
      title: "",
      slug: "",
      excerpt: "",
      content: "",
      category: "",
      tags: "",
      featuredImage: "",
      published: false,
      metaTitle: "",
      metaDescription: "",
    };

  let tags = initialData.tags ?? initialData.tag ?? "";
  if (Array.isArray(tags)) tags = tags.join(", ");

  return {
    title: initialData.title ?? "",
    slug: initialData.slug ?? "",
    excerpt: initialData.excerpt ?? initialData.short_desc ?? "",
    content: initialData.content ?? initialData.body ?? "",
    category:
      initialData.category_id ??
      initialData.category?.id ??
      initialData.category ??
      "",
    tags,
    featuredImage:
      initialData.featuredImage ??
      initialData.featured_image ??
      initialData.cover_image ??
      initialData.image ??
      "",
    published:
      typeof initialData.published === "boolean"
        ? initialData.published
        : initialData.status === "published" || initialData.status === "active",
    metaTitle: initialData.metaTitle ?? initialData.meta_title ?? "",
    metaDescription:
      initialData.metaDescription ?? initialData.meta_description ?? "",
  };
}

export default function BlogForm({ initialData, onSubmit, isSaving }) {
  const isEdit = !!initialData;

  const [form, setForm] = useState(() => normalizeFormData(initialData));
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(() => mediaUrl(form.featuredImage));
  const [slugManual, setSlugManual] = useState(isEdit);

  const { data: categories = [] } = useAsync(async () => {
    const res = await api.getCategories();
    return Array.isArray(res) ? res : res?.data || [];
  });

  function set(key, val) {
    setForm((f) => ({ ...f, [key]: val }));
  }

  function setTitle(title) {
    setForm((f) => ({ ...f, title, slug: slugManual ? f.slug : slugify(title) }));
  }

  function handleImage(file) {
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  }

  function handleSubmit(e) {
    e.preventDefault();

    const tagsArray = form.tags
      ? form.tags
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean)
      : [];

    const payload = {
      title: form.title,
      slug: form.slug,
      excerpt: form.excerpt,
      content: form.content,
      category_id: form.category || null,
      tags: tagsArray,
      cover_image: form.featuredImage,
      featured_image: form.featuredImage,
      status: form.published ? "published" : "draft",
      published: form.published,
      meta_title: form.metaTitle,
      meta_description: form.metaDescription,
    };

    if (imageFile) payload._imageFile = imageFile;

    onSubmit(payload);
  }

  return (
    <EditorLayout
      onSubmit={handleSubmit}
      publish={
        <>
          <Switch checked={form.published} onChange={(v) => set("published", v)} label={form.published ? "Published" : "Draft"} />
          <SubmitButton saving={isSaving} label={isEdit ? "Update post" : "Create post"} />
        </>
      }
      side={
        <>
          <Card title="Details">
          <TextField label="URL slug" hint={`/blog/${form.slug || "…"}`} value={form.slug} onChange={(v) => { setSlugManual(true); set("slug", v); }} />
          <SelectField label="Category" placeholder="No category" value={form.category} onChange={(v) => set("category", v)} options={categories.map((c) => [c.id, c.name])} />
          <TextField label="Tags" hint="Separate with commas" value={form.tags} onChange={(v) => set("tags", v)} placeholder="web, design" />
          <Field group label="Cover image">
            <FileInput
              accept="image/*"
              onFile={handleImage}
              preview={imagePreview}
              fileName={imageFile?.name || form.featuredImage.split("/").pop()}
              label={imagePreview ? "Replace image" : "Choose image"}
            />
          </Field>
          </Card>
          <Card title="Search engines">
            <SeoFields
              title={form.metaTitle}
              description={form.metaDescription}
              onTitle={(v) => set("metaTitle", v)}
              onDescription={(v) => set("metaDescription", v)}
              url={`/blog/${form.slug || "post-slug"}`}
              fallbackTitle={form.title}
              fallbackDescription={form.excerpt}
            />
          </Card>
        </>
      }
    >
      <Card>
          <TextField full label="Title" value={form.title} onChange={setTitle} required />
          <TextField multiline label="Excerpt" value={form.excerpt} onChange={(v) => set("excerpt", v)} />
          <TextField multiline label="Content" hint="Markdown or HTML" className="is-editor" value={form.content} onChange={(v) => set("content", v)} />
      </Card>
    </EditorLayout>
  );
}
