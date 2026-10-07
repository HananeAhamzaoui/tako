import { useEffect, useState } from "react";
import { Pencil, Plus, ShieldAlert, Trash2, Users as UsersIcon } from "lucide-react";
import { swalConfirm, swalError } from "../utils/swal";

import api from "../api";
import UserModal from "../components/UserModal";

function Users() {
  const [users, setUsers] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);

  const currentUser = JSON.parse(localStorage.getItem("user"));
  const permissions = currentUser?.permissions || [];

  const canRead = permissions.includes("users.read");
  const canCreate = permissions.includes("users.create");
  const canUpdate = permissions.includes("users.update");
  const canDelete = permissions.includes("users.delete");

  async function loadUsers() {
    try {
      const res = await api.get("/users");
      setUsers(Array.isArray(res.data) ? res.data : []);
    } catch (error) {
      await swalError(
        "تعذر تحميل المستخدمين",
        error.response?.data?.message ||
        error.message ||
        "حدث خطأ أثناء تحميل المستخدمين."
      );
    }
  }

  async function deleteUser(id) {
    const result = await swalConfirm(
      "حذف المستخدم؟",
      "لا يمكن التراجع عن هذه العملية."
    );

    if (!result.isConfirmed) {
      return;
    }

    try {
      await api.delete(`/users/${id}`);
      loadUsers();
    } catch (error) {
      await swalError(
        "تعذر الحذف",
        error.response?.data?.message ||
        "حدث خطأ أثناء حذف المستخدم."
      );
    }
  }

  useEffect(() => {
    loadUsers();
  }, []);

  if (!canRead) {
    return (
      <div dir="rtl" className="min-h-full bg-slate-50 p-4 sm:p-6">
        <div className="mx-auto max-w-7xl overflow-hidden rounded-2xl border border-red-200 bg-white shadow-sm">
          <div className="h-1.5 bg-red-500" />
          <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-red-500">
              <ShieldAlert size={28} />
            </div>
            <h2 className="text-base font-bold text-slate-800">
              لا يمكن الوصول إلى المستخدمين
            </h2>
            <p className="mt-2 text-sm text-slate-500">
              ليس لديك الصلاحية المطلوبة لعرض المستخدمين.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div dir="rtl" className="min-h-full bg-slate-50 p-3 sm:p-4 lg:p-6">
      <div className="mx-auto max-w-[1700px]">
        <div className="mb-5 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="h-1.5 bg-brand" />

          <div className="flex flex-col gap-4 px-5 py-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-brand/10 text-brand">
                <UsersIcon size={25} strokeWidth={2.2} />
              </div>

              <div>
                <h1 className="text-xl font-bold tracking-tight text-slate-800">
                  المستخدمون
                </h1>
                <p className="mt-0.5 text-sm text-slate-500">
                  إدارة حسابات الفريق والأدوار والصلاحيات
                </p>
              </div>
            </div>

            {canCreate && (
              <button
                type="button"
                onClick={() => {
                  setSelectedUser(null);
                  setShowModal(true);
                }}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-brand px-5 text-sm font-bold text-white shadow-lg shadow-brand/20 transition hover:bg-brand-hover"
              >
                <Plus size={16} />
                إضافة مستخدم
              </button>
            )}
          </div>
        </div>

        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-right">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/80 text-xs font-bold text-slate-500">
                  <th className="px-5 py-3">اسم المستخدم</th>
                  <th className="px-5 py-3">الدور</th>
                  <th className="px-5 py-3">الصلاحيات</th>
                  <th className="px-5 py-3">إجراءات</th>
                </tr>
              </thead>

              <tbody>
                {users.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-5 py-16 text-center text-sm text-slate-400">
                      لا يوجد مستخدمون بعد
                    </td>
                  </tr>
                ) : (
                  users.map((user) => (
                    <tr
                      key={user._id}
                      className="border-b border-slate-100 last:border-0 hover:bg-brand/[0.03]"
                    >
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-brand text-sm font-bold text-white">
                            {user.username?.charAt(0)?.toUpperCase() || "U"}
                          </div>
                          <span className="font-semibold text-slate-800">
                            {user.username}
                          </span>
                        </div>
                      </td>

                      <td className="px-5 py-4">
                        <p className="font-semibold text-slate-800">
                          {user.role?.name || "—"}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-400">
                          {user.role?.description || ""}
                        </p>
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex flex-wrap gap-1.5">
                          {(user.role?.permissions || []).slice(0, 6).map((permission) => (
                            <span
                              key={permission._id || permission.key}
                              className="rounded-full bg-brand/10 px-2.5 py-1 text-[11px] font-semibold text-brand"
                            >
                              {permission.name || permission.key}
                            </span>
                          ))}
                          {(user.role?.permissions || []).length > 6 && (
                            <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-500">
                              +{user.role.permissions.length - 6}
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex flex-wrap items-center gap-2">
                          {canUpdate && (
                            <button
                              type="button"
                              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-600 transition hover:border-brand/30 hover:bg-brand/5 hover:text-brand"
                              onClick={() => {
                                setSelectedUser(user);
                                setShowModal(true);
                              }}
                            >
                              <Pencil size={13} />
                              تعديل
                            </button>
                          )}

                          {canDelete && (
                            <button
                              type="button"
                              className="inline-flex items-center gap-1.5 rounded-lg bg-red-50 px-3 py-2 text-xs font-bold text-red-600 transition hover:bg-red-100"
                              onClick={() => deleteUser(user._id)}
                            >
                              <Trash2 size={13} />
                              حذف
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {showModal && (
          <UserModal
            user={selectedUser}
            close={() => setShowModal(false)}
            refresh={loadUsers}
          />
        )}
      </div>
    </div>
  );
}

export default Users;
