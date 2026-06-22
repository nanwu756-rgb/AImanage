export type Role = "owner" | "member";
export type ProjectStatus = "active" | "done" | "archived";
export type TaskStatus = "todo" | "doing" | "done";

export interface Member {
  id: number;
  name: string;
  role: Role;
  is_active: number;
  created_at: string;
}

export interface Project {
  id: number;
  name: string;
  description: string | null;
  status: ProjectStatus;
  created_at: string;
}

export interface Task {
  id: number;
  project_id: number;
  title: string;
  description: string | null;
  assignee_id: number | null;
  status: TaskStatus;
  due_date: string | null;
  submitted_at: string | null;
  submitted_by: number | null;
  created_at: string;
}

export interface ProgressSegment {
  name: string;
  done: number;
}

export interface ProjectWithProgress extends Project {
  total: number;
  done: number;
  percent: number;
  has_overdue: boolean;
  pending: number;
  segments: ProgressSegment[];
  start_date: string; // YYYY-MM-DD（项目创建日，作为时间轴起点）
  due_date: string | null; // 最晚截止日，作为时间轴终点
}

export interface TaskWithNames extends Task {
  assignee_name: string | null;
  project_name: string;
}
