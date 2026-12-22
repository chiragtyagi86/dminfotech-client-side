// src/admin/services/index.jsx
import { useState } from "react";
import { ArrowDown, ArrowUp, GripVertical, Pencil, Plus, Trash2 } from "lucide-react";
import { adminApi } from "../../lib/api";
import { useFeedback } from "../../panel/context";
import { useAsync, useFilters } from "../../panel/hooks";
import { Button, ButtonLink, Card, Cell, EmptyState, FilterBar, IconButton, PageHeader, PanelLoading, StatusPill } from "../../panel/ui";

function getServicesList(payload) {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.services)) return payload.services;
  if (Array.isArray(payload?.items)) return payload.items;
  if (Array.isArray(payload?.rows)) return payload.rows;
  return [];
}

function normalizeService(service = {}) {
  return {
    ...service,
    id: service.id ?? service.service_id ?? service.slug,
    title: service.title ?? "",
    slug: service.slug ?? "",
    sort_order: service.sort_order ?? service.order ?? 0,
    published:
      typeof service.published === "boolean"
        ? service.published
        : service.status === "published" || service.status === "active",
    status: service.status ?? (service.published ? "published" : "draft"),
  };
}

export default function AdminServicesPage() {
  const { toast, confirm } = useFeedback();
  const [saving, setSaving] = useState(false);
  const [deletingSlug, setDeletingSlug] = useState(null);
  const [dragged, setDragged] = useState(null);
  const [over, setOver] = useState(null);

  const { data: services = [], loading, error, reload, setData } = useAsync(async () => {
    const res = await adminApi.getServices();
    return getServicesList(res?.data ?? res ?? {})
      .map(normalizeService)
      .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));
  });

  const filters = useFilters(services, {
    search: (svc) => `${svc.title} ${svc.slug}`,
    selects: [{ key: "status", label: "All statuses", get: (svc) => (svc.published ? "Published" : "Draft"), options: ["Published", "Draft"] }],
  });

  async function reorder(from, to) {
    if (to < 0 || to >= services.length || from === to) return;

    const next = [...services];
    next.splice(to, 0, ...next.splice(from, 1));
    const reordered = next.map((item, i) => ({ ...item, sort_order: i + 1 }));

    setData(reordered);
    setSaving(true);
    try {
      await Promise.all(reordered.map((svc) => adminApi.updateService(svc.slug, { ...svc, sort_order: svc.sort_order })));
    } catch (e) {
      console.error(e);
      toast.error(e?.message || "Failed to save order.");
      await reload();
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(svc) {
    const ok = await confirm({
      title: "Delete this service?",
      body: `“${svc.title}” and its page will be removed from the site.`,
      confirmLabel: "Delete service",
      danger: true,
    });
    if (!ok) return;

    try {
      setDeletingSlug(svc.slug);
      await adminApi.deleteService(svc.slug);
      setData((prev) => prev.filter((item) => item.slug !== svc.slug));
      toast.success("Service deleted.");
    } catch (err) {
      console.error(err);
      toast.error(err?.message || "Failed to delete service.");
    } finally {
      setDeletingSlug(null);
    }
  }

  const locked = saving || filters.active;

  function drop(index) {
    if (dragged !== null && !locked) reorder(dragged, index);
    setDragged(null);
    setOver(null);
  }

  return (
    <div className="dm-stack">
      <PageHeader
        title="Services"
        description={saving ? "Saving order…" : filters.active ? "Clear the filters to change the order." : "Drag a row, or use the arrows, to set the order shown on the site."}
        actions={<ButtonLink variant="primary" icon={Plus} to="/admin/services/new">New service</ButtonLink>}
      />
      <FilterBar {...filters.bar} placeholder="Search services" />
      {loading && !services.length ? (
        <PanelLoading />
      ) : error ? (
        <Card><EmptyState title="Could not load services" action={<Button size="sm" onClick={reload}>Try again</Button>}>{error}</EmptyState></Card>
      ) : !filters.rows.length ? (
        <Card><EmptyState title={filters.active ? "Nothing matches" : "No services yet"}>{filters.active ? "Try another search or filter." : "Add the first service to show it on the site."}</EmptyState></Card>
      ) : (
        <ol className="dm-order">
          {filters.rows.map((svc, i) => (
            <li
              key={svc.slug}
              draggable={!locked}
              className={over === i && dragged !== i ? "is-over" : ""}
              onDragStart={(e) => {
                e.dataTransfer.effectAllowed = "move";
                e.dataTransfer.setData("text/plain", svc.title);
                setDragged(i);
              }}
              onDragOver={(e) => {
                if (dragged === null) return;
                e.preventDefault();
                if (over !== i) setOver(i);
              }}
              onDrop={(e) => { e.preventDefault(); drop(i); }}
              onDragEnd={() => { setDragged(null); setOver(null); }}
            >
              <GripVertical size={18} className="dm-muted" aria-hidden="true" />
              <span className="dm-order-no">{services.indexOf(svc) + 1}</span>
              <Cell title={svc.title} sub={`/services/${svc.slug}`} />
              <StatusPill status={svc.published ? "Published" : "Draft"} />
              <div className="dm-row">
                <IconButton label={`Move ${svc.title} up`} icon={ArrowUp} disabled={i === 0 || locked} onClick={() => reorder(i, i - 1)} />
                <IconButton label={`Move ${svc.title} down`} icon={ArrowDown} disabled={i === services.length - 1 || locked} onClick={() => reorder(i, i + 1)} />
                <ButtonLink size="sm" icon={Pencil} to={`/admin/services/edit/${svc.slug}`}>Edit</ButtonLink>
                <IconButton label={`Delete ${svc.title}`} icon={Trash2} disabled={deletingSlug === svc.slug} onClick={() => handleDelete(svc)} />
              </div>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
