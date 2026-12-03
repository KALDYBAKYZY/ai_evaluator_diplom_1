import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { ApiError, errorMessage } from "../../api/client";
import { authApi } from "../../api/endpoints";
import { Button } from "../../components/ui/Button";
import { TextField } from "../../components/ui/Field";
import { InlineError } from "../../components/ui/States";
import { useToast } from "../../components/ui/Toast";
import { AuthLayout } from "./AuthLayout";
import { useAuth } from "./AuthContext";

export const registerSchema = z
  .object({
    full_name: z.string().trim().min(2, "Имя должно быть не короче 2 символов").max(120, "Слишком длинное имя"),
    email: z.string().trim().min(1, "Введите email").email("Неверный формат email"),
    password: z
      .string()
      .min(8, "Пароль должен быть не короче 8 символов")
      .regex(/[A-Za-zА-Яа-я]/, "Пароль должен содержать буквы")
      .regex(/\d/, "Пароль должен содержать цифры"),
    confirm: z.string(),
  })
  .refine((v) => v.password === v.confirm, { message: "Пароли не совпадают", path: ["confirm"] });

type FormValues = z.infer<typeof registerSchema>;

export function RegisterPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const [serverError, setServerError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(registerSchema) });

  if (user) return <Navigate to="/" replace />;

  const onSubmit = async ({ confirm: _confirm, ...values }: FormValues) => {
    setServerError(null);
    try {
      await authApi.register(values);
      await login(values.email, values.password);
      toast.success("Аккаунт создан. Добро пожаловать!");
      navigate("/", { replace: true });
    } catch (error) {
      if (error instanceof ApiError && error.details.length) {
        error.details.forEach((d) => {
          if (d.field === "email" || d.field === "password" || d.field === "full_name") {
            setError(d.field, { message: d.message });
          }
        });
      }
      setServerError(errorMessage(error));
    }
  };

  return (
    <AuthLayout title="Регистрация" subtitle="Аккаунт создаётся с ролью «Студент»">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <InlineError message={serverError} />
        <TextField label="Имя и фамилия" autoComplete="name" error={errors.full_name?.message} {...register("full_name")} />
        <TextField label="Email" type="email" autoComplete="email" error={errors.email?.message} {...register("email")} />
        <TextField
          label="Пароль"
          type="password"
          autoComplete="new-password"
          hint="Минимум 8 символов, буквы и цифры"
          error={errors.password?.message}
          {...register("password")}
        />
        <TextField label="Повторите пароль" type="password" autoComplete="new-password" error={errors.confirm?.message} {...register("confirm")} />
        <Button type="submit" className="w-full" loading={isSubmitting}>
          Создать аккаунт
        </Button>
      </form>
      <p className="mt-4 text-center text-sm text-slate-600">
        Уже есть аккаунт?{" "}
        <Link to="/login" className="font-medium text-brand-700 hover:underline">
          Войти
        </Link>
      </p>
    </AuthLayout>
  );
}
