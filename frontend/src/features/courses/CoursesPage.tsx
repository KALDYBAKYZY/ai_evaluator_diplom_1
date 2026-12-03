import { useState } from "react";
import { Link } from "react-router-dom";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { courseApi } from "../../api/endpoints";
import { Button } from "../../components/ui/Button";
import { PageHeader } from "../../components/ui/PageHeader";
import { Pagination } from "../../components/ui/Pagination";
import { LoadingState } from "../../components/ui/Spinner";
import { EmptyState, ErrorState } from "../../components/ui/States";
import { useToast } from "../../components/ui/Toast";
import { useAuth } from "../auth/AuthContext";
import { ItemFormModal } from "./ItemFormModal";
import { SearchBox } from "../../components/ui/SearchBox";

export function CoursesPage() {
  const { hasRole } = useAuth();
  const toast = useToast();
  const queryClient = useQueryClient();
  const [q, setQ] = useState("");
  const [mine, setMine] = useState(false);
  const [page, setPage] = useState(1);
  const [creating, setCreating] = useState(false);
  const canCreate = hasRole("mentor", "admin");

  const query = useQuery({
    queryKey: ["courses", { q, mine, page }],
    queryFn: () => courseApi.list({ q, mine, page, size: 9 }),
    placeholderData: keepPreviousData,
  });

  const create = useMutation({
    mutationFn: courseApi.create,
    onSuccess: () => {
      toast.success("Курс создан");
      queryClient.invalidateQueries({ queryKey: ["courses"] });
    },
  });

  return (
    <>
      <PageHeader
        title="Курсы"
        subtitle="Курсы и задания, на которые студенты отправляют стартапы"
        actions={canCreate && <Button onClick={() => setCreating(true)}>Создать курс</Button>}
      />
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center">
        <SearchBox
          label="Поиск курсов"
          placeholder="Название курса"
          onSearch={(value) => {
            setQ(value);
            setPage(1);
          }}
        />
        {hasRole("mentor") && (
          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              className="h-4 w-4 accent-brand-600"
              checked={mine}
              onChange={(e) => {
                setMine(e.target.checked);
                setPage(1);
              }}
            />
            Только мои курсы
          </label>
        )}
      </div>

      {query.isLoading && <LoadingState />}
      {query.isError && <ErrorState error={query.error} onRetry={() => query.refetch()} />}
      {query.data && query.data.items.length === 0 && (
        <EmptyState
          title={q ? "Ничего не найдено" : "Курсов пока нет"}
          text={q ? "Попробуйте изменить запрос" : canCreate ? "Создайте первый курс" : "Преподаватель ещё не создал курсы"}
        />
      )}
      {query.data && query.data.items.length > 0 && (
        <>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {query.data.items.map((course) => (
              <li key={course.id}>
                <Link
                  to={`/courses/${course.id}`}
                  className="flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-brand-500 hover:shadow"
                >
                  <h2 className="font-semibold text-slate-900">{course.title}</h2>
                  <p className="mt-2 line-clamp-3 flex-1 text-sm text-slate-600">{course.description || "Без описания"}</p>
                  <div className="mt-4 flex items-center justify-between text-xs text-slate-500">
                    <span>{course.mentor.full_name}</span>
                    <span>Заданий: {course.assignments_count}</span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-6">
            <Pagination page={query.data.page} pages={query.data.pages} total={query.data.total} onChange={setPage} />
          </div>
        </>
      )}

      <ItemFormModal
        open={creating}
        title="Новый курс"
        onClose={() => setCreating(false)}
        onSubmit={(v) => create.mutateAsync({ title: v.title, description: v.description })}
      />
    </>
  );
}
