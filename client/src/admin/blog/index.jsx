import { useState } from "react";
import { Pencil, Plus, Tag, Trash2 } from "lucide-react";
import { adminApi, api } from "../../lib/api";
import { useFeedback } from "../../panel/context";
import { formatDate } from "../../panel/format";
import { useAsync, useDebounced, usePager, useView } from "../../panel/hooks";
import {
  Button, ButtonLink, Card, Cell, DataTable, EmptyState, GalleryCard, IconButton, PageHeader, Pagination, PanelLoading,
  SearchInput, Segmented, StatusPill, ViewSwitch,
} from "../../panel/ui";

function normalizePost(post) {
  return {
    ...post,
    published:
      typeof post.published === "boolean"
        ? post.published
        : post.status === "published" || post.status === "active",
    createdAt:
      post.createdAt ??
      post.created_at ??
      post.publishedAt ??
      post.published_at ??
      null,
  };
}

export default function AdminBlogPage() {
  const { toast, confirm } = useFeedback();
  const [search, setSearch] = useState("");
  const query = useDebounced(search.trim());
  const [filter, setFilter] = useState("all");
  const [deleting, setDeleting] = useState(null);

  const [view, setView] = useView("blog", ["cards", "table"]);
  const pager = usePager(`${query}|${filter}`, 12);

  const { data, loading, error, reload } = useAsync(async () => {
    const params = { page: pager.page, limit: pager.size };
    if (query) params.search = query;
    if (filter !== "all") params.status = filter;
    const json = await adminApi.getBlogPosts(params);
    const list = json.data ?? json ?? [];
    const rows = Array.isArray(list) ? list.map(normalizePost) : [];
    return { rows, total: json.meta?.total ?? rows.length };
  }, `${query}|${filter}|${pager.page}|${pager.size}`);
  const posts = data?.rows || [];

  const { data: categories = [], loading: categoriesLoading } = useAsync(async () => {
    const json = await api.getCategories();
    const list = json.data ?? json ?? [];
    return Array.isArray(list) ? list : [];
  });
  const { data: counts = {} } = useAsync(api.getCategoryPostCounts);

  async function handleDelete(post) {
    const ok = await confirm({
      title: "Delete this post?",
      body: `“${post.title}” will be removed from the blog for good.`,
      confirmLabel: "Delete post",
      danger: true,
    });
    if (!ok) return;
    setDeleting(post.slug);
    try {
      await adminApi.deleteBlogPost(post.slug);
      // Deleting the last row of a page steps back to the previous one.
      if (posts.length === 1 && pager.page > 1) pager.setPage(pager.page - 1);
      else reload();
      toast.success("Post deleted.");
    } catch (err) {
      toast.error(err?.message || "Failed to delete post.");
    } finally {
      setDeleting(null);
    }
  }

  const filtered = query || filter !== "all";
  const categoryName = (post) => categories.find((c) => c.id === post.category_id)?.name;
  const pagination = { ...pager, total: data?.total || 0, sizes: [12, 24, 48] };
  const empty = filtered ? { title: "No posts match", body: "Try another search or status." } : { title: "No posts yet", body: "Write the first one to get the blog going." };
  const columns = [
    { key: "title", header: "Title", render: (post) => <Cell title={post.title} sub={`/blog/${post.slug}`} /> },
    {
      key: "category",
      header: "Category",
      className: "is-muted is-nowrap",
      render: (post) => categoryName(post) || "—",
    },
    { key: "status", header: "Status", render: (post) => <StatusPill status={post.published ? "Published" : "Draft"} /> },
    { key: "createdAt", header: "Date", className: "is-muted is-nowrap", render: (post) => formatDate(post.createdAt) },
    {
      key: "actions",
      header: <span className="dm-sr">Actions</span>,
      className: "is-actions",
      render: (post) => (
        <div className="dm-row">
          <ButtonLink size="sm" icon={Pencil} to={`/admin/blog/${post.slug}`}>Edit</ButtonLink>
          <Button size="sm" variant="danger-soft" icon={Trash2} disabled={deleting === post.slug} onClick={() => handleDelete(post)}>Delete</Button>
        </div>
      ),
    },
  ];

  return (
    <div className="dm-stack">
      <PageHeader
        title="Blog"
        description="Write, publish and organise posts."
        actions={<ButtonLink variant="primary" icon={Plus} to="/admin/blog/new">New post</ButtonLink>}
      />
      <div className="dm-toolbar">
        <SearchInput value={search} onChange={setSearch} placeholder="Search posts" />
        <Segmented label="Status" options={["all", "published", "draft"]} value={filter} onChange={setFilter} />
        <ViewSwitch views={["cards", "table"]} value={view} onChange={setView} />
      </div>

      {view === "table" || error ? (
        <Card flush>
          <DataTable columns={columns} rows={posts} pagination={pagination} rowKey="slug" loading={loading} error={error} onRetry={reload} empty={empty} />
        </Card>
      ) : !data ? (
        <PanelLoading />
      ) : !posts.length ? (
        <Card><EmptyState title={empty.title}>{empty.body}</EmptyState></Card>
      ) : (
        <>
          <div className="dm-gallery" aria-busy={loading || undefined}>
            {posts.map((post, i) => (
              <GalleryCard
                key={post.slug}
                featured={i === 0 && pager.page === 1 && !filtered}
                image={post.featured_image || post.cover_image || post.featuredImage || post.image}
                title={post.title}
                to={`/admin/blog/${post.slug}`}
                status={post.published ? "Published" : "Draft"}
                meta={[categoryName(post), formatDate(post.createdAt)].filter(Boolean).join(" · ")}
                actions={
                  <>
                    <ButtonLink size="sm" icon={Pencil} to={`/admin/blog/${post.slug}`}>Edit</ButtonLink>
                    <IconButton label={`Delete ${post.title}`} icon={Trash2} disabled={deleting === post.slug} onClick={() => handleDelete(post)} />
                  </>
                }
              >
                {(post.excerpt || post.short_desc) && <p className="dm-clamp">{post.excerpt || post.short_desc}</p>}
              </GalleryCard>
            ))}
          </div>
          <Pagination {...pagination} />
        </>
      )}

      <Card title="Categories" description="Published posts in each">
        {!categoriesLoading && !categories.length && <EmptyState title="No categories yet" />}
        <div className="dm-row">
          {categories.map((cat) => (
            <span key={cat.id} className="dm-chip"><Tag size={15} aria-hidden="true" /> {cat.name} <b>{counts[cat.slug] ?? 0}</b></span>
          ))}
        </div>
      </Card>
    </div>
  );
}
