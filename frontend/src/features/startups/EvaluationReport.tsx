import type { Evaluation } from "../../api/types";
import { Badge } from "../../components/ui/Badge";
import { Card } from "../../components/ui/PageHeader";
import { ScoreBar } from "../../components/ui/ScoreBar";
import { formatScore } from "../../labels";

function slideLabel(slide: number | null): string {
  if (slide === null) return "";
  return slide === 0 ? "Анкета" : `Слайд ${slide}`;
}

function ListBlock({ title, items, tone }: { title: string; items: string[]; tone: string }) {
  if (!items.length) return null;
  return (
    <div>
      <h4 className={`mb-2 text-sm font-semibold ${tone}`}>{title}</h4>
      <ul className="list-disc space-y-1 pl-5 text-sm text-slate-700">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  );
}

export function EvaluationReport({ evaluation }: { evaluation: Evaluation }) {
  const verified = evaluation.scores.filter((s) => s.quote_verified).length;
  return (
    <div className="space-y-4">
      <Card>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm text-slate-500">Предварительная оценка ИИ (взвешенная)</p>
            <p className="text-4xl font-semibold text-slate-900">
              {formatScore(evaluation.total_score)}
              <span className="text-lg font-normal text-slate-400"> / 5</span>
            </p>
            <p className="text-sm text-slate-500">{evaluation.percent}% · 5 агентов</p>
          </div>
          <div className="flex flex-wrap gap-2 text-xs">
            <Badge tone="brand">Модель: {evaluation.model}</Badge>
            <Badge tone={verified === evaluation.scores.length ? "green" : "amber"}>
              Цитаты подтверждены: {verified}/{evaluation.scores.length}
            </Badge>
            {evaluation.duration_ms !== null && <Badge>Время: {(evaluation.duration_ms / 1000).toFixed(1)} с</Badge>}
          </div>
        </div>
        {evaluation.summary && <p className="mt-4 text-sm text-slate-700">{evaluation.summary}</p>}
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          <ListBlock title="Сильные стороны" items={evaluation.strengths} tone="text-emerald-700" />
          <ListBlock title="Слабые стороны" items={evaluation.weaknesses} tone="text-red-700" />
          <ListBlock title="Рекомендации" items={evaluation.recommendations} tone="text-brand-700" />
        </div>
      </Card>

      <ul className="grid gap-4 md:grid-cols-2">
        {evaluation.scores.map((s) => (
          <li key={s.id}>
            <Card className="h-full">
              <div className="mb-2 flex items-start justify-between gap-3">
                <div>
                  <h4 className="font-semibold text-slate-900">{s.criterion.name}</h4>
                  <p className="text-xs text-slate-500">
                    {s.criterion.agent_name} · вес {s.criterion.weight}%
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xl font-semibold">{s.score}/5</p>
                  {s.mentor_score !== null && <p className="text-xs text-emerald-700">Преподаватель: {s.mentor_score}/5</p>}
                </div>
              </div>
              <ScoreBar score={s.mentor_score ?? s.score} label={`${s.criterion.name}: ${s.mentor_score ?? s.score} из 5`} />
              <p className="mt-3 text-sm text-slate-700">{s.justification}</p>
              {s.quote ? (
                <figure className="mt-3 rounded-lg bg-slate-50 p-3">
                  <blockquote className="text-sm italic text-slate-700">«{s.quote}»</blockquote>
                  <figcaption className="mt-2 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span>{slideLabel(s.slide)}</span>
                    {s.quote_verified ? (
                      <Badge tone="green">✓ Цитата найдена в материалах</Badge>
                    ) : (
                      <Badge tone="red">Цитата не найдена — проверьте вручную</Badge>
                    )}
                  </figcaption>
                </figure>
              ) : (
                <p className="mt-3 text-xs text-slate-500">Подтверждающая цитата не найдена: данных по критерию нет.</p>
              )}
            </Card>
          </li>
        ))}
      </ul>
    </div>
  );
}
