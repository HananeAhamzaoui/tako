import { useEffect, useState } from "react";
import { Plus, ShieldCheck, X } from "lucide-react";

import api from "../api";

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
      setUsername(user.username);
      setRole(user.role?._id || "");
    }
  }, [user]);

  async function loadRoles() {
    const res = await api.get("/roles");
    setRoles(res.data);
  }

  async function loadPermissions() {
    const res = await api.get("/permissions");
    setPermissions(res.data);
  }

  function togglePermission(id) {
    if (selectedPermissions.includes(id)) {
      setSelectedPermissions(selectedPermissions.filter((p) => p !== id));
    } else {
      setSelectedPermissions([...selectedPermissions, id]);
    }
  }

  async function createRole() {
    const res = await api.post("/roles", {
      name: roleName,
      description: roleDescription,
      permissions: selectedPermissions,
    });

    setRoles([...roles, res.data]);
    setRole(res.data._id);
    setRoleName("");
    setRoleDescription("");
    setSelectedPermissions([]);
    setShowRoleForm(false);
  }

  async function submit(e) {
    e.preventDefault();
    setSaving(true);

    try {
      if (user) {
        await api.put(`/users/${user._id}`, {
          username,
          password,
          role,
        });
      } else {
        await api.post("/users", {
          username,
          password,
          role,
        });
      }

      refresh();
      close();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm"
    >
      <div className="max-h-[90vh] w-full max-w-[520px] overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl">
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
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-500 transition hover:bg-slate-200"
          >
            <X size={16} />
          </button>
        </div>

        <form onSubmit={submit} className="max-h-[calc(90vh-7rem)] space-y-4 overflow-y-auto px-6 py-5">
          <div>
            <label className="mb-2 block text-sm font-bold text-slate-700">
              اسم المستخدم
            </label>
            <input
              className="input"
              placeholder="أدخل اسم المستخدم"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-bold text-slate-700">
              كلمة المرور
            </label>
            <input
              className="input"
              type="password"
              placeholder={user ? "اتركها فارغة للإبقاء على الحالية" : "أدخل كلمة المرور"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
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
            <div className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <h3 className="font-bold text-slate-800">إضافة دور</h3>

              <input
                className="input"
                placeholder="اسم الدور"
                value={roleName}
                onChange={(e) => setRoleName(e.target.value)}
              />

              <textarea
                className="input"
                placeholder="وصف الدور"
                value={roleDescription}
                onChange={(e) => setRoleDescription(e.target.value)}
              />

              <h4 className="text-sm font-semibold text-slate-700">الصلاحيات</h4>

              <div className="max-h-40 space-y-2 overflow-y-auto rounded-xl bg-white p-3">
                {permissions.map((p) => (
                  <label key={p._id} className="flex items-center gap-2 text-sm text-slate-700">
                    <input
                      type="checkbox"
                      className="rounded border-slate-300 text-brand focus:ring-brand"
                      checked={selectedPermissions.includes(p._id)}
                      onChange={() => togglePermission(p._id)}
                    />
                    <span>
                      {p.name}{" "}
                      <span className="text-xs text-slate-400">({p.key})</span>
                    </span>
                  </label>
                ))}
              </div>

              <button
                type="button"
                className="rounded-xl bg-brand px-4 py-2 text-sm font-bold text-white"
                onClick={createRole}
              >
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
              className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-bold text-slate-600 transition hover:bg-slate-50"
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
