import { useState } from "react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import type { Role } from "../../api/types";
import { useAuth } from "../../features/auth/AuthContext";
import { roleLabels } from "../../labels";
import { Button } from "../ui/Button";
import { useToast } from "../ui/Toast";
import { Logo } from "./Logo";

const links: { to: string; label: string; roles: Role[] }[] = [
  { to: "/", label: "Главная", roles: ["student", "mentor", "admin"] },
  { to: "/courses", label: "Курсы", roles: ["student", "mentor", "admin"] },
  { to: "/startups", label: "Стартапы", roles: ["student", "mentor", "admin"] },
  { to: "/admin/users", label: "Пользователи", roles: ["admin"] },
];

export function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const visible = links.filter((l) => user && l.roles.includes(user.role));

  const handleLogout = async () => {
    await logout();
    toast.info("Вы вышли из системы");
    navigate("/login");
  };

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `rounded-lg px-3 py-2 text-sm font-medium ${isActive ? "bg-brand-50 text-brand-700" : "text-slate-600 hover:bg-slate-100"}`;

  return (
    <div className="min-h-screen">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-white focus:px-3 focus:py-2">
        Перейти к содержимому
      </a>
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
          <Link to="/" aria-label="На главную">
            <Logo />
          </Link>
          <nav className="hidden items-center gap-1 md:flex" aria-label="Основное меню">
            {visible.map((l) => (
              <NavLink key={l.to} to={l.to} end={l.to === "/"} className={linkClass}>
                {l.label}
              </NavLink>
            ))}
          </nav>
          <div className="hidden items-center gap-3 md:flex">
            <div className="text-right">
              <p className="text-sm font-medium text-slate-900">{user?.full_name}</p>
              <p className="text-xs text-slate-500">{user && roleLabels[user.role]}</p>
            </div>
            <Button variant="secondary" size="sm" onClick={handleLogout}>
              Выйти
            </Button>
          </div>
          <button
            type="button"
            className="rounded-lg p-2 text-slate-700 hover:bg-slate-100 md:hidden"
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? "Закрыть меню" : "Открыть меню"}
            onClick={() => setOpen((v) => !v)}
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
            </svg>
          </button>
        </div>
        {open && (
          <nav id="mobile-menu" className="border-t border-slate-200 px-4 py-3 md:hidden" aria-label="Мобильное меню">
            <div className="flex flex-col gap-1">
              {visible.map((l) => (
                <NavLink key={l.to} to={l.to} end={l.to === "/"} className={linkClass} onClick={() => setOpen(false)}>
                  {l.label}
                </NavLink>
              ))}
            </div>
            <div className="mt-3 flex items-center justify-between border-t border-slate-200 pt-3">
              <span className="text-sm text-slate-600">
                {user?.full_name} · {user && roleLabels[user.role]}
              </span>
              <Button variant="secondary" size="sm" onClick={handleLogout}>
                Выйти
              </Button>
            </div>
          </nav>
        )}
      </header>
      <main id="main" className="mx-auto max-w-6xl px-4 py-8">
        <Outlet />
      </main>
    </div>
  );
}
