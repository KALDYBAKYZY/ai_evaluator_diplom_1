import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { startupApi } from "../api/endpoints";
import { Badge } from "../components/ui/Badge";
import { Card, PageHeader } from "../components/ui/PageHeader";
import { LoadingState } from "../components/ui/Spinner";
import { EmptyState, ErrorState } from "../components/ui/States";
import { useAuth } from "../features/auth/AuthContext";
import { formatScore, roleLabels, statusLabels, statusTone } from "../labels";

const steps = {
  student: ["Выберите курс и задание", "Заполните анкету и загрузите презентацию", "Запустите оценку 5 ИИ-агентов", "Дождитесь итоговой оценки преподавателя"],
  mentor: ["Создайте курс и задания", "Студенты отправляют стартапы", "Изучите оценку ИИ и цитаты из материалов", "Утвердите или измените итоговый балл"],
  admin: ["Управляйте пользователями и ролями", "Блокируйте нарушителей", "Следите за статистикой системы", "Имеете доступ ко всем курсам и стартапам"],
};

export function DashboardPage() {
  const { user } = useAuth();
  const recent = useQuery({ queryKey: ["startups", "recent"], queryFn: () => startupApi.list({ page: 1, size: 5 }) });
  const toReview = useQuery({
    queryKey: ["startups", "to-review"],
    queryFn: () => startupApi.list({ status: "evaluated", page: 1, size: 1 }),
    enabled: user?.role !== "student",
  });
  if (!user) return null;

  return (
    <>
      <PageHeader title={`Здравствуйте, ${user.full_name.split(" ")[0]}!`} subtitle={`Роль: ${roleLabels[user.role]}`} />
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <section aria-labelledby="recent-title">
          <h2 id="recent-title" className="mb-3 text-lg font-semibold">
            Последние стартапы
          </h2>
          {recent.isLoading && <LoadingState />}
          {recent.isError && <ErrorState error={recent.error} onRetry={() => recent.refetch()} />}
          {recent.data && recent.data.items.length === 0 && (
            <EmptyState
              title="Пока пусто"
              text={user.role === "student" ? "Отправьте свой первый стартап" : "Студенты ещё не отправили работы"}
              action={
                user.role === "student" && (
                  <Link to="/courses" className="font-medium text-brand-700 hover:underline">
                    Перейти к курсам
                  </Link>
                )
              }
            />
          )}
          {recent.data && recent.data.items.length > 0 && (
            <ul className="space-y-3">
              {recent.data.items.map((s) => (
                <li key={s.id}>
                  <Link to={`/startups/${s.id}`} className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 hover:border-brand-500">
                    <div>
                      <p className="font-medium text-slate-900">{s.title}</p>
                      <p className="text-xs text-slate-500">
                        {s.owner.full_name} · {s.assignment_title}
                      </p>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <Badge tone={statusTone[s.status]}>{statusLabels[s.status]}</Badge>
                      <span className="text-xs text-slate-500">ИИ: {formatScore(s.last_score)}</span>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
        <aside className="space-y-4">
          {user.role !== "student" && toReview.data && (
            <Card>
              <p className="text-sm text-slate-500">Ждут вашей проверки</p>
              <p className="text-3xl font-semibold text-amber-600">{toReview.data.total}</p>
              <Link to="/startups?status=evaluated" className="mt-2 inline-block text-sm font-medium text-brand-700 hover:underline">
                Открыть список
              </Link>
            </Card>
          )}
          <Card>
            <h2 className="mb-3 font-semibold">Как это работает</h2>
            <ol className="space-y-2 text-sm text-slate-700">
              {steps[user.role].map((step, i) => (
                <li key={step} className="flex gap-3">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-100 text-xs font-semibold text-brand-700">
                    {i + 1}
                  </span>
                  {step}
                </li>
              ))}
            </ol>
          </Card>
        </aside>
      </div>
    </>
  );
}
