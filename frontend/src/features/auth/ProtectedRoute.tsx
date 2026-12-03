import { Navigate, Outlet, useLocation } from "react-router-dom";
import type { Role } from "../../api/types";
import { LoadingState } from "../../components/ui/Spinner";
import { EmptyState } from "../../components/ui/States";
import { useAuth } from "./AuthContext";

export function ProtectedRoute({ roles }: { roles?: Role[] }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <LoadingState text="Проверяем вход..." />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (roles && !roles.includes(user.role)) {
    return <EmptyState title="Нет доступа" text="У вашей роли нет прав на эту страницу." />;
  }
  return <Outlet />;
}
