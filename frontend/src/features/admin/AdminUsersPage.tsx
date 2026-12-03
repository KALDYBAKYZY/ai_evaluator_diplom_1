import { useState } from "react";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { errorMessage } from "../../api/client";
import { adminApi } from "../../api/endpoints";
import type { Role, User } from "../../api/types";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { ConfirmDialog } from "../../components/ui/Modal";
import { PageHeader } from "../../components/ui/PageHeader";
import { Pagination } from "../../components/ui/Pagination";
import { SearchBox } from "../../components/ui/SearchBox";
import { LoadingState } from "../../components/ui/Spinner";
import { EmptyState, ErrorState } from "../../components/ui/States";
import { useToast } from "../../components/ui/Toast";
import { formatDate, roleLabels } from "../../labels";
import { useAuth } from "../auth/AuthContext";

export function AdminUsersPage() {
  const { user: me } = useAuth();
  const toast = useToast();
  const queryClient = useQueryClient();
  const [q, setQ] = useState("");
  const [role, setRole] = useState<Role | "">("");
  const [page, setPage] = useState(1);
  const [toDelete, setToDelete] = useState<User | null>(null);

  const users = useQuery({
    queryKey: ["admin-users", { q, role, page }],
    queryFn: () => adminApi.users({ q, role, page, size: 10 }),
    placeholderData: keepPreviousData,
  });
  const stats = useQuery({ queryKey: ["admin-stats"], queryFn: adminApi.stats });

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ["admin-users"] });
    queryClient.invalidateQueries({ queryKey: ["admin-stats"] });
  };

  const update = useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<User> }) => adminApi.updateUser(id, data),
    onSuccess: () => {
      toast.success("Пользователь обновлён");
      refresh();
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  const remove = useMutation({
    mutationFn: (id: number) => adminApi.deleteUser(id),
    onSuccess: () => {
      toast.success("Пользователь удалён");
      setToDelete(null);
      refresh();
    },
    onError: (e) => {
      toast.error(errorMessage(e));
      setToDelete(null);
    },
  });

  return (
    <>
      <PageHeader title="Пользователи" subtitle="Управление ролями и доступом" />
      {stats.data && (
        <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {(["student", "mentor", "admin"] as Role[]).map((r) => (
            <div key={r} className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-xs text-slate-500">{roleLabels[r]}</p>
              <p className="text-2xl font-semibold">{stats.data.users_by_role[r] ?? 0}</p>
            </div>
          ))}
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-xs text-slate-500">Стартапов</p>
            <p className="text-2xl font-semibold">{Object.values(stats.data.startups_by_status).reduce((a, b) => a + b, 0)}</p>
          </div>
        </div>
      )}
      <div className="mb-5 flex flex-col gap-3 sm:flex-row">
        <SearchBox
          label="Поиск пользователей"
          placeholder="Имя или email"
          onSearch={(v) => {
            setQ(v);
            setPage(1);
          }}
        />
        <label className="sr-only" htmlFor="role-filter">
          Роль
        </label>
        <select
          id="role-filter"
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
          value={role}
          onChange={(e) => {
            setRole(e.target.value as Role | "");
            setPage(1);
          }}
        >
          <option value="">Все роли</option>
          {Object.entries(roleLabels).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </div>

      {users.isLoading && <LoadingState />}
      {users.isError && <ErrorState error={users.error} onRetry={() => users.refetch()} />}
      {users.data && users.data.items.length === 0 && <EmptyState title="Пользователи не найдены" />}
      {users.data && users.data.items.length > 0 && (
        <>
          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
            <table className="w-full min-w-[640px] text-left text-sm">
              <caption className="sr-only">Пользователи системы</caption>
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th scope="col" className="px-4 py-3">Пользователь</th>
                  <th scope="col" className="px-4 py-3">Роль</th>
                  <th scope="col" className="px-4 py-3">Статус</th>
                  <th scope="col" className="px-4 py-3">Создан</th>
                  <th scope="col" className="px-4 py-3 text-right">Действия</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.data.items.map((u) => {
                  const self = u.id === me?.id;
                  return (
                    <tr key={u.id}>
                      <td className="px-4 py-3">
                        <p className="font-medium text-slate-900">{u.full_name}</p>
                        <p className="text-xs text-slate-500">{u.email}</p>
                      </td>
                      <td className="px-4 py-3">
                        <label className="sr-only" htmlFor={`role-${u.id}`}>
                          Роль пользователя {u.full_name}
                        </label>
                        <select
                          id={`role-${u.id}`}
                          className="rounded-md border border-slate-300 px-2 py-1 text-sm disabled:bg-slate-50"
                          value={u.role}
                          disabled={self || update.isPending}
                          onChange={(e) => update.mutate({ id: u.id, data: { role: e.target.value as Role } })}
                        >
                          {Object.entries(roleLabels).map(([value, label]) => (
                            <option key={value} value={value}>
                              {label}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-4 py-3">
                        <Badge tone={u.is_active ? "green" : "red"}>{u.is_active ? "Активен" : "Заблокирован"}</Badge>
                      </td>
                      <td className="px-4 py-3 text-slate-500">{formatDate(u.created_at)}</td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-2">
                          <Button
                            variant="secondary"
                            size="sm"
                            disabled={self}
                            onClick={() => update.mutate({ id: u.id, data: { is_active: !u.is_active } })}
                          >
                            {u.is_active ? "Заблокировать" : "Разблокировать"}
                          </Button>
                          <Button variant="ghost" size="sm" disabled={self} onClick={() => setToDelete(u)}>
                            Удалить
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="mt-6">
            <Pagination page={users.data.page} pages={users.data.pages} total={users.data.total} onChange={setPage} />
          </div>
        </>
      )}
      <ConfirmDialog
        open={!!toDelete}
        title="Удалить пользователя?"
        text={`${toDelete?.full_name ?? ""} и все его стартапы будут удалены.`}
        loading={remove.isPending}
        onConfirm={() => toDelete && remove.mutate(toDelete.id)}
        onClose={() => setToDelete(null)}
      />
    </>
  );
}
