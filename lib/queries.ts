import { dbAll, dbOne } from "./db";
import type {
  Member,
  Project,
  ProgressSegment,
  ProjectWithProgress,
  Task,
  TaskWithNames,
} from "./types";

const today = () => new Date().toISOString().slice(0, 10);

// ---- members ----
export async function listMembers(includeInactive = false): Promise<Member[]> {
  const sql = includeInactive
    ? "SELECT * FROM members ORDER BY role DESC, id ASC"
    : "SELECT * FROM members WHERE is_active = 1 ORDER BY role DESC, id ASC";
  return dbAll<Member>(sql);
}

export async function getMember(id: number): Promise<Member | undefined> {
  return dbOne<Member>("SELECT * FROM members WHERE id = ?", [id]);
}

// ---- projects with progress (查询时实时聚合，不落库) ----
export async function listProjectsWithProgress(): Promise<ProjectWithProgress[]> {
  const projects = await dbAll<Project>(
    "SELECT * FROM projects ORDER BY created_at DESC"
  );
  const t = today();

  const rows = await Promise.all(
    projects.map(async (p) => {
      const agg = (await dbOne<{
        total: number;
        done: number;
        overdue: number;
      }>(
        `SELECT
           COUNT(*) AS total,
           SUM(CASE WHEN status = 'done' THEN 1 ELSE 0 END) AS done,
           SUM(CASE WHEN status != 'done' AND due_date IS NOT NULL AND due_date < ? THEN 1 ELSE 0 END) AS overdue
         FROM tasks WHERE project_id = ?`,
        [t, p.id]
      ))!;

      const segments = await dbAll<ProgressSegment>(
        `SELECT m.name AS name, COUNT(*) AS done
           FROM tasks t JOIN members m ON m.id = t.assignee_id
          WHERE t.project_id = ? AND t.status = 'done'
          GROUP BY t.assignee_id
          ORDER BY done DESC, m.name ASC`,
        [p.id]
      );

      const dueRow = await dbOne<{ due: string | null }>(
        "SELECT MAX(due_date) AS due FROM tasks WHERE project_id = ?",
        [p.id]
      );

      const total = agg.total ?? 0;
      const done = agg.done ?? 0;
      const percent = total === 0 ? 0 : Math.round((done / total) * 100);
      return {
        ...p,
        total,
        done,
        percent,
        has_overdue: (agg.overdue ?? 0) > 0,
        pending: total - done,
        segments,
        start_date: p.created_at.slice(0, 10),
        due_date: dueRow?.due ?? null,
      };
    })
  );

  return rows.sort((a, b) => {
    const rank = (s: string) => (s === "done" ? 1 : s === "archived" ? 2 : 0);
    return rank(a.status) - rank(b.status);
  });
}

export async function getProject(id: number): Promise<Project | undefined> {
  return dbOne<Project>("SELECT * FROM projects WHERE id = ?", [id]);
}

// ---- tasks ----
export async function listTasksByProject(
  projectId: number
): Promise<TaskWithNames[]> {
  return dbAll<TaskWithNames>(
    `SELECT t.*, m.name AS assignee_name, p.name AS project_name
       FROM tasks t
       JOIN projects p ON p.id = t.project_id
       LEFT JOIN members m ON m.id = t.assignee_id
       WHERE t.project_id = ?
       ORDER BY
         CASE t.status WHEN 'todo' THEN 0 WHEN 'doing' THEN 1 ELSE 2 END,
         t.created_at ASC`,
    [projectId]
  );
}

export async function listTasksByAssignee(
  memberId: number
): Promise<TaskWithNames[]> {
  return dbAll<TaskWithNames>(
    `SELECT t.*, m.name AS assignee_name, p.name AS project_name
       FROM tasks t
       JOIN projects p ON p.id = t.project_id
       LEFT JOIN members m ON m.id = t.assignee_id
       WHERE t.assignee_id = ?
       ORDER BY
         CASE t.status WHEN 'todo' THEN 0 WHEN 'doing' THEN 1 ELSE 2 END,
         (t.due_date IS NULL), t.due_date ASC, t.created_at ASC`,
    [memberId]
  );
}

export async function getTask(id: number): Promise<Task | undefined> {
  return dbOne<Task>("SELECT * FROM tasks WHERE id = ?", [id]);
}

export function isOverdue(task: { due_date: string | null; status: string }) {
  return (
    task.status !== "done" && task.due_date != null && task.due_date < today()
  );
}
