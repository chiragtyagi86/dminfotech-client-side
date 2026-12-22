// src/admin/pages/pages/AdminPagesPage.jsx
// Pages management: list, create, delete editable pages
import { useState } from "react";
import { ExternalLink, Pencil, Plus, Trash2 } from "lucide-react";
import { adminApi } from "../../../lib/api";
import { useFeedback } from "../../../panel/context";
import { paginate, useAsync, useFilters, useInboxItem, useOpenItem, usePager } from "../../../panel/hooks";
import {
  Button, ButtonLink, Card, EmptyState, FilterBar, InboxList, Inspector, Modal, PageHeader, Pagination, PanelLoading,
  SearchPreview, SplitView, SubmitButton, TextField,
} from "../../../panel/ui";

const CORE_PAGES = ["home", "about", "contact"];
const EMPTY_PAGE = { slug: "", title: "", description: "" };

const toSlug = (value) => value.toLowerCase().trim().replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, "");

export default function AdminPagesPage() {
  const { toast, confirm } = useFeedback();
  const [newPage, setNewPage] = useState(null);
  const [creating, setCreating] = useState(false);

  const { data: pages = [], loading, error, reload } = useAsync(async () => {
    const json = await adminApi.getPages({ limit: 1000 });
    return Array.isArray(json?.data) ? json.data : Array.isArray(json) ? json : [];
  });

  const filters = useFilters(pages, {
    search: (p) => `${p.title || ""} ${p.slug || ""}`,
    selects: [{ key: "type", label: "All pages", get: (p) => (CORE_PAGES.includes(p.slug) ? "Core" : "Custom"), options: [["Core", "Core pages"], ["Custom", "Custom pages"]] }],
  });
  const pager = usePager(filters.key);
  const [openId, setOpen] = useOpenItem();
  const set = (key, value) => setNewPage((prev) => ({ ...prev, [key]: value }));

  async function handleCreate(event) {
    event.preventDefault();
    try {
      setCreating(true);
      await adminApi.createPage({
        slug: newPage.slug.trim(),
        title: newPage.title.trim(),
        description: newPage.description.trim(),
        content: {},
      });
      toast.success("Page created.");
      setNewPage(null);
      await reload();
    } catch (err) {
      console.error("Failed to create page:", err);
      toast.error(err.message || "Failed to create page.");
    } finally {
      setCreating(false);
    }
  }

  async function handleDelete(page) {
    const ok = await confirm({
      title: "Delete this page?",
      body: `“${page.title || page.slug}” and its content will be removed from the site for good.`,
      confirmLabel: "Delete page",
      danger: true,
    });
    if (!ok) return;

    try {
      await adminApi.deletePage(page.slug);
      setOpen(null);
      toast.success("Page deleted.");
      await reload();
    } catch (err) {
      console.error("Failed to delete page:", err);
      toast.error(err.message || "Failed to delete page.");
    }
  }

  const { rows, pagination } = paginate(filters.rows, pager);
  const current = useInboxItem(rows, openId, "slug") || pages.find((page) => page.slug === openId);

  return (
    <div className="dm-stack">
      <PageHeader
        title="Pages"
        description="Edit the content of site pages."
        actions={<Button variant="primary" icon={Plus} onClick={() => setNewPage(EMPTY_PAGE)}>New page</Button>}
      />
      <FilterBar {...filters.bar} placeholder="Search pages" />
      {error ? (
        <Card><EmptyState title="Could not load pages" action={<Button size="sm" onClick={reload}>Try again</Button>}>{error}</EmptyState></Card>
      ) : loading && !pages.length ? (
        <PanelLoading />
      ) : (
        <SplitView inbox inspector={current && <PageInspector key={current.slug} page={current} onDelete={handleDelete} onClose={openId ? () => setOpen(null) : undefined} />}>
          <InboxList
            rows={rows}
            idKey="slug"
            current={current}
            onOpen={setOpen}
            empty={filters.active ? "No pages match" : "No pages yet"}
            render={(page) => <><strong>{page.title || "Untitled page"}</strong><span className="dm-muted">/{page.slug}</span></>}
          />
          <Pagination {...pagination} />
        </SplitView>
      )}

      {newPage && (
        <Modal
          title="New page"
          size="sm"
          onClose={() => !creating && setNewPage(null)}
          onSubmit={handleCreate}
          footer={
            <>
              <Button disabled={creating} onClick={() => setNewPage(null)}>Cancel</Button>
              <SubmitButton saving={creating} label="Create page" />
            </>
          }
        >
          <TextField label="Title" data-autofocus required value={newPage.title} onChange={(v) => set("title", v)} placeholder="Privacy policy" />
          <TextField label="URL slug" required hint={`/${newPage.slug || "privacy-policy"}`} value={newPage.slug} onChange={(v) => set("slug", toSlug(v))} />
          <TextField label="Description" hint="Optional" value={newPage.description} onChange={(v) => set("description", v)} />
        </Modal>
      )}
    </div>
  );
}

function PageInspector({ page, onDelete, onClose }) {
  return (
    <Inspector
      title={page.title || "Untitled page"}
      description={`/${page.slug}`}
      onClose={onClose}
      footer={
        <>
          {!CORE_PAGES.includes(page.slug) && <Button variant="danger-soft" icon={Trash2} onClick={() => onDelete(page)}>Delete</Button>}
          <ButtonLink variant="primary" icon={Pencil} to={page.href || `/admin/pages/${page.slug}`}>Edit page</ButtonLink>
        </>
      }
    >
      <SearchPreview title={page.title} description={page.description} url={`/${page.slug}`} />
      <ButtonLink size="sm" icon={ExternalLink} href={page.slug === "home" ? "/" : `/${page.slug}`} target="_blank" rel="noreferrer">View on site</ButtonLink>
    </Inspector>
  );
}
