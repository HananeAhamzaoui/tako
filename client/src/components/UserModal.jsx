import { useEffect, useState } from "react";
import { Plus, ShieldCheck, X } from "lucide-react";

import api from "../api";
import { swalError } from "../utils/swal";

function UserModal({ close, user, refresh }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("");
  const [roles, setRoles] = useState([]);
  const [showRoleForm, setShowRoleForm] = useState(false);
  const [roleName, setRoleName] = useState("");
  const [roleDescription, setRoleDescription] = useState("");
  const [permissions, setPermissions] = useState([]);
  const [selectedPermissions, setSelectedPermissions] = useState([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadRoles();
    loadPermissions();

    if (user) {
      setUsername(user.username || "");
      setPassword("");
      setRole(user.role?._id || "");
    } else {
      setUsername("");
      setPassword("");
      setRole("");
    }
  }, [user]);

  async function loadRoles() {
    try {
      const res = await api.get("/roles");
      setRoles(Array.isArray(res.data) ? res.data : []);
    } catch (error) {
      await swalError(
        "تعذر تحميل الأدوار",
        error.response?.data?.message ||
          "حدث خطأ أثناء تحميل الأدوار."
      );
    }
  }

  async function loadPermissions() {
    try {
      const res = await api.get("/permissions");
      setPermissions(Array.isArray(res.data) ? res.data : []);
    } catch (error) {
      await swalError(
        "تعذر تحميل الصلاحيات",
        error.response?.data?.message ||
          "حدث خطأ أثناء تحميل الصلاحيات."
      );
    }
  }

  function togglePermission(id) {
    setSelectedPermissions((previous) =>
      previous.includes(id)
        ? previous.filter((p) => p !== id)
        : [...previous, id]
    );
  }

  async function createRole() {
    if (!roleName.trim()) {
      await swalError("تنبيه", "يرجى إدخال اسم الدور.");
      return;
    }

    try {
      const res = await api.post("/roles", {
        name: roleName.trim(),
        description: roleDescription,
        permissions: selectedPermissions,
      });

      setRoles((previous) => [...previous, res.data]);
      setRole(res.data._id);
      setRoleName("");
      setRoleDescription("");
      setSelectedPermissions([]);
      setShowRoleForm(false);
    } catch (error) {
      await swalError(
        "تعذر إنشاء الدور",
        error.response?.data?.message ||
          "حدث خطأ أثناء إنشاء الدور."
      );
    }
  }

  async function submit(e) {
    e.preventDefault();

    if (saving) return;

    const cleanUsername = username.trim();

    if (!cleanUsername) {
      await swalError("تنبيه", "يرجى إدخال اسم المستخدم.");
      return;
    }

    if (!user && !password) {
      await swalError("تنبيه", "يرجى إدخال كلمة المرور.");
      return;
    }

    if (!role) {
      await swalError("تنبيه", "يرجى اختيار الدور.");
      return;
    }

    setSaving(true);

    try {
      if (user) {
        await api.put(`/users/${ user._id }`, {
          username: cleanUsername,
          password,
          role,
        });
      } else {
        await api.post("/users", {
          username: cleanUsername,
          password,
          role,
        });
      }

      await refresh();
      close();
    } catch (error) {
      const status = error.response?.status;
      const message = error.response?.data?.message;

      if (status === 409) {
        await swalError(
          "اسم المستخدم موجود بالفعل",
          message ||
            "اسم المستخدم مستخدم بالفعل. اختر اسم مستخدم آخر."
        );
      } else {
        await swalError(
          "تعذر حفظ المستخدم",
          message || error.message ||
            "حدث خطأ أثناء حفظ المستخدم."
        );
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm"
    >
      <div className="max-h-[90vh] w-full max-w-4xl overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl">
        <div className="h-1.5 bg-brand" />

        <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-6 py-5">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-brand/10 text-brand">
              <ShieldCheck size={22} />
            </div>

            <div>
              <h2 className="text-lg font-black text-slate-900">
                {user ? "تعديل مستخدم" : "إضافة مستخدم"}
              </h2>

              <p className="mt-0.5 text-xs text-slate-400">
                الحسابات والأدوار داخل Takotours
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={close}
            disabled={saving}
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-500 transition hover:bg-slate-200 disabled:opacity-50"
          >
            <X size={16} />
          </button>
        </div>

        <form
          onSubmit={submit}
          className="max-h-[calc(90vh-7rem)] space-y-4 overflow-y-auto px-6 py-5"
        >
          <div>
            <label className="mb-2 block text-sm font-bold text-slate-700">
              اسم المستخدم
            </label>

            <input
              className="input"
              placeholder="أدخل اسم المستخدم"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="username"
              required
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-bold text-slate-700">
              كلمة المرور
            </label>

            <input
              className="input"
              type="password"
              placeholder={
                user
                  ? "اتركها فارغة للإبقاء على الحالية"
                  : "أدخل كلمة المرور"
              }
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="new-password"
              required={!user}
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-bold text-slate-700">
              الدور
            </label>

            <div className="flex gap-2">
              <select
                className="input flex-1"
                value={role}
                onChange={(e) => setRole(e.target.value)}
                required
              >
                <option value="">اختر الدور</option>

                {roles.map((r) => (
                  <option key={r._id} value={r._id}>
                    {r.name}
                  </option>
                ))}
              </select>

              <button
                type="button"
                className="inline-flex items-center gap-1 rounded-xl bg-accent px-3 text-sm font-bold text-white transition hover:opacity-90"
                onClick={() => setShowRoleForm(true)}
              >
                <Plus size={15} />
                دور
              </button>
            </div>
          </div>


          {showRoleForm && (
            <div className="space-y-4 rounded-2xl border border-slate-200 bg-slate-50/80 p-4">
              {/* HEADER */}
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand/10 text-brand">
                    <ShieldCheck size={19} />
                  </div>

                  <div>
                    <h3 className="text-sm font-black text-slate-900">
                      إضافة دور جديد
                    </h3>

                    <p className="mt-0.5 text-[11px] text-slate-500">
                      حدد معلومات الدور والصلاحيات الخاصة به
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setShowRoleForm(false)}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 transition hover:bg-slate-100"
                >
                  <X size={15} />
                </button>
              </div>

              {/* ROLE INFORMATION */}
              <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-3.5">
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-slate-700">
                    اسم الدور
                  </label>

                  <input
                    className="input"
                    placeholder="مثال: مدير الحجوزات"
                    value={roleName}
                    onChange={(e) => setRoleName(e.target.value)}
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold text-slate-700">
                    وصف الدور
                  </label>

                  <textarea
                    className="input min-h-[70px] resize-none"
                    placeholder="وصف مختصر لمسؤوليات هذا الدور..."
                    value={roleDescription}
                    onChange={(e) => setRoleDescription(e.target.value)}
                  />
                </div>
              </div>

              {/* PERMISSIONS */}
              <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                {/* PERMISSIONS HEADER */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-slate-50/80 px-3.5 py-3">
                  <div>
                    <h4 className="text-xs font-black text-slate-800">
                      الصلاحيات المتاحة
                    </h4>

                    <p className="mt-0.5 text-[11px] text-slate-500">
                      اختر الصلاحيات التي يمكن لهذا الدور استخدامها
                    </p>
                  </div>

                  <span className="rounded-lg bg-brand/10 px-2.5 py-1.5 text-[11px] font-black text-brand">
                    {selectedPermissions.length} / {permissions.length}
                  </span>
                </div>

                {/* SELECT ALL / CLEAR */}
                <div className="flex items-center justify-between gap-2 border-b border-slate-100 px-3.5 py-2.5">
                  <span className="text-[11px] font-medium text-slate-500">
                    {selectedPermissions.length === 0
                      ? "لم يتم اختيار أي صلاحية"
                      : `تم اختيار ${selectedPermissions.length} صلاحية`}
                  </span>

                  <button
                    type="button"
                    onClick={() =>
                      setSelectedPermissions(
                        selectedPermissions.length === permissions.length
                          ? []
                          : permissions.map((p) => p._id)
                      )
                    }
                    disabled={permissions.length === 0}
                    className="text-[11px] font-bold text-brand transition hover:opacity-70 disabled:opacity-40"
                  >
                    {selectedPermissions.length === permissions.length &&
                      permissions.length > 0
                      ? "إلغاء تحديد الكل"
                      : "تحديد الكل"}
                  </button>
                </div>

                {/* PERMISSION CARDS */}
                <div className="max-h-64 overflow-y-auto p-3">
                  {permissions.length === 0 ? (
                    <div className="py-8 text-center">
                      <ShieldCheck
                        size={25}
                        className="mx-auto mb-2 text-slate-300"
                      />

                      <p className="text-xs font-medium text-slate-400">
                        لا توجد صلاحيات متاحة
                      </p>
                    </div>
                  ) : (
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                      {permissions.map((p) => {
                        const isSelected = selectedPermissions.includes(p._id);

                        return (
                          <label
                            key={p._id}
                            className={`group flex cursor-pointer items-start gap-2.5 rounded-xl border p-3 transition-all duration-150 ${isSelected
                                ? "border-brand/40 bg-brand/5 shadow-sm"
                                : "border-slate-200 bg-white hover:border-brand/30 hover:bg-slate-50"
                              }`}
                          >
                            <input
                              type="checkbox"
                              className="mt-0.5 h-4 w-4 shrink-0 rounded border-slate-300 text-brand focus:ring-brand"
                              checked={isSelected}
                              onChange={() => togglePermission(p._id)}
                            />

                            <div className="min-w-0 flex-1">
                              <span
                                className={`block break-words text-xs font-bold leading-5 ${isSelected
                                    ? "text-brand"
                                    : "text-slate-700"
                                  }`}
                              >
                                {p.name}
                              </span>

                              <span className="mt-1 block break-all text-[10px] leading-4 text-slate-400" dir="ltr">
                                {p.key}
                              </span>
                            </div>
                          </label>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* FOOTER */}
                <div className="border-t border-slate-100 bg-slate-50/70 px-3.5 py-2.5">
                  <p className="text-[11px] text-slate-500">
                    الصلاحيات المحددة ستُمنح لجميع المستخدمين الذين لديهم هذا الدور.
                  </p>
                </div>
              </div>

              {/* CREATE ROLE BUTTON */}
              <button
                type="button"
                onClick={createRole}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand px-4 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-brand-hover"
              >
                <Plus size={16} />
                إنشاء الدور
              </button>
            </div>
          )}


          <div className="flex gap-3 pt-2">
            <button
              type="submit"
              disabled={saving}
              className="flex-1 rounded-xl bg-brand px-4 py-3 text-sm font-bold text-white shadow-lg shadow-brand/20 transition hover:bg-brand-hover disabled:opacity-60"
            >
              {saving ? "جاري الحفظ..." : "حفظ"}
            </button>

            <button
              type="button"
              disabled={saving}
              className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-bold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
              onClick={close}
            >
              إلغاء
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default UserModal;