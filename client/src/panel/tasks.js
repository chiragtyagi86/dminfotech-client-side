/** Task status rules shared by the admin and intern boards. */
export const TASK_LANES = [["Pending", "amber"], ["In Progress", "blue"], ["Completed", "green"], ["Overdue", "red"]];

export const statusForProgress = (progress) => (Number(progress) === 100 ? "Completed" : Number(progress) > 0 ? "In Progress" : "Pending");

/** Progress a task should have after it is dropped in a lane. */
export function progressForLane(lane, progress) {
  const current = Number(progress) || 0;
  if (lane === "Pending") return 0;
  if (lane === "Completed") return 100;
  if (lane === "In Progress" && (current === 0 || current === 100)) return 25;
  return current;
}
