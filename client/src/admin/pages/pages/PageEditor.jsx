// src/admin/pages/pages/PageEditor.jsx
import { useState } from "react";
import { useParams } from "react-router-dom";
import { Plus, Trash2 } from "lucide-react";
import { adminApi } from "../../../lib/api";
import { useFeedback } from "../../../panel/context";
import { mediaUrl } from "../../../panel/format";
import { useAsync } from "../../../panel/hooks";
import FormPage from "../../../panel/FormPage";
import { Button, Card, EditorLayout, EmptyState, FormGrid, SelectField, SeoFields, SubmitButton, TextField } from "../../../panel/ui";

const SECTION_TYPES = [["text", "Text"], ["image", "Image"], ["two-column", "Text and image"]];

function initialContent(page) {
  if (!page.content || Object.keys(page.content).length === 0) {
    return {
      heroHeadline: "", heroSubheading: "", heroImage: "",
      sections: [], ctaText: "Get Started", ctaLink: "/contact",
      seoTitle: page.title, seoDescription: page.description || "",
    };
  }
  // Older two-column sections kept their image URL in `content`.
  const sections = (page.content.sections || []).map((s) => {
    if (s.type === "two-column" && !s.imageUrl && /^https?:\/\/|^\//.test(s.content?.trim() || "")) {
      return { ...s, imageUrl: s.content, content: "" };
    }
    return s;
  });
  return { ...page.content, sections };
}

export default function PageEditor() {
  const { slug } = useParams();
  const { data: page, loading, error } = useAsync(async () => {
    const json = await adminApi.getPage(slug);
    return json.data ?? json;
  }, slug);

  return (
    <FormPage
      back={{ to: "/admin/pages", label: "Pages" }}
      title={page?.title || "Edit page"}
      badge={`/${slug}`}
      loading={loading}
      error={error}
      missing={!page && "Page not found"}
    >
      {page && <Editor key={slug} slug={slug} page={page} />}
    </FormPage>
  );
}

function ImageField({ label, value, onChange, alt }) {
  return (
    <TextField full label={label} value={value} onChange={onChange} placeholder="https:// or /images/photo.jpg">
      {value && <img className="dm-img-preview" src={mediaUrl(value)} alt={alt} />}
    </TextField>
  );
}

function Editor({ slug, page }) {
  const { toast } = useFeedback();
  const [content, setContent] = useState(() => initialContent(page));
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const sections = content.sections || [];

  function set(key, value) {
    setContent((c) => ({ ...c, [key]: value }));
    setDirty(true);
  }
  const bind = (key) => ({ value: content[key], onChange: (value) => set(key, value) });

  const addSection = () =>
    set("sections", [...sections, { id: Date.now().toString(), title: "New Section", content: "", imageUrl: "", type: "text" }]);
  const updateSection = (id, field, value) => set("sections", sections.map((s) => (s.id === id ? { ...s, [field]: value } : s)));
  const removeSection = (id) => set("sections", sections.filter((s) => s.id !== id));

  async function save() {
    try {
      setSaving(true);
      await adminApi.updatePage(slug, { title: page.title, description: page.description, content });
      setDirty(false);
      toast.success("Page saved.");
    } catch (err) {
      toast.error(err?.message || "Failed to save page.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <EditorLayout
      publish={<><span role="status">{dirty ? "Unsaved changes" : "No unsaved changes"}</span><SubmitButton type="button" saving={saving} onClick={save} label="Save changes" /></>}
      side={
          <Card title="Search engines">
            <SeoFields
              title={content.seoTitle}
              description={content.seoDescription}
              onTitle={(v) => set("seoTitle", v)}
              onDescription={(v) => set("seoDescription", v)}
              url={`/${slug}`}
              fallbackTitle={page.title}
              fallbackDescription={page.description}
            />
          </Card>
      }
    >
      <Card title="Hero">
        <FormGrid>
          <TextField full label="Headline" {...bind("heroHeadline")} />
          <TextField multiline label="Subheading" {...bind("heroSubheading")} />
          <ImageField label="Hero image URL" alt="Hero preview" {...bind("heroImage")} />
          <TextField label="Button text" {...bind("ctaText")} />
          <TextField label="Button link" {...bind("ctaLink")} placeholder="/contact" />
        </FormGrid>
      </Card>

      <Card title="Content sections" actions={<Button size="sm" icon={Plus} onClick={addSection}>Add section</Button>}>
        {!sections.length && <EmptyState title="No sections yet">Add one to build out the page.</EmptyState>}
        {sections.map((section, index) => (
          <Card
            key={section.id}
            title={`Section ${index + 1}`}
            actions={<Button size="sm" variant="danger-soft" icon={Trash2} onClick={() => removeSection(section.id)}>Remove</Button>}
          >
            <FormGrid>
              <TextField label="Title" value={section.title} onChange={(v) => updateSection(section.id, "title", v)} />
              <SelectField label="Layout" options={SECTION_TYPES} value={section.type} onChange={(v) => updateSection(section.id, "type", v)} />
              {section.type === "image" ? (
                <ImageField label="Image URL" alt={section.title} value={section.content} onChange={(v) => updateSection(section.id, "content", v)} />
              ) : (
                <TextField multiline rows={6} label="Text" value={section.content} onChange={(v) => updateSection(section.id, "content", v)} />
              )}
              {section.type === "two-column" && (
                <ImageField label="Image URL" alt={section.title} value={section.imageUrl} onChange={(v) => updateSection(section.id, "imageUrl", v)} />
              )}
            </FormGrid>
          </Card>
        ))}
      </Card>
    </EditorLayout>
  );
}
