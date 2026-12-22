import { useState } from "react";
import { useOutletContext } from "react-router-dom";
import { internApi } from "../../lib/api";
import { useFeedback } from "../../panel/context";
import { dateOnly, formatDate, PROGRESS_STEPS } from "../../panel/format";
import { useAsync, useFilters, useOpenItem, useOptimistic, useView } from "../../panel/hooks";
import { progressForLane, statusForProgress, TASK_LANES } from "../../panel/tasks";
import {
  Board, Card, Cell, DataTable, FilterBar, Inspector, PageHeader, Progress, Select, SelectField, SplitView, StatusPill,
  ViewSwitch,
} from "../../panel/ui";

export default function InternTasksPage() {
  const { refresh } = useOutletContext();
  const { toast } = useFeedback();
  const [savingId, setSavingId] = useState(null);
  const [view, setView] = useView("my-tasks", ["board", "table"]);
  const [openId, setOpen] = useOpenItem();
  const { data: rows = [], loading, error, reload } = useAsync(() => internApi.getHistory("tasks").then((r) => r.rows || []));
  const [tasks, move] = useOptimistic(rows);
  const board = view === "board";
  const open = tasks.find((task) => String(task.id) === openId);
  const filters = useFilters(tasks, {
    search: (row) => `${row.title} ${row.description || ""}`,
    selects: [
      !board && { key: "status", label: "All statuses", get: (row) => row.status, options: ["Pending", "In Progress", "Completed", "Overdue"] },
      { key: "priority", label: "All priorities", get: (row) => row.priority, options: ["Low", "Medium", "High", "Urgent"] },
    ].filter(Boolean),
    date: (row) => row.deadline,
  });

  // Only progress is sent: the server works out the status from it.
  async function setProgress(task, value) {
    const progress = Number(value);
    setSavingId(task.id);
    try {
      await move(task.id, { progress, status: statusForProgress(progress) }, async () => {
        await internApi.updateTask(task.id, { progress });
        await reload();
      });
      toast.success("Progress updated.");
      refresh();
    } catch (err) {
      toast.error(err?.message || "Unable to update task.");
    } finally {
      setSavingId(null);
    }
  }

  const columns = [
    { key: "title", header: "Task", className: "is-wide", render: (task) => <Cell title={task.title} sub={task.description} /> },
    { key: "deadline", header: "Deadline", className: "is-muted is-nowrap", render: (task) => dateOnly(task.deadline) },
    { key: "priority", header: "Priority", render: (task) => <StatusPill status={task.priority} /> },
    { key: "status", header: "Status", render: (task) => <StatusPill status={task.status} /> },
    { key: "progress", header: "Progress", render: (task) => <Progress value={task.progress || 0} /> },
    {
      key: "update",
      header: "Update",
      render: (task) => <Select aria-label={`Progress for ${task.title}`} options={PROGRESS_STEPS} value={task.progress || 0} disabled={savingId === task.id} onChange={(e) => setProgress(task, e.target.value)} />,
    },
  ];

  const count = (status) => tasks.filter((task) => task.status === status).length;

  return (
    <>
      <PageHeader
        title="Tasks"
        description="Drag a card, or use its menu, as you make progress."
        loading={loading && !rows.length}
        figures={[{ label: "To do", value: count("Pending") }, { label: "In progress", value: count("In Progress") }, { label: "Overdue", value: count("Overdue") }]}
      />
      <FilterBar {...filters.bar} placeholder="Search tasks">
        <ViewSwitch views={["board", "table"]} value={view} onChange={setView} />
      </FilterBar>
      <SplitView inspector={open && <TaskInspector key={open.id} task={open} saving={savingId === open.id} onProgress={setProgress} onClose={() => setOpen(null)} />}>
        {board && !error ? (
          <Board
            loading={loading}
            openId={openId}
            onOpen={setOpen}
            onMove={(task, lane) => setProgress(task, progressForLane(lane, task.progress))}
            lanes={TASK_LANES.map(([key, tone]) => ({ key, label: key, tone, locked: key === "Overdue", rows: filters.rows.filter((task) => (task.status || "Pending") === key) }))}
            card={(task) => ({
              title: task.title,
              text: task.description,
              meta: task.deadline ? `Due ${formatDate(task.deadline)}` : "No deadline",
              extra: <><div><StatusPill status={task.priority} /></div><Progress value={task.progress || 0} /></>,
            })}
          />
        ) : (
          <Card flush>
            <DataTable columns={columns} rows={filters.rows} pageKey={filters.key} loading={loading} error={error} onRetry={reload} empty={filters.active ? { title: "Nothing matches", body: "Try another search or filter." } : { title: "No tasks yet", body: "Tasks assigned to you will show up here." }} />
          </Card>
        )}
      </SplitView>
    </>
  );
}

function TaskInspector({ task, saving, onProgress, onClose }) {
  return (
    <Inspector title={task.title} description={task.deadline ? `Due ${formatDate(task.deadline)}` : "No deadline"} onClose={onClose}>
      <div className="dm-row"><StatusPill status={task.status} /><StatusPill status={task.priority} /></div>
      <SelectField label="Progress" options={PROGRESS_STEPS} value={task.progress || 0} disabled={saving} onChange={(value) => onProgress(task, value)} />
      {task.description && <div className="dm-prose"><h3>Description</h3><p>{task.description}</p></div>}
    </Inspector>
  );
}
