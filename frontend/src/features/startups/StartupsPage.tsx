import { Link, useSearchParams } from "react-router-dom";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { startupApi } from "../../api/endpoints";
import type { StartupStage, StartupStatus } from "../../api/types";
import { Badge } from "../../components/ui/Badge";
import { PageHeader } from "../../components/ui/PageHeader";
import { Pagination } from "../../components/ui/Pagination";
import { SearchBox } from "../../components/ui/SearchBox";
import { LoadingState } from "../../components/ui/Spinner";
import { EmptyState, ErrorState } from "../../components/ui/States";
import { formatDate, formatScore, stageLabels, statusLabels, statusTone } from "../../labels";
import { useAuth } from "../auth/AuthContext";

const sortOptions = [
  { value: "created_at:desc", label: "Сначала новые" },
  { value: "created_at:asc", label: "Сначала старые" },
  { value: "title:asc", label: "По названию А–Я" },
  { value: "title:desc", label: "По названию Я–А" },
  { value: "status:asc", label: "По статусу" },
];

const selectClass =
  "rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100";

export function StartupsPage() {
  const { hasRole } = useAuth();
  const [params, setParams] = useSearchParams();
  const q = params.get("q") ?? "";
  const status = (params.get("status") ?? "") as StartupStatus | "";
  const stage = (params.get("stage") ?? "") as StartupStage | "";
  const sortValue = params.get("sort") ?? "created_at:desc";
  const page = Number(params.get("page") ?? 1);
  const assignmentId = params.get("assignment_id") ? Number(params.get("assignment_id")) : undefined;
  const [sort, order] = sortValue.split(":") as [string, "asc" | "desc"];

  const update = (changes: Record<string, string>) => {
    const next = new URLSearchParams(params);
    Object.entries(changes).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    if (!("page" in changes)) next.delete("page");
    setParams(next);
  };

  const query = useQuery({
    queryKey: ["startups", { q, status, stage, sort, order, page, assignmentId }],
    queryFn: () => startupApi.list({ q, status, stage, sort, order, page, size: 10, assignment_id: assignmentId }),
    placeholderData: keepPreviousData,
  });

  const hasFilters = !!(q || status || stage || assignmentId);
  const isStudent = hasRole("student");

  return (
    <>
      <PageHeader
        title={isStudent ? "Мои стартапы" : "Стартапы студентов"}
        subtitle={isStudent ? "Ваши отправленные проекты и их оценки" : "Работы студентов на ваших курсах"}
        actions={
          isStudent && (
            <Link to="/courses" className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700">
              Отправить новый
            </Link>
          )
        }
      />

      <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center">
        <SearchBox label="Поиск стартапов" placeholder="Название или проблема" initial={q} onSearch={(v) => update({ q: v })} />
        <div className="flex flex-wrap gap-2">
          <label className="sr-only" htmlFor="filter-status">
            Статус
          </label>
          <select id="filter-status" className={selectClass} value={status} onChange={(e) => update({ status: e.target.value })}>
            <option value="">Все статусы</option>
            {Object.entries(statusLabels).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
          <label className="sr-only" htmlFor="filter-stage">
            Стадия
          </label>
          <select id="filter-stage" className={selectClass} value={stage} onChange={(e) => update({ stage: e.target.value })}>
            <option value="">Все стадии</option>
            {Object.entries(stageLabels).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
          <label className="sr-only" htmlFor="sort">
            Сортировка
          </label>
          <select id="sort" className={selectClass} value={sortValue} onChange={(e) => update({ sort: e.target.value })}>
            {sortOptions.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
      </div>
      {assignmentId && (
        <p className="mb-4 text-sm text-slate-600">
          Показаны работы по одному заданию.{" "}
          <button type="button" className="font-medium text-brand-700 hover:underline" onClick={() => update({ assignment_id: "" })}>
            Показать все
          </button>
        </p>
      )}

      {query.isLoading && <LoadingState />}
      {query.isError && <ErrorState error={query.error} onRetry={() => query.refetch()} />}
      {query.data && query.data.items.length === 0 && (
        <EmptyState
          title={hasFilters ? "Ничего не найдено" : "Стартапов пока нет"}
          text={hasFilters ? "Измените фильтры или запрос" : isStudent ? "Выберите курс и задание, чтобы отправить стартап" : "Студенты ещё не отправили работы"}
        />
      )}
      {query.data && query.data.items.length > 0 && (
        <>
          <div className="hidden overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm md:block">
            <table className="w-full text-left text-sm">
              <caption className="sr-only">Список стартапов</caption>
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th scope="col" className="px-4 py-3">Стартап</th>
                  {!isStudent && <th scope="col" className="px-4 py-3">Автор</th>}
                  <th scope="col" className="px-4 py-3">Задание</th>
                  <th scope="col" className="px-4 py-3">Статус</th>
                  <th scope="col" className="px-4 py-3">Балл ИИ</th>
                  <th scope="col" className="px-4 py-3">Итог</th>
                  <th scope="col" className="px-4 py-3">Дата</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {query.data.items.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <Link to={`/startups/${s.id}`} className="font-medium text-brand-700 hover:underline">
                        {s.title}
                      </Link>
                      <div className="text-xs text-slate-500">{stageLabels[s.stage]}</div>
                    </td>
                    {!isStudent && <td className="px-4 py-3 text-slate-700">{s.owner.full_name}</td>}
                    <td className="px-4 py-3 text-slate-700">{s.assignment_title}</td>
                    <td className="px-4 py-3">
                      <Badge tone={statusTone[s.status]}>{statusLabels[s.status]}</Badge>
                    </td>
                    <td className="px-4 py-3 font-medium">{formatScore(s.last_score)}</td>
                    <td className="px-4 py-3 font-medium">{formatScore(s.final_score)}</td>
                    <td className="px-4 py-3 text-slate-500">{formatDate(s.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <ul className="space-y-3 md:hidden">
            {query.data.items.map((s) => (
              <li key={s.id}>
                <Link to={`/startups/${s.id}`} className="block rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-medium text-slate-900">{s.title}</span>
                    <Badge tone={statusTone[s.status]}>{statusLabels[s.status]}</Badge>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    {s.assignment_title} · {stageLabels[s.stage]}
                    {!isStudent && ` · ${s.owner.full_name}`}
                  </p>
                  <p className="mt-2 text-sm">
                    ИИ: <b>{formatScore(s.last_score)}</b> · Итог: <b>{formatScore(s.final_score)}</b>
                  </p>
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-6">
            <Pagination
              page={query.data.page}
              pages={query.data.pages}
              total={query.data.total}
              onChange={(p) => update({ page: String(p) })}
            />
          </div>
        </>
      )}
    </>
  );
}
