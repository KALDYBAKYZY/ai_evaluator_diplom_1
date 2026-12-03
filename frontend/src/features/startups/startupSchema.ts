import { z } from "zod";

export const MAX_FILE_MB = 10;

export const startupSchema = z.object({
  title: z.string().trim().min(3, "Минимум 3 символа").max(200, "Максимум 200 символов"),
  problem: z.string().trim().min(10, "Опишите проблему подробнее (минимум 10 символов)").max(5000, "Слишком длинный текст"),
  solution: z.string().trim().min(10, "Опишите решение подробнее (минимум 10 символов)").max(5000, "Слишком длинный текст"),
  market: z.string().max(5000, "Слишком длинный текст"),
  business_model: z.string().max(5000, "Слишком длинный текст"),
  team: z.string().max(5000, "Слишком длинный текст"),
  stage: z.enum(["idea", "prototype", "mvp", "growth"]),
});

export type StartupFormValues = z.infer<typeof startupSchema>;

export function validateFile(file: File | null): string | null {
  if (!file) return null;
  const name = file.name.toLowerCase();
  if (!name.endsWith(".pdf") && !name.endsWith(".pptx")) return "Можно загрузить только PDF или PPTX";
  if (file.size > MAX_FILE_MB * 1024 * 1024) return `Файл больше ${MAX_FILE_MB} МБ`;
  return null;
}
