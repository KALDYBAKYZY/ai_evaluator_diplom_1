import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { errorMessage } from "../../api/client";
import { courseApi } from "../../api/endpoints";
import type { Assignment } from "../../api/types";
import { Button } from "../../components/ui/Button";
import { ConfirmDialog } from "../../components/ui/Modal";
import { Card, PageHeader } from "../../components/ui/PageHeader";
import { LoadingState } from "../../components/ui/Spinner";
import { EmptyState, ErrorState } from "../../components/ui/States";
import { useToast } from "../../components/ui/Toast";
import { formatDate } from "../../labels";
import { useAuth } from "../auth/AuthContext";
import { ItemFormModal } from "./ItemFormModal";

type Dialog =
  | { kind: "editCourse" }
  | { kind: "deleteCourse" }
  | { kind: "newAssignment" }
  | { kind: "editAssignment"; item: Assignment }
  | { kind: "deleteAssignment"; item: Assignment }
  | null;

function toDateInput(value: string | null): string {
  return value ? value.slice(0, 10) : "";
}

function fromDateInput(value?: string): string | null {
  return value ? new Date(`${value}T23:59:00`).toISOString() : null;
}

export function CourseDetailPage() {
  const id = Number(useParams().id);
  const { user, hasRole } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const queryClient = useQueryClient();
  const [dialog, setDialog] = useState<Dialog>(null);

  const course = useQuery({ queryKey: ["course", id], queryFn: () => courseApi.get(id) });
  const assignments = useQuery({ queryKey: ["assignments", id], queryFn: () => courseApi.assignments(id) });

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ["course", id] });
    queryClient.invalidateQueries({ queryKey: ["assignments", id] });
    queryClient.invalidateQueries({ queryKey: ["courses"] });
  };

  const deleteCourse = useMutation({
    mutationFn: () => courseApi.remove(id),
    onSuccess: () => {
      toast.success("Курс удалён");
      queryClient.invalidateQueries({ queryKey: ["courses"] });
      navigate("/courses");
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  const deleteAssignment = useMutation({
    mutationFn: (assignmentId: number) => courseApi.removeAssignment(assignmentId),
    onSuccess: () => {
      toast.success("Задание удалено");
      setDialog(null);
      refresh();
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  if (course.isLoading) return <LoadingState />;
  if (course.isError) return <ErrorState error={course.error} onRetry={() => course.refetch()} />;
  if (!course.data) return null;

  const canManage = hasRole("admin") || (hasRole("mentor") && course.data.mentor.id === user?.id);
  const isStudent = hasRole("student");

  return (
    <>
      <nav className="mb-3 text-sm" aria-label="Навигация">
        <Link to="/courses" className="text-brand-700 hover:underline">
          ← Все курсы
        </Link>
      </nav>
      <PageHeader
        title={course.data.title}
        subtitle={`Преподаватель: ${course.data.mentor.full_name}`}
        actions={
          canManage && (
            <>
              <Button variant="secondary" onClick={() => setDialog({ kind: "editCourse" })}>
                Изменить
              </Button>
              <Button variant="danger" onClick={() => setDialog({ kind: "deleteCourse" })}>
                Удалить
              </Button>
            </>
          )
        }
      />
      {course.data.description && (
        <Card className="mb-6">
          <p className="whitespace-pre-line text-sm text-slate-700">{course.data.description}</p>
        </Card>
      )}

      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-lg font-semibold">Задания</h2>
        {canManage && <Button onClick={() => setDialog({ kind: "newAssignment" })}>Добавить задание</Button>}
      </div>

      {assignments.isLoading && <LoadingState />}
      {assignments.isError && <ErrorState error={assignments.error} onRetry={() => assignments.refetch()} />}
      {assignments.data && assignments.data.length === 0 && (
        <EmptyState title="Заданий пока нет" text={canManage ? "Добавьте первое задание" : undefined} />
      )}
      {assignments.data && assignments.data.length > 0 && (
        <ul className="space-y-3">
          {assignments.data.map((a) => (
            <li key={a.id}>
              <Card>
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <h3 className="font-medium text-slate-900">{a.title}</h3>
                    {a.description && <p className="mt-1 text-sm text-slate-600">{a.description}</p>}
                    <p className="mt-2 text-xs text-slate-500">
                      Дедлайн: {formatDate(a.deadline)} · Отправлено стартапов: {a.startups_count}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {isStudent && (
                      <Link
                        to={`/startups/new?assignment=${a.id}`}
                        className="rounded-lg bg-brand-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-brand-700"
                      >
                        Отправить стартап
                      </Link>
                    )}
                    {!isStudent && (
                      <Link
                        to={`/startups?assignment_id=${a.id}`}
                        className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
                      >
                        Работы
                      </Link>
                    )}
                    {canManage && (
                      <>
                        <Button variant="secondary" size="sm" onClick={() => setDialog({ kind: "editAssignment", item: a })}>
                          Изменить
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => setDialog({ kind: "deleteAssignment", item: a })}>
                          Удалить
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}

      <ItemFormModal
        open={dialog?.kind === "editCourse"}
        title="Изменить курс"
        initial={{ title: course.data.title, description: course.data.description }}
        onClose={() => setDialog(null)}
        onSubmit={async (v) => {
          await courseApi.update(id, { title: v.title, description: v.description });
          toast.success("Курс сохранён");
          refresh();
        }}
      />
      <ItemFormModal
        open={dialog?.kind === "newAssignment"}
        title="Новое задание"
        withDeadline
        onClose={() => setDialog(null)}
        onSubmit={async (v) => {
          await courseApi.createAssignment(id, { title: v.title, description: v.description, deadline: fromDateInput(v.deadline) });
          toast.success("Задание добавлено");
          refresh();
        }}
      />
      <ItemFormModal
        open={dialog?.kind === "editAssignment"}
        title="Изменить задание"
        withDeadline
        initial={
          dialog?.kind === "editAssignment"
            ? { title: dialog.item.title, description: dialog.item.description, deadline: toDateInput(dialog.item.deadline) }
            : undefined
        }
        onClose={() => setDialog(null)}
        onSubmit={async (v) => {
          if (dialog?.kind !== "editAssignment") return;
          await courseApi.updateAssignment(dialog.item.id, {
            title: v.title,
            description: v.description,
            deadline: fromDateInput(v.deadline),
          });
          toast.success("Задание сохранено");
          refresh();
        }}
      />
      <ConfirmDialog
        open={dialog?.kind === "deleteCourse"}
        title="Удалить курс?"
        text="Будут удалены все задания и отправленные стартапы этого курса. Это действие нельзя отменить."
        loading={deleteCourse.isPending}
        onConfirm={() => deleteCourse.mutate()}
        onClose={() => setDialog(null)}
      />
      <ConfirmDialog
        open={dialog?.kind === "deleteAssignment"}
        title="Удалить задание?"
        text="Все стартапы, отправленные на это задание, тоже будут удалены."
        loading={deleteAssignment.isPending}
        onConfirm={() => dialog?.kind === "deleteAssignment" && deleteAssignment.mutate(dialog.item.id)}
        onClose={() => setDialog(null)}
      />
    </>
  );
}
