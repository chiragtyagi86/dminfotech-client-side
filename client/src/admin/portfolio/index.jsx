// src/admin/portfolio/index.jsx
import { useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { adminApi } from "../../lib/api";
import { useFeedback } from "../../panel/context";
import { paginate, useAsync, useFilters, usePager } from "../../panel/hooks";
import { Button, ButtonLink, Card, EmptyState, FilterBar, GalleryCard, IconButton, PageHeader, Pagination, PanelLoading } from "../../panel/ui";

function getProjectsList(payload) {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.projects)) return payload.projects;
  if (Array.isArray(payload?.portfolio)) return payload.portfolio;
  if (Array.isArray(payload?.items)) return payload.items;
  return [];
}

/** Older projects keep this flag inside the content JSON. */
function isFeatured(item) {
  try {
    const content = typeof item.content === "string" ? JSON.parse(item.content) : item.content;
    return Boolean(item.featured ?? content?.featured);
  } catch {
    return Boolean(item.featured);
  }
}

function normalizeProject(item = {}) {
  return {
    ...item,
    id: item.id ?? item.project_id ?? item.slug,
    title: item.title ?? "",
    slug: item.slug ?? "",
    category: item.category ?? item.project_category ?? "",
    year: item.year ?? item.project_year ?? "",
    coverImage: item.coverImage ?? item.cover_image ?? item.image ?? "",
    featured: isFeatured(item),
    published:
      typeof item.published === "boolean"
        ? item.published
        : item.status === "published" || item.status === "active" || item.status === "live",
  };
}

export default function AdminPortfolioPage() {
  const { toast, confirm } = useFeedback();
  const [deleting, setDeleting] = useState(null);

  const { data: projects = [], loading, error, reload, setData } = useAsync(async () => {
    const res = await adminApi.getPortfolio();
    return getProjectsList(res?.data ?? res ?? {}).map(normalizeProject);
  });

  const filters = useFilters(projects, {
    search: (p) => `${p.title} ${p.category}`,
    selects: [
      { key: "category", label: "All categories", get: (p) => p.category },
      { key: "year", label: "All years", get: (p) => p.year },
      { key: "status", label: "All statuses", get: (p) => (p.published ? "Live" : "Draft"), options: ["Live", "Draft"] },
    ],
  });
  const pager = usePager(filters.key, 12);
  const { rows: shown, pagination } = paginate(filters.rows, pager);
  // Wide cards only stand out, and only tile well, when there are few of them.
  const fewFeatured = shown.filter((p) => p.featured).length <= shown.length / 3;

  async function handleDelete(project) {
    const ok = await confirm({
      title: "Delete this project?",
      body: `“${project.title}” will be removed from the portfolio for good.`,
      confirmLabel: "Delete project",
      danger: true,
    });
    if (!ok) return;

    setDeleting(project.slug);
    try {
      await adminApi.deletePortfolioItem(project.slug);
      setData((prev) => prev.filter((item) => item.slug !== project.slug));
      toast.success("Project deleted.");
    } catch (err) {
      console.error(err);
      toast.error(err?.message || "Failed to delete project.");
    } finally {
      setDeleting(null);
    }
  }

  return (
    <div className="dm-stack">
      <PageHeader
        title="Portfolio"
        description="Projects shown on the public portfolio page."
        loading={loading && !projects.length}
        figures={[{ label: "Projects", value: projects.length }, { label: "Live", value: projects.filter((p) => p.published).length }]}
        actions={<ButtonLink variant="primary" icon={Plus} to="/admin/portfolio/new">New project</ButtonLink>}
      />
      <FilterBar {...filters.bar} placeholder="Search projects" />

      {loading && !projects.length ? (
        <PanelLoading />
      ) : error ? (
        <Card><EmptyState title="Could not load the portfolio" action={<Button size="sm" onClick={reload}>Try again</Button>}>{error}</EmptyState></Card>
      ) : !shown.length ? (
        <Card><EmptyState title={projects.length ? "No projects match" : "No projects yet"}>{projects.length ? "Try another search or filter." : "Add a project to start the portfolio."}</EmptyState></Card>
      ) : (
        <>
          <div className="dm-gallery">
            {shown.map((p) => (
              <GalleryCard
                key={p.slug ?? p.id}
                featured={p.featured && fewFeatured}
                image={p.coverImage}
                title={p.title}
                to={`/admin/portfolio/edit/${p.slug}`}
                status={p.published ? "Live" : "Draft"}
                meta={[p.category, p.year].filter(Boolean).join(" · ") || "No category"}
                actions={
                  <>
                    <ButtonLink size="sm" icon={Pencil} to={`/admin/portfolio/edit/${p.slug}`}>Edit</ButtonLink>
                    <IconButton label={`Delete ${p.title}`} icon={Trash2} disabled={deleting === p.slug} onClick={() => handleDelete(p)} />
                  </>
                }
              />
            ))}
          </div>
          <Pagination {...pagination} sizes={[12, 24, 48]} />
        </>
      )}
    </div>
  );
}
