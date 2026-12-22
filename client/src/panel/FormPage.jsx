import { EmptyState, Notice, PageHeader, PanelLoading } from "./ui";

/** Frame for create and edit screens: back link, title, save error, then the form. */
export default function FormPage({ back, title, badge, error, loading, missing, children }) {
  return (
    <div className="dm-stack">
      <PageHeader back={back} title={title} badge={badge} />
      {error && <Notice tone="error">{error}</Notice>}
      {loading ? <PanelLoading /> : missing ? <EmptyState title={missing} /> : children}
    </div>
  );
}
