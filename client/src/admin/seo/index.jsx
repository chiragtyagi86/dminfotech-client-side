// src/admin/seo/index.jsx
import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Pencil } from "lucide-react";
import { adminApi } from "../../lib/api";
import { useFeedback } from "../../panel/context";
import { mediaUrl } from "../../panel/format";
import { paginate, useAsync, useFilters, useInboxItem, useOpenItem, usePager } from "../../panel/hooks";
import FormPage from "../../panel/FormPage";
import {
  ButtonLink, Card, Field, FileInput, FilterBar, FormGrid, InboxList, Input, Inspector, Pagination, SaveBar,
  SearchPreview, SeoFields, SplitView, StatusPill, SubmitButton, Switch, Tabs, TextField,
} from "../../panel/ui";

const TABS = [["global", "Site defaults"], ["pages", "Pages"], ["posts", "Blog posts"]];

function normalizeGlobal(input = {}) {
  return {
    canonicalDomain: input.canonicalDomain ?? "",
    defaultMetaDescription: input.defaultMetaDescription ?? "",
    defaultMetaTitle: input.defaultMetaTitle ?? "",
    defaultOgImage: input.defaultOgImage ?? "",
    siteKeywords: input.siteKeywords ?? "",
  };
}

function normalizeSeo(input = {}) {
  return {
    metaTitle: input.metaTitle ?? "",
    metaDescription: input.metaDescription ?? "",
    canonicalUrl: input.canonicalUrl ?? "",
    ogTitle: input.ogTitle ?? "",
    ogDescription: input.ogDescription ?? "",
    ogImage: input.ogImage ?? "",
    indexEnabled: input.indexEnabled === 0 ? 0 : 1,
    keywords: input.keywords ?? "",
  };
}

export default function SeoPage() {
  const { confirm } = useFeedback();
  const [params, setParams] = useSearchParams();
  const [dirty, setDirty] = useState(false);
  const tab = TABS.some(([key]) => key === params.get("tab")) ? params.get("tab") : "global";

  const { data, loading, error, setData } = useAsync(async () => {
    const res = await adminApi.getSeo();
    const payload = res?.data ?? res ?? {};
    const withSeo = (row) => ({ ...row, seo: normalizeSeo(row.seo) });
    return {
      global: normalizeGlobal(payload.global || {}),
      pages: (payload.pages || []).map(withSeo),
      blogs: (payload.blogs || []).map(withSeo),
    };
  });

  /** Asks before unsaved page SEO is dropped by opening something else. */
  async function leave(next) {
    if (dirty) {
      const ok = await confirm({ title: "Discard your changes?", body: "The SEO text you edited has not been saved.", confirmLabel: "Discard changes", danger: true });
      if (!ok) return;
      setDirty(false);
    }
    next();
  }

  const savePage = (id, seo) => setData((prev) => ({ ...prev, pages: prev.pages.map((page) => (page.id === id ? { ...page, seo } : page)) }));

  return (
    <FormPage title="SEO" loading={loading} error={error} missing={!data && "SEO data unavailable"}>
      {data && (
        <>
          <Tabs tabs={TABS} value={tab} onChange={(key) => leave(() => setParams({ tab: key }))} />
          {tab === "global" && <GlobalSeo initial={data.global} onSaved={(global) => setData((prev) => ({ ...prev, global }))} />}
          {tab === "pages" && (
            <SeoInbox key="pages" rows={data.pages} placeholder="Search pages" empty="No pages yet" leave={leave}>
              {(page, onClose) => <PageSeo key={page.id} page={page} onDirty={setDirty} onSaved={(seo) => savePage(page.id, seo)} onClose={onClose} />}
            </SeoInbox>
          )}
          {tab === "posts" && (
            <SeoInbox key="posts" rows={data.blogs} placeholder="Search posts" empty="No blog posts yet" leave={leave}>
              {(post, onClose) => <PostSeo key={post.id} post={post} onClose={onClose} />}
            </SeoInbox>
          )}
        </>
      )}
    </FormPage>
  );
}

const isComplete = (row) => Boolean(row.seo.metaTitle && row.seo.metaDescription);

function SeoInbox({ rows, placeholder, empty, leave, children }) {
  const [openId, setOpen] = useOpenItem();
  const filters = useFilters(rows, {
    search: (row) => `${row.title} ${row.slug} ${row.seo.metaTitle}`,
    selects: [
      { key: "meta", label: "Any SEO text", get: (row) => (isComplete(row) ? "complete" : "missing"), options: [["complete", "Complete"], ["missing", "Missing title or description"]] },
      { key: "index", label: "Any indexing", get: (row) => (row.seo.indexEnabled ? "on" : "off"), options: [["on", "Indexing enabled"], ["off", "Indexing disabled"]] },
    ],
  });
  const pager = usePager(filters.key);
  const { rows: shown, pagination } = paginate(filters.rows, pager);
  const inList = useInboxItem(shown, openId);
  const current = inList || rows.find((row) => String(row.id) === openId);

  return (
    <>
      <FilterBar {...filters.bar} placeholder={placeholder} />
      <SplitView inbox inspector={current && children(current, openId ? () => leave(() => setOpen(null)) : undefined)}>
        <InboxList
          rows={shown}
          current={current}
          onOpen={(id) => leave(() => setOpen(id))}
          empty={filters.active ? "Nothing matches" : empty}
          render={(row) => (
            <>
              <span className="is-line"><strong>{row.title || row.slug}</strong><StatusPill status={isComplete(row) ? "Complete" : "Missing"} /></span>
              <span className="dm-muted">{row.seo.metaTitle || `/${row.slug}`}</span>
              {!row.seo.indexEnabled && <span className="dm-muted">Hidden from search engines</span>}
            </>
          )}
        />
        <Pagination {...pagination} />
      </SplitView>
    </>
  );
}

function PostSeo({ post, onClose }) {
  const { seo } = post;
  return (
    <Inspector
      title={post.title}
      description={`/blog/${post.slug}`}
      onClose={onClose}
      footer={<ButtonLink variant="primary" icon={Pencil} to={`/admin/blog/${post.slug}`}>Edit in post</ButtonLink>}
    >
      <SearchPreview title={seo.metaTitle || post.title} description={seo.metaDescription} url={`/blog/${post.slug}`} />
      <dl className="dm-details">
        <dt>SEO title</dt>
        <dd>{seo.metaTitle || <StatusPill status="Missing" />}</dd>
        <dt>Description</dt>
        <dd>{seo.metaDescription || <StatusPill status="Missing" />}</dd>
        <dt>Canonical</dt>
        <dd>{seo.canonicalUrl || "—"}</dd>
        <dt>Indexing</dt>
        <dd><StatusPill status={seo.indexEnabled ? "Enabled" : "Disabled"} /></dd>
      </dl>
    </Inspector>
  );
}

function OgImageField({ label, value, mediaKey, onChange }) {
  const { toast } = useFeedback();
  const [uploading, setUploading] = useState(false);

  async function handleFile(file) {
    try {
      setUploading(true);
      const fd = new FormData();
      fd.append("file", file);
      fd.append("mediaKey", mediaKey);
      const res = await adminApi.uploadMedia(fd);
      const path = (res?.data ?? res)?.filePath;
      if (!path) throw new Error("Upload finished, but the server returned no file path.");
      onChange(path);
    } catch (err) {
      console.error(err);
      toast.error(err?.message || "Upload failed.");
    } finally {
      setUploading(false);
    }
  }

  return (
    <Field group full label={label} hint="Paste a URL or upload">
      <Input aria-label={`${label} URL`} value={value} onChange={(e) => onChange(e.target.value)} placeholder="https://" />
      <FileInput accept="image/png,image/jpeg,image/webp" busy={uploading} preview={mediaUrl(value)} label={value ? "Replace image" : "Upload image"} onFile={handleFile} />
    </Field>
  );
}

function GlobalSeo({ initial, onSaved }) {
  const { toast } = useFeedback();
  const [form, setForm] = useState(initial);
  const [saving, setSaving] = useState(false);
  const set = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  async function save() {
    try {
      setSaving(true);
      await adminApi.updateGlobalSeo(form);
      onSaved(form);
      toast.success("Site defaults saved.");
    } catch (err) {
      console.error(err);
      toast.error(err?.message || "Failed to save global SEO.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="dm-form">
      <Card title="Used when a page has no SEO of its own">
        <SeoFields
          title={form.defaultMetaTitle}
          description={form.defaultMetaDescription}
          onTitle={(v) => set("defaultMetaTitle", v)}
          onDescription={(v) => set("defaultMetaDescription", v)}
          url={form.canonicalDomain || "https://yourdomain.com"}
        />
        <FormGrid>
          <TextField label="Canonical domain" value={form.canonicalDomain} onChange={(v) => set("canonicalDomain", v)} placeholder="https://yourdomain.com" />
          <TextField label="Site keywords" hint="Separate with commas" value={form.siteKeywords} onChange={(v) => set("siteKeywords", v)} />
          <OgImageField label="Default sharing image" mediaKey="default_og_image" value={form.defaultOgImage} onChange={(v) => set("defaultOgImage", v)} />
        </FormGrid>
      </Card>
      <SaveBar saving={saving} onSave={save} label="Save defaults" />
    </div>
  );
}

function PageSeo({ page, onDirty, onSaved, onClose }) {
  const { toast } = useFeedback();
  const [seo, setSeo] = useState(page.seo);
  const [saving, setSaving] = useState(false);
  function set(key, value) {
    setSeo((prev) => ({ ...prev, [key]: value }));
    onDirty(true);
  }

  async function save() {
    try {
      setSaving(true);
      await adminApi.updateEntitySeo("page", page.id, seo);
      toast.success("Page SEO saved.");
      onDirty(false);
      onSaved(seo);
    } catch (err) {
      console.error(err);
      toast.error(err?.message || "Failed to save page SEO.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Inspector title={page.title || page.slug} description={`/${page.slug}`} onClose={onClose} footer={<SubmitButton type="button" saving={saving} label="Save SEO" onClick={save} />}>
      <SeoFields
        title={seo.metaTitle}
        description={seo.metaDescription}
        onTitle={(v) => set("metaTitle", v)}
        onDescription={(v) => set("metaDescription", v)}
        url={`/${page.slug}`}
        fallbackTitle={page.title}
      />
      <TextField label="Keywords" hint="Separate with commas" value={seo.keywords} onChange={(v) => set("keywords", v)} />
      <TextField label="Canonical URL" value={seo.canonicalUrl} onChange={(v) => set("canonicalUrl", v)} placeholder="https://" />
      <Switch checked={Boolean(seo.indexEnabled)} onChange={(v) => set("indexEnabled", v ? 1 : 0)} label="Let search engines index this page" />
      <h3 className="dm-section-title">Social sharing</h3>
      <TextField label="Sharing title" value={seo.ogTitle} onChange={(v) => set("ogTitle", v)} />
      <TextField multiline label="Sharing description" value={seo.ogDescription} onChange={(v) => set("ogDescription", v)} />
      <OgImageField label="Sharing image" mediaKey={`page_og_${page.slug || page.id}`} value={seo.ogImage} onChange={(v) => set("ogImage", v)} />
    </Inspector>
  );
}
