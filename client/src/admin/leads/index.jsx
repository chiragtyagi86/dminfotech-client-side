// src/admin/leads/index.jsx
import { useState } from "react";
import { useOutletContext, useSearchParams } from "react-router-dom";
import { Trash2 } from "lucide-react";
import { adminApi } from "../../lib/api";
import { useFeedback } from "../../panel/context";
import { formatDate } from "../../panel/format";
import { useAsync, useDebounced, useOpenItem, useOptimistic, usePager, useView } from "../../panel/hooks";
import {
  Board, Button, Card, Cell, DataTable, EmptyState, Inspector, PageHeader, PanelLoading, SearchInput, Segmented,
  SelectField, SplitView, StatusPill, ViewSwitch,
} from "../../panel/ui";

const STATUSES = [["new", "New", "green"], ["contacted", "Contacted", "blue"], ["closed", "Closed", "neutral"]];
const KEYS = STATUSES.map(([key]) => key);
const TABS = ["all", ...KEYS];
const LANE_STEP = 15;

async function fetchLeads(params) {
  const res = await adminApi.getLeads(params);
  const payload = res?.data ?? res ?? [];
  const rows = Array.isArray(payload) ? payload : [];
  return { rows, total: res?.meta?.total ?? rows.length };
}

const statusOf = (lead) => (KEYS.includes(lead.status) ? lead.status : "new");

export default function LeadsPage() {
  const { toast, confirm } = useFeedback();
  const { reload: refreshSummary } = useOutletContext();
  const [params, setParams] = useSearchParams();
  const [view, setView] = useView("leads", ["board", "table"]);
  const [search, setSearch] = useState("");
  const query = useDebounced(search.trim());
  const [openId, setOpen] = useOpenItem();
  const [limits, setLimits] = useState({});
  const board = view === "board";
  const tab = TABS.includes(params.get("status")) ? params.get("status") : "all";
  const pager = usePager(`${tab}|${query}`);

  const { data, loading, error, reload } = useAsync(
    async () => {
      const base = query ? { search: query } : {};
      if (!board) {
        return fetchLeads({ ...base, ...(tab !== "all" && { status: tab }), page: pager.page, limit: pager.size });
      }
      const lanes = await Promise.all(KEYS.map((status) => fetchLeads({ ...base, status, page: 1, limit: limits[status] || LANE_STEP })));
      return { rows: lanes.flatMap((lane) => lane.rows), totals: Object.fromEntries(KEYS.map((key, i) => [key, lanes[i].total])) };
    },
    board ? `board|${query}|${JSON.stringify(limits)}` : `${tab}|${query}|${pager.page}|${pager.size}`
  );

  const saved = data?.rows || [];
  const [leads, move] = useOptimistic(saved);

  async function refresh() {
    await reload();
    refreshSummary();
  }

  async function setStatus(lead, status) {
    try {
      await move(lead.id, { status }, async () => {
        await adminApi.updateLead(lead.id, { ...lead, status });
        await refresh();
      });
      toast.success(`Lead marked as ${status}.`);
    } catch (e) {
      console.error(e);
      toast.error(e?.message || "Failed to update lead.");
    }
  }

  async function handleDelete(lead) {
    const ok = await confirm({
      title: "Delete this lead?",
      body: `The enquiry from ${lead.name || lead.email || "this person"} will be removed for good.`,
      confirmLabel: "Delete lead",
      danger: true,
    });
    if (!ok) return;
    try {
      await adminApi.deleteLead(lead.id);
      setOpen(null);
      toast.success("Lead deleted.");
      // Deleting the last row of a page steps back to the previous one.
      if (!board && leads.length === 1 && pager.page > 1) pager.setPage(pager.page - 1);
      else await refresh();
    } catch (e) {
      console.error(e);
      toast.error(e?.message || "Failed to delete lead.");
    }
  }

  const lanes = STATUSES.map(([key, label, tone]) => {
    const rows = leads.filter((lead) => statusOf(lead) === key);
    const loaded = saved.filter((lead) => statusOf(lead) === key).length;
    return {
      key,
      label,
      tone,
      rows,
      total: (data?.totals?.[key] ?? loaded) + rows.length - loaded,
      onMore: () => setLimits((prev) => ({ ...prev, [key]: (prev[key] || LANE_STEP) + LANE_STEP })),
    };
  });

  const columns = [
    { key: "name", header: "Name", render: (lead) => <Cell title={lead.name} sub={lead.email} /> },
    { key: "inquiryType", header: "Service", className: "is-muted" },
    { key: "date", header: "Received", className: "is-muted is-nowrap", render: (lead) => formatDate(lead.submittedAt || lead.created_at) },
    { key: "status", header: "Status", render: (lead) => <StatusPill status={statusOf(lead)} /> },
    { key: "actions", header: <span className="dm-sr">Actions</span>, className: "is-actions", render: (lead) => <Button size="sm" onClick={() => setOpen(lead.id)}>Open</Button> },
  ];

  const filtered = query || (!board && tab !== "all");

  return (
    <div className="dm-stack">
      <PageHeader
        title="Leads"
        description="Enquiries sent through the website."
        loading={!data}
        figures={board ? lanes.map((lane) => ({ label: lane.label, value: lane.total })) : [{ label: tab === "all" ? "All leads" : tab, value: data?.total }]}
      />
      <div className="dm-toolbar">
        <SearchInput value={search} onChange={setSearch} placeholder="Search name or email" />
        {!board && <Segmented label="Status" options={TABS} value={tab} onChange={(next) => setParams(next === "all" ? {} : { status: next }, { replace: true })} />}
        <ViewSwitch views={["board", "table"]} value={view} onChange={setView} />
      </div>

      <SplitView
        inspector={openId && <LeadInspector key={openId} id={openId} found={leads.find((lead) => String(lead.id) === openId)} onClose={() => setOpen(null)} onStatus={setStatus} onDelete={handleDelete} />}
      >
        {board && !error ? (
          <Board
            lanes={lanes}
            loading={loading}
            openId={openId}
            onOpen={setOpen}
            onMove={setStatus}
            card={(lead) => ({ title: lead.name || lead.email, text: lead.message, meta: [formatDate(lead.submittedAt || lead.created_at), lead.inquiryType].filter(Boolean).join(" · ") })}
          />
        ) : (
          <Card flush>
            <DataTable
              columns={columns}
              rows={leads}
              pagination={{ ...pager, total: data?.total || 0 }}
              loading={loading}
              error={error}
              onRetry={reload}
              onRowClick={(lead) => setOpen(lead.id)}
              empty={filtered ? { title: "No leads match", body: "Try another search or status." } : { title: "No leads yet", body: "Enquiries from the contact form will show up here." }}
            />
          </Card>
        )}
      </SplitView>
    </div>
  );
}

/** Loads the lead itself when it is not in the current list, for example after a refresh. */
function LeadInspector({ id, found, onClose, onStatus, onDelete }) {
  const missing = !found;
  const { data, loading } = useAsync(async () => {
    if (!missing) return null;
    const res = await adminApi.getLead(id);
    return res?.data ?? res;
  }, `${id}|${missing}`);
  const lead = found || data;

  if (!lead) {
    return (
      <Inspector title="Lead" onClose={onClose}>
        {loading ? <PanelLoading /> : <EmptyState title="Lead not found">It may have been deleted.</EmptyState>}
      </Inspector>
    );
  }

  const details = [
    ["Email", lead.email && <a className="dm-link" href={`mailto:${lead.email}`}>{lead.email}</a>],
    ["Phone", lead.phone && <a className="dm-link" href={`tel:${lead.phone}`}>{lead.phone}</a>],
    ["Service", lead.service || lead.inquiryType],
    ["Budget", lead.budget],
    ["Timeline", lead.timeline],
    ["Received", formatDate(lead.submittedAt || lead.created_at)],
    ["From page", lead.sourcePage],
  ].filter(([, value]) => value);

  return (
    <Inspector
      title={lead.name || "Lead"}
      description={lead.email}
      onClose={onClose}
      footer={<Button variant="danger-soft" icon={Trash2} onClick={() => onDelete(lead)}>Delete lead</Button>}
    >
      <SelectField label="Status" options={STATUSES.map(([key, label]) => [key, label])} value={statusOf(lead)} onChange={(status) => onStatus(lead, status)} />
      {lead.message && <div className="dm-prose"><h3>Message</h3><p>{lead.message}</p></div>}
      <dl className="dm-details">
        {details.map(([label, value]) => [<dt key={label}>{label}</dt>, <dd key={`${label}-value`}>{value}</dd>])}
      </dl>
    </Inspector>
  );
}
