import { useState } from "react";
import { useOutletContext } from "react-router-dom";
import { internApi } from "../../lib/api";
import { useFeedback } from "../../panel/context";
import { API_BASE } from "../../panel/format";
import { Card, Field, FileInput, FormGrid, PageHeader, SideTabs, SubmitButton, TextField } from "../../panel/ui";

const YEAR = { type: "number", min: 1950, max: 2100 };
const PERCENT = { type: "number", min: 0, max: 100, step: "0.01" };

const SECTIONS = [
  ["Personal and course", [
    ["mobile", "Mobile number", { type: "tel" }],
    ["college", "College"],
    ["course", "Course"],
    ["specialization", "Specialization"],
  ]],
  ["10th", [
    ["tenth_school", "School"],
    ["tenth_board", "Board"],
    ["tenth_passing_year", "Passing year", YEAR],
    ["tenth_percentage", "Percentage", PERCENT],
  ]],
  ["12th", [
    ["twelfth_school", "School"],
    ["twelfth_board", "Board"],
    ["twelfth_passing_year", "Passing year", YEAR],
    ["twelfth_percentage", "Percentage", PERCENT],
  ]],
  ["College record", [
    ["college_university", "University"],
    ["college_start_year", "Start year", YEAR],
    ["college_passing_year", "Passing year", YEAR],
    ["college_percentage", "Percentage", PERCENT],
  ]],
];

// field, label, accepted types, private document kind
const DOCUMENTS = [
  ["resume", "Latest resume", ".pdf,.doc,.docx"],
  ["aadhaar_card_document", "Aadhaar card PDF", ".pdf,application/pdf", "aadhaar"],
  ["cancelled_cheque_document", "Cancelled cheque PDF", ".pdf,application/pdf", "cancelled_cheque"],
];

// 16 education fields, 3 documents and 4 bank fields.
const REQUIRED_COUNT = 23;

const STEPS = [
  ...SECTIONS.map(([title, fields]) => ({ title, fields, keys: fields.map(([key]) => key) })),
  { title: "Documents", keys: DOCUMENTS.map(([field]) => field) },
  { title: "Bank account", keys: ["bank_account_holder_name", "bank_name", "bank_ifsc_code", "bank_account_number_encrypted"] },
];

/** First step that still needs something. */
const firstOpenStep = (missing) => (STEPS.find((item) => item.keys.some((key) => missing.includes(key))) || STEPS[0]).title;

const toForm = (profile) => ({ ...profile, bank_account_number: "", bank_account_number_confirm: "" });

export default function InternProfilePage() {
  const { data, setData } = useOutletContext();
  const { toast } = useFeedback();
  const [profile, setProfile] = useState(() => toForm(data.profile));
  const [step, setStep] = useState(() => firstOpenStep(data.profileCompletion?.missing || []));
  const [uploading, setUploading] = useState("");
  const [pending, setPending] = useState({}); // files uploaded but not yet saved
  const [saving, setSaving] = useState(false);

  const missing = data.profileCompletion?.missing || [];
  const complete = Boolean(data.profileCompletion?.complete);
  const masked = data.profile?.bank_account_masked;
  const set = (key, value) => setProfile((prev) => ({ ...prev, [key]: value }));
  const isMissing = (key) => missing.includes(key) && !profile[key];

  async function upload(file, field, isPrivate) {
    const form = new FormData();
    form.append("file", file);
    setUploading(field);
    try {
      const result = isPrivate ? await internApi.uploadPrivateDocument(form) : await internApi.uploadFile(form);
      set(field, isPrivate ? result.document_key : result.url);
      setPending((prev) => ({ ...prev, [field]: file.name }));
      toast.success("File uploaded. Save your profile to attach it.");
    } catch (err) {
      toast.error(err?.message || "Upload failed.");
    } finally {
      setUploading("");
    }
  }

  async function save(event) {
    event.preventDefault();
    if (profile.bank_account_number && profile.bank_account_number !== profile.bank_account_number_confirm) {
      setStep("Bank account");
      toast.error("Account numbers do not match.");
      return;
    }
    const payload = { ...profile };
    delete payload.bank_account_number_confirm;

    setSaving(true);
    try {
      await internApi.updateProfile(payload);
      const next = await internApi.getDashboard();
      setData(next);
      setProfile(toForm(next.profile));
      setPending({});
      if (!last) setStep(STEPS[index + 1].title);
      toast.success(next.profileCompletion.complete ? "Profile complete. The portal is unlocked." : "Profile saved. Some required fields are still missing.");
    } catch (err) {
      toast.error(err?.message || "Unable to save profile.");
    } finally {
      setSaving(false);
    }
  }

  const input = ([key, label, props]) => (
    <TextField key={key} label={label} required invalid={isMissing(key)} value={profile[key] || ""} onChange={(value) => set(key, value)} {...props} />
  );

  const steps = STEPS.map((item) => ({ ...item, left: item.keys.filter((key) => missing.includes(key)).length }));
  const index = steps.findIndex((item) => item.title === step);
  const last = index === steps.length - 1;

  return (
    <div className="dm-stack">
      <PageHeader
        title="Your profile"
        description={complete ? "Everything is filled in. You can still change it." : "Finish every step to unlock the portal."}
        figures={[{ label: "Complete", value: `${Math.max(0, Math.round((1 - missing.length / REQUIRED_COUNT) * 100))}%` }, { label: missing.length === 1 ? "Field left" : "Fields left", value: missing.length }]}
      />
      <SideTabs tabs={steps.map((item, i) => [item.title, item.title, item.left ? i + 1 : "✓", item.left ? "" : "is-green"])} value={step} onChange={setStep}>
        {/* Each step saves on its own; edits in other steps are kept and sent along. */}
        <form key={step} className="dm-form" onSubmit={save}>
          <Card title={step} description={steps[index].left ? `${steps[index].left} left in this step` : undefined}>
            {steps[index].fields && <FormGrid>{steps[index].fields.map(input)}</FormGrid>}
            {step === "Documents" && (
              <>
                {DOCUMENTS.map(([field, label, accept, kind]) => (
                  <Field key={field} group required label={label} invalid={isMissing(field)}>
                    <FileInput
                      accept={accept}
                      required={!profile[field]}
                      busy={uploading === field}
                      label={profile[field] ? "Replace file" : "Choose file"}
                      fileName={pending[field] ? `${pending[field]} (not saved yet)` : profile[field] ? "Uploaded" : ""}
                      onFile={(file) => upload(file, field, Boolean(kind))}
                    />
                    {kind && data.profile?.[field] && (
                      <a className="dm-link" href={`${API_BASE}/api/intern/profile/private-document/${kind}`} target="_blank" rel="noreferrer">View saved PDF</a>
                    )}
                  </Field>
                ))}
              </>
            )}
            {step === "Bank account" && (
              <FormGrid>
                {input(["bank_account_holder_name", "Account holder name"])}
                {input(["bank_name", "Bank name"])}
                <TextField full label="IFSC code" required maxLength={11} invalid={isMissing("bank_ifsc_code")} value={profile.bank_ifsc_code || ""} onChange={(v) => set("bank_ifsc_code", v.toUpperCase())} />
                <TextField
                  label="Account number"
                  hint={masked ? "Blank keeps the saved one" : ""}
                  type="password"
                  autoComplete="off"
                  required={!masked}
                  invalid={missing.includes("bank_account_number_encrypted") && !profile.bank_account_number}
                  placeholder={masked || ""}
                  value={profile.bank_account_number}
                  onChange={(v) => set("bank_account_number", v)}
                />
                <TextField label="Repeat account number" type="password" autoComplete="off" required={!masked || Boolean(profile.bank_account_number)} value={profile.bank_account_number_confirm} onChange={(v) => set("bank_account_number_confirm", v)} />
              </FormGrid>
            )}
          </Card>
          <div className="dm-savebar">
            <SubmitButton saving={saving} disabled={Boolean(uploading)} label={last ? "Save profile" : "Save and continue"} />
          </div>
        </form>
      </SideTabs>
    </div>
  );
}
