import { Download } from "lucide-react";
import { internApi } from "../../lib/api";
import { API_BASE, formatDate } from "../../panel/format";
import { useAsync } from "../../panel/hooks";
import { Button, ButtonLink, Card, EmptyState, PageHeader, PanelLoading, StatusPill } from "../../panel/ui";

export default function InternCertificatesPage() {
  const { data = [], loading, error, reload } = useAsync(() => internApi.getCertificates().then((r) => r.certificates || []));
  return (
    <>
      <PageHeader title="Certificates" description="Yours to download once an admin issues it." />
      {loading && !data.length ? (
        <PanelLoading />
      ) : error ? (
        <Card><EmptyState title="Could not load certificates" action={<Button size="sm" onClick={reload}>Try again</Button>}>{error}</EmptyState></Card>
      ) : !data.length ? (
        <Card><EmptyState title="No certificates yet">Your certificate will appear here after an admin issues it.</EmptyState></Card>
      ) : (
        <div className="dm-certs">
          {data.map((item) => (
            <article key={item.certificate_id} className={`dm-cert ${item.status === "Issued" ? "is-issued" : ""}`}>
              <small className="dm-muted">{item.certificate_id}</small>
              <h3>Internship certificate</h3>
              <p>Issued {formatDate(item.issued_at)}</p>
              <div className="dm-row">
                {item.status === "Issued" ? (
                  <ButtonLink size="sm" icon={Download} href={`${API_BASE}/api/intern/certificates/${item.certificate_id}/download`}>Download PDF</ButtonLink>
                ) : (
                  <StatusPill status={item.status} />
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </>
  );
}
