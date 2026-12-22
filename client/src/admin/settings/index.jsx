// src/admin/settings/index.jsx
import { useState } from "react";
import { adminApi } from "../../lib/api";
import { useFeedback } from "../../panel/context";
import { mediaUrl } from "../../panel/format";
import { useAsync } from "../../panel/hooks";
import FormPage from "../../panel/FormPage";
import { Card, Field, FileInput, FormGrid, SaveBar, SideTabs, TextField } from "../../panel/ui";

const TABS = [["general", "General"], ["contact", "Contact"], ["brand", "Brand"], ["social", "Social links"], ["footer", "Footer"]];

// settings key, server media key, label
const MEDIA = [
  ["logoUrl", "logo", "Logo"],
  ["faviconUrl", "favicon", "Favicon"],
  ["defaultSocialImage", "default_social_image", "Default social image"],
];

const DEFAULT_SETTINGS = {
  siteName: "",
  siteTagline: "",
  companyDescription: "",

  email: "",
  phone: "",
  whatsapp: "",
  address: "",

  facebookUrl: "",
  linkedinUrl: "",
  instagramUrl: "",
  twitterUrl: "",
  youtubeUrl: "",

  copyrightText: "",
  footerDescription: "",

  logoUrl: "",
  faviconUrl: "",
  defaultSocialImage: "",
};

function normalizeSettings(payload = {}) {
  const settings = payload.settings || {};
  const media = payload.media || {};

  return {
    ...DEFAULT_SETTINGS,

    siteName: settings.siteName || "",
    siteTagline: settings.siteTagline || "",
    companyDescription: settings.companyDescription || "",

    email: settings.email || "",
    phone: settings.phone || "",
    whatsapp: settings.whatsapp || "",
    address: settings.address || "",

    facebookUrl: settings.facebookUrl || "",
    linkedinUrl: settings.linkedinUrl || "",
    instagramUrl: settings.instagramUrl || "",
    twitterUrl: settings.twitterUrl || "",
    youtubeUrl: settings.youtubeUrl || "",

    copyrightText: settings.copyrightText || "",
    footerDescription: settings.footerDescription || "",

    logoUrl: media.logo?.filePath || "",
    faviconUrl: media.favicon?.filePath || "",
    defaultSocialImage: media.defaultSocialImage?.filePath || "",
  };
}

export default function SiteSettingsPage() {
  const { data, loading, error } = useAsync(async () => {
    const res = await adminApi.getSettings();
    return normalizeSettings(res?.data ?? res ?? {});
  });

  return (
    <FormPage title="Settings" loading={loading} error={error} missing={!data && "Settings unavailable"}>
      {data && <SettingsForm initial={data} />}
    </FormPage>
  );
}

function SettingsForm({ initial }) {
  const { toast } = useFeedback();
  const [tab, setTab] = useState("general");
  const [settings, setSettings] = useState(initial);
  const [files, setFiles] = useState({}); // settings key -> { file, preview }
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);

  const bind = (key) => ({
    value: settings[key],
    onChange: (value) => {
      setSettings((prev) => ({ ...prev, [key]: value }));
      setDirty(true);
    },
  });

  function pickFile(key, file) {
    setFiles((prev) => ({ ...prev, [key]: { file, preview: URL.createObjectURL(file) } }));
    setDirty(true);
  }

  async function handleSave() {
    try {
      setSaving(true);

      const uploaded = {};
      for (const [key, mediaKey] of MEDIA) {
        if (!files[key]) continue;
        const fd = new FormData();
        fd.append("file", files[key].file);
        fd.append("mediaKey", mediaKey);
        const res = await adminApi.uploadMedia(fd);
        const path = (res?.data ?? res)?.filePath;
        if (path) uploaded[key] = path;
      }

      const payload = {
        siteName: settings.siteName,
        siteTagline: settings.siteTagline,
        companyDescription: settings.companyDescription,

        email: settings.email,
        phone: settings.phone,
        whatsapp: settings.whatsapp,
        address: settings.address,

        facebookUrl: settings.facebookUrl,
        linkedinUrl: settings.linkedinUrl,
        instagramUrl: settings.instagramUrl,
        twitterUrl: settings.twitterUrl,
        youtubeUrl: settings.youtubeUrl,

        copyrightText: settings.copyrightText,
        footerDescription: settings.footerDescription,
      };

      await adminApi.updateSettings(payload);
      setSettings((prev) => ({ ...prev, ...payload, ...uploaded }));
      setFiles({});
      setDirty(false);
      toast.success("Settings saved.");
    } catch (err) {
      console.error(err);
      toast.error(err?.message || "Failed to save settings.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <SideTabs tabs={TABS} value={tab} onChange={setTab}>
      {tab === "general" && (
        <Card>
          <TextField label="Site name" {...bind("siteName")} />
          <TextField label="Tagline" {...bind("siteTagline")} />
          <TextField multiline label="Company description" {...bind("companyDescription")} />
        </Card>
      )}
      {tab === "contact" && (
        <Card>
          <FormGrid>
            <TextField label="Email" type="email" {...bind("email")} />
            <TextField label="Phone" {...bind("phone")} />
            <TextField full label="WhatsApp link" {...bind("whatsapp")} placeholder="https://wa.me/" />
            <TextField multiline label="Address" {...bind("address")} />
          </FormGrid>
        </Card>
      )}
      {tab === "brand" && (
        <Card>
          {MEDIA.map(([key, , label]) => {
            const preview = files[key]?.preview || mediaUrl(settings[key]);
            return (
              <Field key={key} group label={label}>
                <FileInput accept="image/*" preview={preview} fileName={files[key]?.file.name} label={preview ? "Replace image" : "Choose image"} onFile={(file) => pickFile(key, file)} />
              </Field>
            );
          })}
        </Card>
      )}
      {tab === "social" && (
        <Card>
          <TextField label="Facebook" {...bind("facebookUrl")} placeholder="https://facebook.com/" />
          <TextField label="LinkedIn" {...bind("linkedinUrl")} placeholder="https://linkedin.com/" />
          <TextField label="Instagram" {...bind("instagramUrl")} placeholder="https://instagram.com/" />
          <TextField label="X / Twitter" {...bind("twitterUrl")} placeholder="https://x.com/" />
          <TextField label="YouTube" {...bind("youtubeUrl")} placeholder="https://youtube.com/" />
        </Card>
      )}
      {tab === "footer" && (
        <Card>
          <TextField multiline label="Copyright text" {...bind("copyrightText")} />
          <TextField multiline label="Footer description" {...bind("footerDescription")} />
        </Card>
      )}

      <SaveBar saving={saving} onSave={handleSave} label="Save settings" status={dirty ? "Unsaved changes" : ""} />
    </SideTabs>
  );
}
