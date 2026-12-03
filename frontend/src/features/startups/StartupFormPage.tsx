import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ApiError, errorMessage } from "../../api/client";
import { courseApi, startupApi } from "../../api/endpoints";
import { Button } from "../../components/ui/Button";
import { SelectField, TextArea, TextField } from "../../components/ui/Field";
import { Card, PageHeader } from "../../components/ui/PageHeader";
import { LoadingState } from "../../components/ui/Spinner";
import { EmptyState, ErrorState, InlineError } from "../../components/ui/States";
import { useToast } from "../../components/ui/Toast";
import { stageLabels } from "../../labels";
import { MAX_FILE_MB, startupSchema, validateFile } from "./startupSchema";
import type { StartupFormValues } from "./startupSchema";

const empty: StartupFormValues = {
  title: "",
  problem: "",
  solution: "",
  market: "",
  business_model: "",
  team: "",
  stage: "idea",
};

export function StartupFormPage() {
  const params = useParams();
  const editId = params.id ? Number(params.id) : null;
  const [search] = useSearchParams();
  const assignmentId = Number(search.get("assignment"));
  const navigate = useNavigate();
  const toast = useToast();
  const queryClient = useQueryClient();
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);

  const existing = useQuery({
    queryKey: ["startup", editId],
    queryFn: () => startupApi.get(editId as number),
    enabled: editId !== null,
  });
  const assignment = useQuery({
    queryKey: ["assignment", assignmentId],
    queryFn: () => courseApi.getAssignment(assignmentId),
    enabled: editId === null && assignmentId > 0,
  });

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<StartupFormValues>({ resolver: zodResolver(startupSchema), defaultValues: empty });

  useEffect(() => {
    if (existing.data) {
      const { title, problem, solution, market, business_model, team, stage } = existing.data;
      reset({ title, problem, solution, market, business_model, team, stage });
    }
  }, [existing.data, reset]);

  if (editId === null && !(assignmentId > 0)) {
    return (
      <EmptyState
        title="Задание не выбрано"
        text="Откройте курс и нажмите «Отправить стартап» у нужного задания."
        action={<Link to="/courses" className="font-medium text-brand-700 hover:underline">Перейти к курсам</Link>}
      />
    );
  }
  if (existing.isLoading || assignment.isLoading) return <LoadingState />;
  if (existing.isError) return <ErrorState error={existing.error} />;
  if (assignment.isError) return <ErrorState error={assignment.error} />;
  if (existing.data && !existing.data.can_edit) {
    return <EmptyState title="Редактирование недоступно" text="Стартап сейчас оценивается или уже проверен преподавателем." />;
  }

  const onSubmit = async (values: StartupFormValues) => {
    setServerError(null);
    const problem = validateFile(file);
    if (problem) {
      setFileError(problem);
      return;
    }
    try {
      let saved;
      if (editId !== null) {
        saved = await startupApi.update(editId, values);
        if (file) saved = await startupApi.replaceFile(editId, file);
        toast.success("Изменения сохранены");
      } else {
        saved = await startupApi.create(assignmentId, values, file);
        toast.success("Стартап отправлен");
      }
      queryClient.invalidateQueries({ queryKey: ["startups"] });
      queryClient.invalidateQueries({ queryKey: ["startup", saved.id] });
      navigate(`/startups/${saved.id}`);
    } catch (error) {
      if (error instanceof ApiError) {
        error.details.forEach((d) => {
          if (d.field in empty) setError(d.field as keyof StartupFormValues, { message: d.message });
        });
      }
      setServerError(errorMessage(error));
    }
  };

  const title = editId !== null ? "Редактирование стартапа" : "Отправка стартапа";
  const subtitle = editId !== null ? existing.data?.title : `${assignment.data?.course_title} · ${assignment.data?.title}`;

  return (
    <>
      <PageHeader title={title} subtitle={subtitle} />
      <Card>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
          <InlineError message={serverError} />
          <div className="grid gap-5 sm:grid-cols-[1fr_200px]">
            <TextField label="Название стартапа *" error={errors.title?.message} {...register("title")} />
            <SelectField label="Стадия" error={errors.stage?.message} {...register("stage")}>
              {Object.entries(stageLabels).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </SelectField>
          </div>
          <TextArea label="Проблема *" hint="Какую проблему решаете и для кого?" error={errors.problem?.message} {...register("problem")} />
          <TextArea label="Решение *" hint="Как продукт решает проблему?" error={errors.solution?.message} {...register("solution")} />
          <TextArea label="Рынок и клиенты" hint="Сегмент, размер рынка, конкуренты, интервью" error={errors.market?.message} {...register("market")} />
          <TextArea
            label="Бизнес-модель"
            hint="Кто платит, сколько и за что, каналы продаж, экономика"
            error={errors.business_model?.message}
            {...register("business_model")}
          />
          <TextArea label="Команда" rows={2} error={errors.team?.message} {...register("team")} />
          <div className="space-y-1">
            <label htmlFor="pitch-file" className="block text-sm font-medium text-slate-700">
              Презентация (PDF или PPTX, до {MAX_FILE_MB} МБ)
            </label>
            {existing.data?.file_name && !file && (
              <p className="text-xs text-slate-500">Сейчас загружен: {existing.data.file_name}. Выберите новый файл, чтобы заменить.</p>
            )}
            <input
              id="pitch-file"
              type="file"
              accept=".pdf,.pptx"
              aria-invalid={!!fileError}
              aria-describedby={fileError ? "pitch-file-error" : undefined}
              className="block w-full text-sm text-slate-700 file:mr-3 file:rounded-lg file:border-0 file:bg-brand-50 file:px-3 file:py-2 file:text-sm file:font-medium file:text-brand-700 hover:file:bg-brand-100"
              onChange={(e) => {
                const selected = e.target.files?.[0] ?? null;
                setFile(selected);
                setFileError(validateFile(selected));
              }}
            />
            {fileError && (
              <p id="pitch-file-error" className="text-xs text-red-600">
                {fileError}
              </p>
            )}
          </div>
          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
            <Button variant="secondary" onClick={() => navigate(-1)}>
              Отмена
            </Button>
            <Button type="submit" loading={isSubmitting}>
              {editId !== null ? "Сохранить" : "Отправить"}
            </Button>
          </div>
        </form>
      </Card>
    </>
  );
}
