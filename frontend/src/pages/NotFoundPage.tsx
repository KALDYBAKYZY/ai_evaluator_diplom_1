import { Link } from "react-router-dom";

export function NotFoundPage() {
  return (
    <div className="py-20 text-center">
      <p className="text-5xl font-semibold text-brand-600">404</p>
      <h1 className="mt-3 text-xl font-semibold">Страница не найдена</h1>
      <p className="mt-1 text-sm text-slate-500">Возможно, ссылка устарела или была введена с ошибкой.</p>
      <Link to="/" className="mt-6 inline-block font-medium text-brand-700 hover:underline">
        На главную
      </Link>
    </div>
  );
}
