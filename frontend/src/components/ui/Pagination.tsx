import { Button } from "./Button";

interface Props {
  page: number;
  pages: number;
  total: number;
  onChange: (page: number) => void;
}

export function Pagination({ page, pages, total, onChange }: Props) {
  if (pages <= 1) return <p className="text-sm text-slate-500">Всего: {total}</p>;
  return (
    <nav className="flex flex-wrap items-center justify-between gap-3" aria-label="Страницы">
      <p className="text-sm text-slate-500">
        Страница {page} из {pages} · всего {total}
      </p>
      <div className="flex gap-2">
        <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => onChange(page - 1)}>
          Назад
        </Button>
        <Button variant="secondary" size="sm" disabled={page >= pages} onClick={() => onChange(page + 1)}>
          Вперёд
        </Button>
      </div>
    </nav>
  );
}
