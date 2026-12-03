import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { errorMessage } from "../../api/client";
import { Button } from "../../components/ui/Button";
import { TextField } from "../../components/ui/Field";
import { InlineError } from "../../components/ui/States";
import { AuthLayout } from "./AuthLayout";
import { useAuth } from "./AuthContext";

const schema = z.object({
  email: z.string().trim().min(1, "Введите email").email("Неверный формат email"),
  password: z.string().min(1, "Введите пароль"),
});
type FormValues = z.infer<typeof schema>;

const demoAccounts = [
  { label: "Студент", email: "student@demo.kz", password: "Student12345" },
  { label: "Преподаватель", email: "mentor@demo.kz", password: "Mentor12345" },
  { label: "Админ", email: "admin@demo.kz", password: "Admin12345" },
];

export function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [serverError, setServerError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema) });

  if (user) return <Navigate to="/" replace />;

  const onSubmit = async (values: FormValues) => {
    setServerError(null);
    try {
      await login(values.email, values.password);
      const from = (location.state as { from?: string } | null)?.from;
      navigate(from && from !== "/login" ? from : "/", { replace: true });
    } catch (error) {
      setServerError(errorMessage(error));
    }
  };

  return (
    <AuthLayout title="Вход в систему" subtitle="Предварительная оценка учебных стартапов с помощью ИИ">
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <InlineError message={serverError} />
        <TextField label="Email" type="email" autoComplete="email" error={errors.email?.message} {...register("email")} />
        <TextField label="Пароль" type="password" autoComplete="current-password" error={errors.password?.message} {...register("password")} />
        <Button type="submit" className="w-full" loading={isSubmitting}>
          Войти
        </Button>
      </form>
      <p className="mt-4 text-center text-sm text-slate-600">
        Нет аккаунта?{" "}
        <Link to="/register" className="font-medium text-brand-700 hover:underline">
          Зарегистрироваться
        </Link>
      </p>
      <div className="mt-6 border-t border-slate-200 pt-4">
        <p className="mb-2 text-xs font-medium uppercase tracking-wide text-slate-500">Тестовые аккаунты</p>
        <div className="flex flex-wrap gap-2">
          {demoAccounts.map((acc) => (
            <Button
              key={acc.email}
              variant="secondary"
              size="sm"
              onClick={() => {
                setValue("email", acc.email);
                setValue("password", acc.password);
              }}
            >
              {acc.label}
            </Button>
          ))}
        </div>
      </div>
    </AuthLayout>
  );
}
