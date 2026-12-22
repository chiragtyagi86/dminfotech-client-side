// src/admin/pages/testimonials/TestimonialForm.jsx
import { useState } from "react";
import { Star } from "lucide-react";
import { useFeedback } from "../../../panel/context";
import { mediaUrl } from "../../../panel/format";
import { Button, Card, Field, FileInput, FormGrid, Notice, SubmitButton, Switch, TextField } from "../../../panel/ui";

function normalizeInitialData(initialData) {
  if (!initialData) {
    return {
      clientName: "",
      clientCompany: "",
      clientRole: "",
      quote: "",
      rating: 5,
      shortHighlight: "",
      featured: false,
    };
  }

  return {
    clientName: initialData.clientName || initialData.client_name || "",
    clientCompany: initialData.clientCompany || initialData.client_company || "",
    clientRole: initialData.clientRole || initialData.client_role || "",
    quote: initialData.quote || "",
    rating: Number(initialData.rating || 5),
    shortHighlight: initialData.shortHighlight || initialData.short_highlight || "",
    featured: Boolean(initialData.featured),
  };
}

export default function TestimonialForm({ initialData, onSubmit, onCancel, isEdit = false }) {
  const { toast } = useFeedback();
  const [formData, setFormData] = useState(() => normalizeInitialData(initialData));
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(() => mediaUrl(initialData?.clientPhoto));
  const [submitting, setSubmitting] = useState(false);

  const set = (key, value) => setFormData((prev) => ({ ...prev, [key]: value }));

  async function handleSubmit(e) {
    e.preventDefault();
    if (!formData.clientName.trim() || !formData.quote.trim()) {
      toast.error("Client name and quote are required.");
      return;
    }
    setSubmitting(true);
    await onSubmit(formData, photoFile || undefined);
    setSubmitting(false);
  }

  return (
    <form className="dm-form" onSubmit={handleSubmit}>
      <Card title="Client">
        <FormGrid>
          <TextField label="Name" value={formData.clientName} onChange={(v) => set("clientName", v)} required />
          <TextField label="Company" value={formData.clientCompany} onChange={(v) => set("clientCompany", v)} />
          <TextField full label="Job title" value={formData.clientRole} onChange={(v) => set("clientRole", v)} />
          <Field group full label="Photo">
            {isEdit ? (
              <FileInput
                accept="image/*"
                preview={photoPreview}
                fileName={photoFile?.name}
                label={photoPreview ? "Replace photo" : "Choose photo"}
                onFile={(file) => { setPhotoFile(file); setPhotoPreview(URL.createObjectURL(file)); }}
              />
            ) : (
              <Notice>Save the testimonial first, then edit it to add a photo.</Notice>
            )}
          </Field>
        </FormGrid>
      </Card>

      <Card title="Testimonial">
        <TextField multiline label="Quote" rows={5} value={formData.quote} onChange={(v) => set("quote", v)} required />
        <FormGrid>
          <Field group label="Rating">
            <div className="dm-stars">
              {[1, 2, 3, 4, 5].map((n) => (
                <button key={n} type="button" aria-label={`${n} star${n > 1 ? "s" : ""}`} aria-pressed={n === formData.rating} onClick={() => set("rating", n)}>
                  <Star size={22} className={n <= formData.rating ? "is-on" : ""} />
                </button>
              ))}
            </div>
          </Field>
          <TextField label="Key highlight" value={formData.shortHighlight} onChange={(v) => set("shortHighlight", v)} />
        </FormGrid>
        <Switch checked={formData.featured} onChange={(v) => set("featured", v)} label="Feature on the home page" />
      </Card>

      <div className="dm-savebar">
        <Button onClick={onCancel} disabled={submitting}>Cancel</Button>
        <SubmitButton saving={submitting} label={isEdit ? "Update testimonial" : "Add testimonial"} />
      </div>
    </form>
  );
}
