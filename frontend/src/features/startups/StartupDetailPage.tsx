import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ApiError, errorMessage } from "../../api/client";
import { evaluationApi, startupApi } from "../../api/endpoints";
import { config } from "../../config";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { ConfirmDialog } from "../../components/ui/Modal";
import { Card, PageHeader } from "../../components/ui/PageHeader";
import { LoadingState, Spinner } from "../../components/ui/Spinner";
import { EmptyState, ErrorState } from "../../components/ui/States";
import { useToast } from "../../components/ui/Toast";
import { formatDate, formatScore, stageLabels, statusLabels, statusTone } from "../../labels";
import { useAuth } from "../auth/AuthContext";
import { EvaluationReport } from "./EvaluationReport";
import { ReviewForm } from "./ReviewForm";

const sections: { key: "problem" | "solution" | "market" | "business_model" | "team"; label: string }[] = [
  { key: "problem", label: "Проблема" },
  { key: "solution", label: "Решение" },
  { key: "market", label: "Рынок и клиенты" },
  { key: "business_model", label: "Бизнес-модель" },
  { key: "team", label: "Команда" },
];

const notFound = (error: unknown) => error instanceof ApiError && error.status === 404;

export function StartupDetailPage() {
  const id = Number(useParams().id);
  const { user, hasRole } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const queryClient = useQueryClient();
  const [confirmDelete, setConfirmDelete] = useState(false);

  const startup = useQuery({
    queryKey: ["startup", id],
    queryFn: () => startupApi.get(id),
    refetchInterval: (q) => (q.state.data?.status === "evaluating" ? config.pollIntervalMs : false),
  });
  const isEvaluating = startup.data?.status === "evaluating";

  const evaluation = useQuery({
    queryKey: ["evaluation", id],
    queryFn: () => evaluationApi.latest(id),
    enabled: !!startup.data,
    retry: (count, error) => !notFound(error) && count < 2,
    refetchInterval: isEvaluating ? config.pollIntervalMs : false,
  });
  const review = useQuery({
    queryKey: ["review", id],
    queryFn: () => evaluationApi.review(id),
    enabled: !!startup.data,
    retry: (count, error) => !notFound(error) && count < 2,
  });

  const start = useMutation({
    mutationFn: () => evaluationApi.start(id),
    onSuccess: () => {
      toast.info("Оценка запущена. 5 агентов анализируют стартап");
      queryClient.invalidateQueries({ queryKey: ["startup", id] });
      queryClient.invalidateQueries({ queryKey: ["evaluation", id] });
      queryClient.invalidateQueries({ queryKey: ["startups"] });
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  const remove = useMutation({
    mutationFn: () => startupApi.remove(id),
    onSuccess: () => {
      toast.success("Стартап удалён");
      queryClient.invalidateQueries({ queryKey: ["startups"] });
      navigate("/startups");
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  const download = async () => {
    try {
      const blob = await startupApi.downloadFile(id);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = startup.data?.file_name ?? "presentation";
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };

  if (startup.isLoading) return <LoadingState />;
  if (startup.isError) return <ErrorState error={startup.error} onRetry={() => startup.refetch()} />;
  if (!startup.data) return null;
  const s = startup.data;

  const isOwner = s.owner.id === user?.id;
  const canEvaluate = !isEvaluating && (isOwner ? s.status !== "reviewed" : !hasRole("student"));
  const canDelete = !isEvaluating && (hasRole("admin") || (isOwner && s.status !== "reviewed"));
  const evalData = evaluation.data;
  const showReviewForm = s.can_review && evalData?.status === "done";

  return (
    <>
      <nav className="mb-3 text-sm" aria-label="Навигация">
        <Link to="/startups" className="text-brand-700 hover:underline">
          ← К списку стартапов
        </Link>
      </nav>
      <PageHeader
        title={s.title}
        subtitle={
          <span className="flex flex-wrap items-center gap-2">
            <Badge tone={statusTone[s.status]}>{statusLabels[s.status]}</Badge>
            <Badge>{stageLabels[s.stage]}</Badge>
            <span>
              {s.owner.full_name} · {s.course_title} · {s.assignment_title} · {formatDate(s.created_at)}
            </span>
          </span>
        }
        actions={
          <>
            {canEvaluate && (
              <Button onClick={() => start.mutate()} loading={start.isPending}>
                {evalData ? "Оценить заново" : "Запустить оценку ИИ"}
              </Button>
            )}
            {s.can_edit && (
              <Link
                to={`/startups/${s.id}/edit`}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50"
              >
                Изменить
              </Link>
            )}
            {canDelete && (
              <Button variant="danger" onClick={() => setConfirmDelete(true)}>
                Удалить
              </Button>
            )}
          </>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-6">
          <section aria-labelledby="eval-title">
            <h2 id="eval-title" className="mb-3 text-lg font-semibold">
              Оценка ИИ-агентов
            </h2>
            {isEvaluating && (
              <Card>
                <div className="flex items-center gap-3 text-brand-700" role="status" aria-live="polite">
                  <Spinner />
                  <div>
                    <p className="font-medium text-slate-900">Идёт оценка...</p>
                    <p className="text-sm text-slate-500">Агенты рынка, бизнес-модели, финансов, технологии и инноваций анализируют материалы.</p>
                  </div>
                </div>
              </Card>
            )}
            {!isEvaluating && evaluation.isLoading && <LoadingState text="Загружаем оценку..." />}
            {!isEvaluating && evaluation.isError && notFound(evaluation.error) && (
              <EmptyState title="Оценки ещё нет" text={canEvaluate ? "Нажмите «Запустить оценку ИИ», чтобы получить предварительный балл." : undefined} />
            )}
            {!isEvaluating && evaluation.isError && !notFound(evaluation.error) && (
              <ErrorState error={evaluation.error} onRetry={() => evaluation.refetch()} />
            )}
            {!isEvaluating && evalData?.status === "failed" && (
              <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-800">
                <p className="font-medium">Оценка завершилась с ошибкой</p>
                <p className="mt-1">{evalData.error}</p>
              </div>
            )}
            {!isEvaluating && evalData?.status === "done" && <EvaluationReport evaluation={evalData} />}
          </section>

          {showReviewForm && evalData && <ReviewForm startupId={id} evaluation={evalData} review={review.data} />}

          <section aria-labelledby="info-title">
            <h2 id="info-title" className="mb-3 text-lg font-semibold">
              Анкета стартапа
            </h2>
            <Card>
              <dl className="space-y-4">
                {sections.map(({ key, label }) => (
                  <div key={key}>
                    <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</dt>
                    <dd className="mt-1 whitespace-pre-line text-sm text-slate-800">{s[key] || "Не указано"}</dd>
                  </div>
                ))}
              </dl>
            </Card>
          </section>
        </div>

        <aside className="space-y-4">
          <Card>
            <h2 className="text-sm font-semibold text-slate-700">Итоговая оценка</h2>
            {review.data ? (
              <>
                <p className="mt-2 text-3xl font-semibold text-emerald-700">
                  {formatScore(review.data.final_score)} <span className="text-base font-normal text-slate-400">/ 5</span>
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {review.data.mentor.full_name} · {formatDate(review.data.updated_at)}
                </p>
                {review.data.comment && <p className="mt-3 whitespace-pre-line text-sm text-slate-700">{review.data.comment}</p>}
              </>
            ) : (
              <p className="mt-2 text-sm text-slate-500">Преподаватель ещё не утвердил оценку.</p>
            )}
          </Card>
          <Card>
            <h2 className="text-sm font-semibold text-slate-700">Презентация</h2>
            {s.file_name ? (
              <>
                <p className="mt-2 break-all text-sm text-slate-800">{s.file_name}</p>
                <p className="text-xs text-slate-500">Слайдов прочитано: {s.slides_count}</p>
                <Button variant="secondary" size="sm" className="mt-3" onClick={download}>
                  Скачать
                </Button>
              </>
            ) : (
              <p className="mt-2 text-sm text-slate-500">Файл не загружен. Оценка строится по анкете.</p>
            )}
          </Card>
        </aside>
      </div>

      <ConfirmDialog
        open={confirmDelete}
        title="Удалить стартап?"
        text="Стартап, файл и все оценки будут удалены. Это действие нельзя отменить."
        loading={remove.isPending}
        onConfirm={() => remove.mutate()}
        onClose={() => setConfirmDelete(false)}
      />
    </>
  );
}
