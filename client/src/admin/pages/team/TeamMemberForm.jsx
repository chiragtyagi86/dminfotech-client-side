// src/admin/pages/team/TeamMemberForm.jsx
import { useState } from "react";
import { useFeedback } from "../../../panel/context";
import { mediaUrl } from "../../../panel/format";
import { Button, Card, Field, FileInput, FormGrid, SubmitButton, TextField } from "../../../panel/ui";

const FIELDS = ["name", "position", "bio", "shortDesc", "email", "phone", "linkedinUrl", "twitterUrl", "websiteUrl", "resumeUrl"];

export default function TeamMemberForm({ initialData, onSubmit, onCancel, isEdit = false }) {
  const { toast } = useFeedback();
  const [formData, setFormData] = useState(() => Object.fromEntries(FIELDS.map((key) => [key, initialData?.[key] || ""])));
  const [photo, setPhoto] = useState({ file: null, preview: mediaUrl(initialData?.photoUrl) });
  const [signature, setSignature] = useState({ file: null, preview: mediaUrl(initialData?.signature) });
  const [submitting, setSubmitting] = useState(false);

  const bind = (key) => ({
    value: formData[key],
    onChange: (value) => setFormData((prev) => ({ ...prev, [key]: value })),
  });
  const pick = (setter) => (file) => setter({ file, preview: URL.createObjectURL(file) });

  async function handleSubmit(e) {
    e.preventDefault();
    const name = formData.name.trim();
    const position = formData.position.trim();
    if (!name || !position) {
      toast.error("Name and position are required.");
      return;
    }

    setSubmitting(true);
    await onSubmit({ ...formData, name, position }, photo.file || undefined, signature.file || undefined);
    setSubmitting(false);
  }

  return (
    <form className="dm-form" onSubmit={handleSubmit}>
      <Card title="Profile">
        <FormGrid>
          <TextField label="Name" required {...bind("name")} />
          <TextField label="Position" required {...bind("position")} />
          <TextField full label="Short description" {...bind("shortDesc")} placeholder="One line shown under the name" />
          <TextField multiline label="Biography" rows={6} {...bind("bio")} />
          <Field group full label="Photo">
            <FileInput
              accept="image/*"
              preview={photo.preview}
              fileName={photo.file?.name}
              label={photo.preview ? "Replace photo" : "Choose photo"}
              onFile={pick(setPhoto)}
              onClear={photo.file ? () => setPhoto({ file: null, preview: mediaUrl(initialData?.photoUrl) }) : undefined}
            />
          </Field>
        </FormGrid>
      </Card>

      <Card title="Contact and links">
        <FormGrid>
          <TextField label="Email" type="email" {...bind("email")} />
          <TextField label="Phone" type="tel" {...bind("phone")} />
          <TextField label="LinkedIn URL" type="url" {...bind("linkedinUrl")} placeholder="https://linkedin.com/in/" />
          <TextField label="X / Twitter URL" type="url" {...bind("twitterUrl")} placeholder="https://x.com/" />
          <TextField label="Website" type="url" {...bind("websiteUrl")} placeholder="https://" />
          <TextField label="Resume URL" type="url" {...bind("resumeUrl")} placeholder="https://" />
          <Field group full label="Signature image">
            <FileInput
              accept="image/*"
              preview={signature.preview}
              fileName={signature.file?.name}
              label={signature.preview ? "Replace signature" : "Choose signature"}
              onFile={pick(setSignature)}
              onClear={signature.file ? () => setSignature({ file: null, preview: mediaUrl(initialData?.signature) }) : undefined}
            />
          </Field>
        </FormGrid>
      </Card>

      <div className="dm-savebar">
        <Button onClick={onCancel} disabled={submitting}>Cancel</Button>
        <SubmitButton saving={submitting} label={isEdit ? "Update member" : "Add member"} />
      </div>
    </form>
  );
}
