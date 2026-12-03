export type Role = "student" | "mentor" | "admin";
export type StartupStage = "idea" | "prototype" | "mvp" | "growth";
export type StartupStatus = "submitted" | "evaluating" | "evaluated" | "reviewed" | "error";
export type EvaluationStatus = "pending" | "done" | "failed";

export interface User {
  id: number;
  email: string;
  full_name: string;
  role: Role;
  is_active: boolean;
  created_at: string;
}

export interface UserShort {
  id: number;
  full_name: string;
  email: string;
}

export interface Page<T> {
  items: T[];
  total: number;
  page: number;
  size: number;
  pages: number;
}

export interface Course {
  id: number;
  title: string;
  description: string;
  mentor: UserShort;
  assignments_count: number;
  created_at: string;
}

export interface Assignment {
  id: number;
  course_id: number;
  course_title: string;
  title: string;
  description: string;
  deadline: string | null;
  startups_count: number;
  created_at: string;
}

export interface StartupListItem {
  id: number;
  title: string;
  stage: StartupStage;
  status: StartupStatus;
  assignment_id: number;
  assignment_title: string;
  course_title: string;
  owner: UserShort;
  last_score: number | null;
  final_score: number | null;
  created_at: string;
  updated_at: string;
}

export interface Startup extends StartupListItem {
  problem: string;
  solution: string;
  market: string;
  business_model: string;
  team: string;
  file_name: string | null;
  slides_count: number;
  course_id: number;
  can_edit: boolean;
  can_review: boolean;
}

export interface Criterion {
  id: number;
  key: string;
  name: string;
  description: string;
  weight: number;
  agent_name: string;
}

export interface CriterionScore {
  id: number;
  criterion: Criterion;
  score: number;
  mentor_score: number | null;
  justification: string;
  quote: string;
  slide: number | null;
  quote_verified: boolean;
}

export interface Evaluation {
  id: number;
  startup_id: number;
  mode: string;
  status: EvaluationStatus;
  provider: string;
  model: string;
  total_score: number | null;
  percent: number | null;
  summary: string;
  strengths: string[];
  weaknesses: string[];
  recommendations: string[];
  error: string | null;
  duration_ms: number | null;
  scores: CriterionScore[];
  created_at: string;
}

export interface Review {
  id: number;
  startup_id: number;
  final_score: number;
  comment: string;
  mentor: UserShort;
  created_at: string;
  updated_at: string;
}

export interface FieldError {
  field: string;
  label: string;
  message: string;
}
