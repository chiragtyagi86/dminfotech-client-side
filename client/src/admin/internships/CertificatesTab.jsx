import { useState } from "react";
import { Award, Download } from "lucide-react";
import { adminApi } from "../../lib/api";
import { useFeedback } from "../../panel/context";
import { API_BASE, mediaUrl } from "../../panel/format";
import { paginate, useFilters, usePager, useView } from "../../panel/hooks";
import {
  Button, ButtonLink, Card, Cell, DataTable, EmptyState, Field, FileInput, FilterBar, FormGrid, PageHeader, Pagination,
  PanelLoading, StatusPill, SubmitButton, TextField, ViewSwitch,
} from "../../panel/ui";

export default function CertificatesTab({ data, loading, firstLoad, error, reload, saving, run }) {
  const { prompt } = useFeedback();
  const [view, setView] = useView("certificates", ["cards", "table"]);
  const issuedTo = (intern) => data.certificates.find((item) => item.intern_id === intern.id && item.status === "Issued");

  const filters = useFilters(data.interns, {
    search: (row) => `${row.full_name} ${row.intern_id || ""}`,
    selects: [
      { key: "status", label: "All statuses", get: (row) => row.status },
      { key: "issued", label: "Issued or not", get: (row) => (issuedTo(row) ? "Issued" : "Not issued"), options: ["Issued", "Not issued"] },
    ],
  });

  async function revoke(certificate, intern) {
    const reason = await prompt({
      title: "Revoke this certificate?",
      body: `${intern.full_name} will no longer be able to download it.`,
      label: "Reason",
      confirmLabel: "Revoke certificate",
      danger: true,
    });
    if (reason === null) return;
    run(() => adminApi.revokeInternCertificate(certificate.id, reason), "Certificate revoked.", "Unable to revoke certificate.");
  }

  const pager = usePager(filters.key, 12);
  const { rows, pagination } = paginate(filters.rows, pager);
  const issued = data.certificates.filter((item) => item.status === "Issued").length;
  const waiting = data.interns.filter((intern) => intern.status === "Completed" && !issuedTo(intern)).length;

  function actions(intern) {
    const certificate = issuedTo(intern);
    if (certificate) {
      return (
        <>
          <ButtonLink size="sm" icon={Download} href={`${API_BASE}/api/admin/internships/certificates/${certificate.id}/download`}>Download</ButtonLink>
          <Button size="sm" variant="danger-soft" disabled={saving} onClick={() => revoke(certificate, intern)}>Revoke</Button>
        </>
      );
    }
    if (intern.status !== "Completed") return <span className="dm-muted">Available once completed</span>;
    return (
      <Button size="sm" variant="primary" icon={Award} disabled={saving} onClick={() => run(() => adminApi.issueInternCertificate(intern.id), "Certificate issued.", "Unable to issue certificate.")}>Issue</Button>
    );
  }

  const columns = [
    { key: "name", header: "Intern", render: (intern) => <Cell title={intern.full_name} sub={intern.role} /> },
    { key: "status", header: "Internship", render: (intern) => <StatusPill status={intern.status} /> },
    { key: "certificate", header: "Certificate", render: (intern) => (issuedTo(intern) ? <StatusPill status="Issued" /> : <span className="dm-muted">Not issued</span>) },
    { key: "actions", header: <span className="dm-sr">Actions</span>, className: "is-actions", render: (intern) => <div className="dm-row">{actions(intern)}</div> },
  ];

  return (
    <>
      <PageHeader title="Certificates" description="Issue one when an internship is completed." loading={firstLoad} figures={[{ label: "Issued", value: issued }, { label: "Ready to issue", value: waiting }]} />
      <FilterBar {...filters.bar} placeholder="Search intern"><ViewSwitch views={["cards", "table"]} value={view} onChange={setView} /></FilterBar>
      {view === "table" || error ? (
        <Card flush>
          <DataTable columns={columns} rows={filters.rows} pageKey={filters.key} loading={loading} error={error} onRetry={reload} empty={filters.active ? { title: "Nothing matches", body: "Try another search or filter." } : { title: "No interns yet" }} />
        </Card>
      ) : firstLoad ? (
        <PanelLoading />
      ) : !rows.length ? (
        <Card><EmptyState title={filters.active ? "Nothing matches" : "No interns yet"} /></Card>
      ) : (
        <>
          <div className="dm-certs">
            {rows.map((intern) => (
              <article key={intern.id} className={`dm-cert ${issuedTo(intern) ? "is-issued" : ""}`}>
                <small className="dm-muted">{issuedTo(intern) ? "Certificate issued" : `Internship: ${intern.status}`}</small>
                <h3>{intern.full_name}</h3>
                <p>{intern.role || "No role set"}</p>
                <div className="dm-row">{actions(intern)}</div>
              </article>
            ))}
          </div>
          <Pagination {...pagination} sizes={[12, 24, 48]} />
        </>
      )}
      {!error && (
        <Card title="Signature" description="Printed on every certificate.">
          {firstLoad ? <PanelLoading /> : <SignatureForm initial={data.certificateSettings} saving={saving} run={run} />}
        </Card>
      )}
    </>
  );
}

function SignatureForm({ initial, saving, run }) {
  const { toast } = useFeedback();
  const [form, setForm] = useState({ signature_image: "", signer_name: "", signer_designation: "", ...initial });
  const [uploading, setUploading] = useState(false);
  const set = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  async function upload(file) {
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("mediaKey", "intern_certificate_signature");
      const result = await adminApi.uploadMedia(fd);
      set("signature_image", result.filePath);
    } catch (err) {
      toast.error(err?.message || "Unable to upload signature.");
    } finally {
      setUploading(false);
    }
  }

  function handleSubmit(event) {
    event.preventDefault();
    run(() => adminApi.updateInternCertificateSettings(form), "Signature saved.", "Unable to save certificate settings.");
  }

  return (
    <form className="dm-form" onSubmit={handleSubmit}>
      <FormGrid>
        <TextField label="Signer name" required value={form.signer_name} onChange={(v) => set("signer_name", v)} />
        <TextField label="Signer designation" value={form.signer_designation} onChange={(v) => set("signer_designation", v)} />
        <Field group full label="Signature image">
          <FileInput accept="image/*" busy={uploading} preview={mediaUrl(form.signature_image)} label={form.signature_image ? "Replace signature" : "Choose signature"} onFile={upload} />
        </Field>
      </FormGrid>
      <div><SubmitButton saving={saving} disabled={uploading} label="Save signature" /></div>
    </form>
  );
}
