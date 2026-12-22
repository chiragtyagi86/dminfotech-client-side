import { useState } from "react";
import { Plus } from "lucide-react";
import { adminApi } from "../../lib/api";
import { dateOnly, formatDate, PROGRESS_STEPS } from "../../panel/format";
import { useFilters, useOpenItem, useOptimistic, useView } from "../../panel/hooks";
import { progressForLane, statusForProgress, TASK_LANES } from "../../panel/tasks";
import {
  Board, Button, Card, Cell, DataTable, FilterBar, FormGrid, Inspector, Modal, PageHeader, Progress, Select,
  SelectField, SplitView, StatusPill, SubmitButton, TextField, ViewSwitch,
} from "../../panel/ui";

export default function TasksTab({ data, loading, firstLoad, error, reload, saving, run }) {
  const [adding, setAdding] = useState(false);
  const [view, setView] = useView("tasks", ["board", "table"]);
  const [openId, setOpen] = useOpenItem();
  const [tasks, move] = useOptimistic(data.tasks);
  const board = view === "board";
  const open = tasks.find((task) => String(task.id) === openId);

  const filters = useFilters(tasks, {
    search: (row) => `${row.title} ${row.description || ""}`,
    selects: [
      { key: "assigned", label: "Everyone", get: (row) => row.assigned_name },
      { key: "priority", label: "All priorities", get: (row) => row.priority, options: ["Low", "Medium", "High", "Urgent"] },
      !board && { key: "status", label: "All statuses", get: (row) => row.status, options: ["Pending", "In Progress", "Completed", "Overdue"] },
    ].filter(Boolean),
    date: (row) => row.deadline,
  });

  const save = (task, patch) =>
    move(task.id, patch, () => run(() => adminApi.updateInternTask(task.id, patch), "Task updated.", "Unable to update task."));
  const setProgress = (task, progress) => save(task, { progress: Number(progress), status: statusForProgress(progress) });
  const setLane = (task, status) => save(task, { progress: progressForLane(status, task.progress), status });

  const columns = [
    { key: "title", header: "Task", className: "is-wide", render: (task) => <Cell title={task.title} sub={task.description} /> },
    { key: "assigned_name", header: "Assigned to", render: (task) => task.assigned_name || <span className="dm-muted">Unassigned</span> },
    { key: "priority", header: "Priority", render: (task) => <StatusPill status={task.priority} /> },
    { key: "deadline", header: "Deadline", className: "is-muted is-nowrap", render: (task) => dateOnly(task.deadline) },
    { key: "status", header: "Status", render: (task) => <StatusPill status={task.status} /> },
    { key: "progress", header: "Progress", render: (task) => <Progress value={task.progress || 0} /> },
    {
      key: "update",
      header: "Update",
      render: (task) => <Select aria-label={`Progress for ${task.title}`} options={PROGRESS_STEPS} value={task.progress || 0} disabled={saving} onChange={(e) => setProgress(task, e.target.value)} />,
    },
  ];

  const count = (status) => data.tasks.filter((task) => task.status === status).length;

  return (
    <>
      <PageHeader
        title="Tasks"
        description="Drag a card, or use its menu, to change status."
        loading={firstLoad}
        figures={[{ label: "All tasks", value: data.tasks.length }, { label: "Overdue", value: count("Overdue") }, { label: "Completion", value: `${data.stats.taskCompletion || 0}%` }]}
        actions={<Button variant="primary" icon={Plus} onClick={() => setAdding(true)}>New task</Button>}
      />
      <FilterBar {...filters.bar} placeholder="Search tasks"><ViewSwitch views={["board", "table"]} value={view} onChange={setView} /></FilterBar>
      <SplitView inspector={open && <TaskInspector key={open.id} task={open} saving={saving} onProgress={setProgress} onLane={setLane} onClose={() => setOpen(null)} />}>
        {board && !error ? (
          <Board
            loading={loading}
            openId={openId}
            onOpen={setOpen}
            onMove={setLane}
            lanes={TASK_LANES.map(([key, tone]) => ({ key, label: key, tone, rows: filters.rows.filter((task) => (task.status || "Pending") === key) }))}
            card={(task) => ({
              title: task.title,
              text: task.assigned_name || "Unassigned",
              meta: task.deadline ? `Due ${formatDate(task.deadline)}` : "No deadline",
              extra: <><div><StatusPill status={task.priority} /></div><Progress value={task.progress || 0} /></>,
            })}
          />
        ) : (
          <Card flush>
            <DataTable columns={columns} rows={filters.rows} pageKey={filters.key} loading={loading} error={error} onRetry={reload} onRowClick={(task) => setOpen(task.id)} empty={filters.active ? { title: "Nothing matches", body: "Try another search or filter." } : { title: "No tasks yet", body: "Create a task and assign it to an intern." }} />
          </Card>
        )}
      </SplitView>
      {adding && <TaskForm data={data} saving={saving} run={run} onClose={() => setAdding(false)} />}
    </>
  );
}

function TaskInspector({ task, saving, onProgress, onLane, onClose }) {
  return (
    <Inspector title={task.title} description={task.assigned_name || "Unassigned"} onClose={onClose}>
      <SelectField label="Status" options={TASK_LANES.map(([key]) => key)} value={task.status || "Pending"} disabled={saving} onChange={(status) => onLane(task, status)} />
      <SelectField label="Progress" options={PROGRESS_STEPS} value={task.progress || 0} disabled={saving} onChange={(progress) => onProgress(task, progress)} />
      <dl className="dm-details">
        <dt>Priority</dt>
        <dd><StatusPill status={task.priority} /></dd>
        <dt>Deadline</dt>
        <dd>{formatDate(task.deadline)}</dd>
      </dl>
      {task.description && <div className="dm-prose"><h3>Description</h3><p>{task.description}</p></div>}
    </Inspector>
  );
}

function TaskForm({ data, saving, run, onClose }) {
  const [form, setForm] = useState({
    title: "", description: "", priority: "Medium", deadline: "", assigned_to: "", mentor_id: "", progress: 0, status: "Pending",
  });
  const bind = (key) => ({ value: form[key], onChange: (value) => setForm((prev) => ({ ...prev, [key]: value })) });

  async function handleSubmit(event) {
    event.preventDefault();
    if (await run(() => adminApi.createInternTask(form), "Task created.", "Unable to save task.")) onClose();
  }

  return (
    <Modal
      title="New task"
      onClose={onClose}
      onSubmit={handleSubmit}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <SubmitButton saving={saving} label="Create task" />
        </>
      }
    >
      <FormGrid>
        <TextField full label="Title" data-autofocus required {...bind("title")} />
        <TextField multiline label="Description" {...bind("description")} />
        <SelectField label="Assigned to" placeholder="Unassigned" options={data.interns.map((i) => [i.id, i.full_name])} {...bind("assigned_to")} />
        <SelectField label="Mentor" placeholder="No mentor" options={data.mentors.map((m) => [m.id, m.name])} {...bind("mentor_id")} />
        <SelectField label="Priority" options={["Low", "Medium", "High", "Urgent"]} {...bind("priority")} />
        <TextField label="Deadline" type="date" {...bind("deadline")} />
        <SelectField label="Progress" options={PROGRESS_STEPS} value={form.progress} onChange={(progress) => setForm((prev) => ({ ...prev, progress, status: statusForProgress(progress) }))} />
        <SelectField label="Status" options={["Pending", "In Progress", "Completed", "Overdue"]} {...bind("status")} />
      </FormGrid>
    </Modal>
  );
}
