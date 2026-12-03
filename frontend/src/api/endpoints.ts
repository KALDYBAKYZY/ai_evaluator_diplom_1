import { request } from "./client";
import type {
  Assignment,
  Course,
  Criterion,
  Evaluation,
  Page,
  Review,
  Role,
  Startup,
  StartupListItem,
  StartupStage,
  StartupStatus,
  User,
} from "./types";

export interface StartupFields {
  title: string;
  problem: string;
  solution: string;
  market: string;
  business_model: string;
  team: string;
  stage: StartupStage;
}

export interface StartupQuery {
  q?: string;
  status?: StartupStatus | "";
  stage?: StartupStage | "";
  course_id?: number;
  assignment_id?: number;
  sort?: string;
  order?: "asc" | "desc";
  page?: number;
  size?: number;
}

export const authApi = {
  login: (email: string, password: string) =>
    request<{ access_token: string; user: User }>("/auth/login", { method: "POST", body: { email, password } }),
  register: (data: { email: string; full_name: string; password: string }) =>
    request<User>("/auth/register", { method: "POST", body: data }),
  me: () => request<User>("/auth/me"),
  logout: () => request<{ message: string }>("/auth/logout", { method: "POST" }),
};

export const courseApi = {
  list: (query: { q?: string; mine?: boolean; page?: number; size?: number }) =>
    request<Page<Course>>("/courses", { query }),
  get: (id: number) => request<Course>(`/courses/${id}`),
  create: (data: { title: string; description: string }) =>
    request<Course>("/courses", { method: "POST", body: data }),
  update: (id: number, data: { title: string; description: string }) =>
    request<Course>(`/courses/${id}`, { method: "PATCH", body: data }),
  remove: (id: number) => request<void>(`/courses/${id}`, { method: "DELETE" }),
  assignments: (id: number) => request<Assignment[]>(`/courses/${id}/assignments`),
  createAssignment: (courseId: number, data: { title: string; description: string; deadline: string | null }) =>
    request<Assignment>(`/courses/${courseId}/assignments`, { method: "POST", body: data }),
  getAssignment: (id: number) => request<Assignment>(`/assignments/${id}`),
  updateAssignment: (id: number, data: { title: string; description: string; deadline: string | null }) =>
    request<Assignment>(`/assignments/${id}`, { method: "PATCH", body: data }),
  removeAssignment: (id: number) => request<void>(`/assignments/${id}`, { method: "DELETE" }),
};

export const startupApi = {
  list: (query: StartupQuery) =>
    request<Page<StartupListItem>>("/startups", { query: query as Record<string, string | number> }),
  get: (id: number) => request<Startup>(`/startups/${id}`),
  create: (assignmentId: number, data: StartupFields, file: File | null) => {
    const form = new FormData();
    form.append("assignment_id", String(assignmentId));
    Object.entries(data).forEach(([key, value]) => form.append(key, value));
    if (file) form.append("file", file);
    return request<Startup>("/startups", { method: "POST", body: form });
  },
  update: (id: number, data: Partial<StartupFields>) =>
    request<Startup>(`/startups/${id}`, { method: "PATCH", body: data }),
  replaceFile: (id: number, file: File) => {
    const form = new FormData();
    form.append("file", file);
    return request<Startup>(`/startups/${id}/file`, { method: "PUT", body: form });
  },
  downloadFile: (id: number) => request<Blob>(`/startups/${id}/file`, { raw: true }),
  remove: (id: number) => request<void>(`/startups/${id}`, { method: "DELETE" }),
};

export const evaluationApi = {
  criteria: () => request<Criterion[]>("/criteria"),
  start: (startupId: number) => request<Evaluation>(`/startups/${startupId}/evaluations`, { method: "POST" }),
  latest: (startupId: number) => request<Evaluation>(`/startups/${startupId}/evaluations/latest`),
  review: (startupId: number) => request<Review>(`/startups/${startupId}/review`),
  saveReview: (
    startupId: number,
    data: { final_score: number; comment: string; overrides: { criterion_id: number; mentor_score: number }[] },
  ) => request<Review>(`/startups/${startupId}/review`, { method: "PUT", body: data }),
};

export const adminApi = {
  users: (query: { q?: string; role?: Role | ""; page?: number; size?: number }) =>
    request<Page<User>>("/admin/users", { query }),
  updateUser: (id: number, data: Partial<Pick<User, "role" | "is_active" | "full_name">>) =>
    request<User>(`/admin/users/${id}`, { method: "PATCH", body: data }),
  deleteUser: (id: number) => request<void>(`/admin/users/${id}`, { method: "DELETE" }),
  stats: () =>
    request<{ users_by_role: Record<string, number>; startups_by_status: Record<string, number> }>("/admin/stats"),
};
