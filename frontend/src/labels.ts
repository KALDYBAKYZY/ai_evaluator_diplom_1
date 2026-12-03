import type { Role, StartupStage, StartupStatus } from "./api/types";

export const roleLabels: Record<Role, string> = {
  student: "Студент",
  mentor: "Преподаватель",
  admin: "Администратор",
};

export const stageLabels: Record<StartupStage, string> = {
  idea: "Идея",
  prototype: "Прототип",
  mvp: "MVP",
  growth: "Рост",
};

export const statusLabels: Record<StartupStatus, string> = {
  submitted: "Отправлен",
  evaluating: "Оценивается ИИ",
  evaluated: "Оценён ИИ",
  reviewed: "Проверен преподавателем",
  error: "Ошибка оценки",
};

export const statusTone: Record<StartupStatus, "gray" | "blue" | "amber" | "green" | "red"> = {
  submitted: "gray",
  evaluating: "blue",
  evaluated: "amber",
  reviewed: "green",
  error: "red",
};

export function formatDate(value: string | null): string {
  if (!value) return "—";
  return new Date(value).toLocaleDateString("ru-RU", { day: "2-digit", month: "long", year: "numeric" });
}

export function formatScore(value: number | null | undefined): string {
  return value === null || value === undefined ? "—" : value.toFixed(2);
}
