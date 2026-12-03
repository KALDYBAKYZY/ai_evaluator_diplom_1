import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useQueryClient } from "@tanstack/react-query";
import { errorMessage } from "../../api/client";
import { evaluationApi } from "../../api/endpoints";
import type { Evaluation, Review } from "../../api/types";
import { Button } from "../../components/ui/Button";
import { TextArea, TextField } from "../../components/ui/Field";
import { Card } from "../../components/ui/PageHeader";
import { InlineError } from "../../components/ui/States";
import { useToast } from "../../components/ui/Toast";

const schema = z.object({
  final_score: z.coerce.number({ invalid_type_error: "Введите число" }).min(1, "Минимум 1").max(5, "Максимум 5"),
  comment: z.string().max(5000, "Слишком длинный комментарий"),
});
type FormValues = z.infer<typeof schema>;

interface Props {
  startupId: number;
  evaluation: Evaluation;
  review: Review | undefined;
}

export function ReviewForm({ startupId, evaluation, review }: Props) {
  const toast = useToast();
  const queryClient = useQueryClient();
  const [serverError, setServerError] = useState<string | null>(null);
  const [overrides, setOverrides] = useState<Record<number, number>>({});
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema) });

  useEffect(() => {
    reset({ final_score: review?.final_score ?? evaluation.total_score ?? 3, comment: review?.comment ?? "" });
    const initial: Record<number, number> = {};
    evaluation.scores.forEach((s) => (initial[s.criterion.id] = s.mentor_score ?? s.score));
    setOverrides(initial);
  }, [evaluation, review, reset]);

  const onSubmit = async (values: FormValues) => {
    setServerError(null);
    try {
      await evaluationApi.saveReview(startupId, {
        final_score: values.final_score,
        comment: values.comment,
        overrides: Object.entries(overrides).map(([criterion_id, mentor_score]) => ({
          criterion_id: Number(criterion_id),
          mentor_score,
        })),
      });
      toast.success("Итоговая оценка сохранена");
      queryClient.invalidateQueries({ queryKey: ["startup", startupId] });
      queryClient.invalidateQueries({ queryKey: ["evaluation", startupId] });
      queryClient.invalidateQueries({ queryKey: ["review", startupId] });
      queryClient.invalidateQueries({ queryKey: ["startups"] });
    } catch (error) {
      setServerError(errorMessage(error));
    }
  };

  return (
    <Card>
      <h3 className="text-lg font-semibold">Решение преподавателя</h3>
      <p className="mb-4 text-sm text-slate-500">ИИ даёт только предварительную оценку. Проверьте баллы и поставьте итоговую.</p>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <InlineError message={serverError} />
        <fieldset>
          <legend className="mb-2 text-sm font-medium text-slate-700">Баллы по критериям</legend>
          <div className="grid gap-3 sm:grid-cols-2">
            {evaluation.scores.map((s) => (
              <label key={s.id} className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 px-3 py-2 text-sm">
                <span>
                  {s.criterion.name} <span className="text-xs text-slate-400">(ИИ: {s.score})</span>
                </span>
                <select
                  className="rounded-md border border-slate-300 px-2 py-1"
                  value={overrides[s.criterion.id] ?? s.score}
                  onChange={(e) => setOverrides((prev) => ({ ...prev, [s.criterion.id]: Number(e.target.value) }))}
                  aria-label={`Балл преподавателя: ${s.criterion.name}`}
                >
                  {[1, 2, 3, 4, 5].map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </div>
        </fieldset>
        <TextField
          label="Итоговый балл (1–5)"
          type="number"
          step="0.1"
          min={1}
          max={5}
          error={errors.final_score?.message}
          {...register("final_score")}
        />
        <TextArea label="Комментарий для студента" rows={4} error={errors.comment?.message} {...register("comment")} />
        <div className="flex justify-end">
          <Button type="submit" loading={isSubmitting}>
            {review ? "Обновить оценку" : "Утвердить оценку"}
          </Button>
        </div>
      </form>
    </Card>
  );
}
