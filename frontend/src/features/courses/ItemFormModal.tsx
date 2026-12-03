import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { errorMessage } from "../../api/client";
import { Button } from "../../components/ui/Button";
import { TextArea, TextField } from "../../components/ui/Field";
import { Modal } from "../../components/ui/Modal";
import { InlineError } from "../../components/ui/States";

const schema = z.object({
  title: z.string().trim().min(3, "Минимум 3 символа").max(200, "Максимум 200 символов"),
  description: z.string().max(5000, "Слишком длинное описание"),
  deadline: z.string().optional(),
});
export type ItemFormValues = z.infer<typeof schema>;

interface Props {
  open: boolean;
  title: string;
  withDeadline?: boolean;
  initial?: Partial<ItemFormValues>;
  onClose: () => void;
  onSubmit: (values: ItemFormValues) => Promise<unknown>;
}

export function ItemFormModal({ open, title, withDeadline, initial, onClose, onSubmit }: Props) {
  const [serverError, setServerError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ItemFormValues>({ resolver: zodResolver(schema) });

  useEffect(() => {
    if (open) {
      reset({ title: initial?.title ?? "", description: initial?.description ?? "", deadline: initial?.deadline ?? "" });
      setServerError(null);
    }
  }, [open, initial, reset]);

  const submit = async (values: ItemFormValues) => {
    setServerError(null);
    try {
      await onSubmit(values);
      onClose();
    } catch (error) {
      setServerError(errorMessage(error));
    }
  };

  return (
    <Modal open={open} title={title} onClose={onClose}>
      <form onSubmit={handleSubmit(submit)} className="space-y-4" noValidate>
        <InlineError message={serverError} />
        <TextField label="Название" error={errors.title?.message} {...register("title")} />
        <TextArea label="Описание" rows={4} error={errors.description?.message} {...register("description")} />
        {withDeadline && <TextField label="Дедлайн" type="date" error={errors.deadline?.message} {...register("deadline")} />}
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="secondary" onClick={onClose}>
            Отмена
          </Button>
          <Button type="submit" loading={isSubmitting}>
            Сохранить
          </Button>
        </div>
      </form>
    </Modal>
  );
}
