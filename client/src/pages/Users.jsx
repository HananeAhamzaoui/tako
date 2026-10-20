
import { useEffect, useState } from "react";
import {
  Pencil,
  Plus,
  ShieldAlert,
  Trash2,
  Users as UsersIcon,
  ShieldCheck,
  UserRound,
  UserCog,
  KeyRound,
  Search,
  RefreshCw,
  X,
} from "lucide-react";

import { swalConfirm, swalError } from "../utils/swal";
import api from "../api";
import UserModal from "../components/UserModal";

const ORANGE = "#D17146";
const BLUE = "#2E72A8";

function Users() {
  const [users, setUsers] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [search, setSearch] = useState("");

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
        "حدث خطأ أثناء تحميل المستخدمين.",
      );
    }
  }

  async function deleteUser(id) {
    const result = await swalConfirm(
      "حذف المستخدم؟",
      "لا يمكن التراجع عن هذه العملية.",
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
        "حدث خطأ أثناء حذف المستخدم.",
      );
    }
  }

  useEffect(() => {
    loadUsers();
  }, []);

  const filteredUsers = users.filter((user) => {
    const query = search.trim().toLowerCase();

    if (!query) return true;

    const username = user.username || "";
    const roleName = user.role?.name || "";
    const roleDescription = user.role?.description || "";
    const userPermissions = user.role?.permissions || [];

    return (
      username.toLowerCase().includes(query) ||
      roleName.toLowerCase().includes(query) ||
      roleDescription.toLowerCase().includes(query) ||
      userPermissions.some((permission) =>
        `${permission.name || ""} ${permission.key || ""}`
          .toLowerCase()
          .includes(query),
      )
    );
  });

  if (!canRead) {
    return (
      <div
        dir="rtl"
        className="min-h-full bg-[#F5F7FA] px-4 py-5 sm:px-6 sm:py-7 lg:px-8"
      >
        <div className="mx-auto max-w-[1600px] overflow-hidden rounded-[26px] border border-red-200 bg-white shadow-sm">
          <div className="h-1.5 bg-red-500" />

          <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
            <div className="mb-5 flex h-[76px] w-[76px] items-center justify-center rounded-[26px] bg-red-50 text-red-500">
              <ShieldAlert size={34} strokeWidth={1.8} />
            </div>

            <h2 className="text-xl font-extrabold text-slate-800">
              لا يمكن الوصول إلى المستخدمين
            </h2>

            <p className="mt-2 max-w-md text-sm leading-7 text-slate-500">
              ليس لديك الصلاحية المطلوبة لعرض المستخدمين.
              يرجى التواصل مع المسؤول إذا كنت بحاجة إلى الوصول.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      dir="rtl"
      className="min-h-full bg-[#F5F7FA] px-4 py-5 sm:px-6 sm:py-7 lg:px-8"
    >
      <div className="mx-auto max-w-[1600px] space-y-7">
        {/* ================================================= */}
        {/* HERO HEADER */}
        {/* ================================================= */}

        <section className="relative isolate overflow-hidden rounded-[28px] bg-gradient-to-l from-[#245D87] via-[#2E72A8] to-[#4389B8] px-5 py-7 shadow-[0_14px_40px_-18px_rgba(46,114,168,0.55)] sm:px-8 sm:py-9 lg:px-10">
          <div className="pointer-events-none absolute -left-16 -top-24 h-72 w-72 rounded-full border border-white/10" />
          <div className="pointer-events-none absolute -left-5 -top-12 h-52 w-52 rounded-full border border-white/10" />
          <div className="pointer-events-none absolute -bottom-32 right-[30%] h-72 w-72 rounded-full bg-white/[0.04]" />
          <div className="pointer-events-none absolute -bottom-20 -right-10 h-56 w-56 rounded-full border border-white/10" />

          <div className="relative flex flex-col gap-7 lg:flex-row lg:items-center lg:justify-between">
            <div className="min-w-0">
              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white/90 backdrop-blur-sm">
                <span className="h-2 w-2 rounded-full bg-[#F0A078] shadow-[0_0_10px_rgba(240,160,120,0.7)]" />
                إدارة الفريق والصلاحيات
              </div>

              <div className="flex items-start gap-4">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-white/20 bg-white/10 text-white shadow-inner backdrop-blur-sm sm:h-16 sm:w-16">
                  <UsersIcon size={30} strokeWidth={1.8} />
                </div>

                <div className="min-w-0">
                  <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl lg:text-[34px]">
                    المستخدمون
                  </h1>

                  <p className="mt-2 max-w-2xl text-sm leading-7 text-white/80 sm:text-base">
                    إدارة حسابات الفريق والأدوار والصلاحيات
                    من مكان واحد، مع تحكم واضح في الوصول إلى النظام.
                  </p>
                </div>
              </div>
            </div>

            <div className="flex shrink-0 flex-col gap-3 sm:flex-row lg:flex-col xl:flex-row">
              <div className="flex items-center gap-3 rounded-2xl border border-white/15 bg-white/10 px-4 py-3 backdrop-blur-sm">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 text-white">
                  <UsersIcon size={21} />
                </div>

                <div>
                  <p className="text-xs font-medium text-white/70">
                    إجمالي المستخدمين
                  </p>
                  <p className="mt-0.5 text-xl font-extrabold tabular-nums text-white">
                    {users.length}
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
                  className="inline-flex h-12 items-center justify-center gap-2.5 rounded-2xl bg-white px-5 text-sm font-bold text-[#2E72A8] shadow-lg shadow-slate-950/10 transition duration-200 hover:-translate-y-0.5 hover:bg-slate-50 hover:shadow-xl"
                >
                  <Plus size={19} strokeWidth={2.5} />
                  إضافة مستخدم
                </button>
              )}
            </div>
          </div>
        </section>

        {/* ================================================= */}
        {/* SUMMARY CARDS */}
        {/* ================================================= */}

        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <SummaryCard
            icon={UsersIcon}
            label="إجمالي المستخدمين"
            value={users.length}
            description="جميع الحسابات المسجلة في النظام"
            color={BLUE}
            bg="#EAF3FB"
          />

          <SummaryCard
            icon={UserCog}
            label="الأدوار المستخدمة"
            value={
              new Set(
                users
                  .map((user) => user.role?.name)
                  .filter(Boolean),
              ).size
            }
            description="عدد الأدوار المختلفة المرتبطة بالحسابات"
            color={ORANGE}
            bg="#FFF1E9"
          />

          <SummaryCard
            icon={ShieldCheck}
            label="إدارة الصلاحيات"
            value="RBAC"
            description="التحكم في الوصول بحسب الدور والصلاحية"
            color="#15803D"
            bg="#ECFDF3"
            compact
          />
        </section>

        {/* ================================================= */}
        {/* USERS TABLE */}
        {/* ================================================= */}

        <section className="overflow-hidden rounded-[26px] border border-slate-200/80 bg-white shadow-[0_6px_28px_-16px_rgba(15,23,42,0.18)]">
          {/* Section heading */}
          <div className="flex flex-col gap-4 border-b border-slate-100 px-5 py-5 sm:px-7 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#EAF3FB] text-[#2E72A8]">
                <UserRound size={22} />
              </div>

              <div>
                <h2 className="text-base font-extrabold text-slate-800">
                  قائمة المستخدمين
                </h2>

                <p className="mt-1 text-xs leading-5 text-slate-500">
                  عرض الحسابات والأدوار والصلاحيات الممنوحة لكل مستخدم.
                </p>
              </div>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="relative w-full sm:w-72">
                <Search
                  size={18}
                  className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                />

                <input
                  type="text"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="ابحث عن مستخدم أو دور..."
                  className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/70 pr-10 pl-10 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-[#2E72A8]/50 focus:bg-white focus:ring-4 focus:ring-[#2E72A8]/10"
                />

                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch("")}
                    aria-label="مسح البحث"
                    className="absolute left-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 transition hover:bg-slate-200 hover:text-slate-700"
                  >
                    <X size={15} />
                  </button>
                )}
              </div>

              <div className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-bold text-slate-600">
                <UsersIcon size={16} className="text-[#2E72A8]" />
                <span>{filteredUsers.length} مستخدم</span>
              </div>
            </div>
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-right">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/80 text-xs font-bold text-slate-500">
                  <th className="px-6 py-4">المستخدم</th>
                  <th className="px-6 py-4">الدور</th>
                  <th className="px-6 py-4">الصلاحيات</th>
                  <th className="px-6 py-4">الإجراءات</th>
                </tr>
              </thead>

              <tbody>
                {filteredUsers.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-6 py-16">
                      <div className="flex flex-col items-center justify-center text-center">
                        <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-[22px] bg-slate-100 text-slate-400">
                          {search ? (
                            <Search size={29} />
                          ) : (
                            <UsersIcon size={29} />
                          )}
                        </div>

                        <h3 className="text-sm font-extrabold text-slate-700">
                          {search
                            ? "لا توجد نتائج مطابقة"
                            : "لا يوجد مستخدمون بعد"}
                        </h3>

                        <p className="mt-2 max-w-sm text-xs leading-6 text-slate-400">
                          {search
                            ? "جرّب استخدام كلمات بحث أخرى."
                            : "ستظهر حسابات المستخدمين هنا عند إضافتها إلى النظام."}
                        </p>

                        {search && (
                          <button
                            type="button"
                            onClick={() => setSearch("")}
                            className="mt-4 inline-flex h-9 items-center gap-2 rounded-xl border border-slate-200 px-4 text-xs font-bold text-slate-600 transition hover:border-[#2E72A8]/30 hover:bg-[#EAF3FB] hover:text-[#2E72A8]"
                          >
                            <RefreshCw size={14} />
                            مسح البحث
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ) : (
                  filteredUsers.map((user) => {
                    const userPermissions = user.role?.permissions || [];

                    return (
                      <tr
                        key={user._id}
                        className="border-b border-slate-100 last:border-0 transition-colors duration-150 hover:bg-[#2E72A8]/[0.025]"
                      >
                        {/* Username */}
                        <td className="px-6 py-5">
                          <div className="flex items-center gap-3">
                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#2E72A8] to-[#4389B8] text-sm font-extrabold text-white shadow-sm shadow-[#2E72A8]/20">
                              {user.username?.charAt(0)?.toUpperCase() || "U"}
                            </div>

                            <div className="min-w-0">
                              <p className="font-bold text-slate-800">
                                {user.username}
                              </p>

                              <p className="mt-1 text-[11px] text-slate-400">
                                حساب مستخدم
                              </p>
                            </div>
                          </div>
                        </td>

                        {/* Role */}
                        <td className="px-6 py-5">
                          {user.role?.name ? (
                            <div className="max-w-[220px]">
                              <span className="inline-flex items-center gap-1.5 rounded-xl bg-[#EAF3FB] px-3 py-1.5 text-xs font-bold text-[#2E72A8]">
                                <ShieldCheck size={14} />
                                {user.role.name}
                              </span>

                              {user.role?.description && (
                                <p className="mt-2 text-xs leading-5 text-slate-400">
                                  {user.role.description}
                                </p>
                              )}
                            </div>
                          ) : (
                            <span className="text-sm text-slate-400">—</span>
                          )}
                        </td>

                        {/* Permissions */}
                        <td className="px-6 py-5">
                          {userPermissions.length > 0 ? (
                            <div className="flex max-w-[430px] flex-wrap gap-1.5">
                              {userPermissions.slice(0, 6).map((permission) => (
                                <span
                                  key={permission._id || permission.key}
                                  title={permission.key || permission.name}
                                  className="inline-flex items-center rounded-lg border border-[#2E72A8]/10 bg-[#EAF3FB]/70 px-2.5 py-1.5 text-[11px] font-semibold text-[#2E72A8]"
                                >
                                  {permission.name || permission.key}
                                </span>
                              ))}

                              {userPermissions.length > 6 && (
                                <span className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-100 px-2.5 py-1.5 text-[11px] font-bold text-slate-500">
                                  +{userPermissions.length - 6}
                                </span>
                              )}
                            </div>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 py-1.5 text-[11px] font-medium text-slate-400">
                              <KeyRound size={13} />
                              لا توجد صلاحيات
                            </span>
                          )}
                        </td>

                        {/* Actions */}
                        <td className="px-6 py-5">
                          <div className="flex flex-wrap items-center gap-2">
                            {canUpdate && (
                              <button
                                type="button"
                                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-bold text-slate-600 transition hover:border-[#2E72A8]/30 hover:bg-[#EAF3FB] hover:text-[#2E72A8]"
                                onClick={() => {
                                  setSelectedUser(user);
                                  setShowModal(true);
                                }}
                              >
                                <Pencil size={14} />
                                تعديل
                              </button>
                            )}

                            {canDelete && (
                              <button
                                type="button"
                                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-red-100 bg-red-50 px-3 text-xs font-bold text-red-600 transition hover:border-red-200 hover:bg-red-100"
                                onClick={() => deleteUser(user._id)}
                              >
                                <Trash2 size={14} />
                                حذف
                              </button>
                            )}

                            {!canUpdate && !canDelete && (
                              <span className="text-xs text-slate-400">
                                لا توجد إجراءات متاحة
                              </span>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Table footer */}
          {filteredUsers.length > 0 && (
            <div className="flex flex-col gap-2 border-t border-slate-100 bg-slate-50/60 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-7">
              <p className="text-xs text-slate-500">
                عرض{" "}
                <span className="font-extrabold text-slate-700">
                  {filteredUsers.length}
                </span>{" "}
                من أصل{" "}
                <span className="font-extrabold text-slate-700">
                  {users.length}
                </span>{" "}
                مستخدم
              </p>

              <div className="flex items-center gap-2 text-xs text-slate-400">
                <ShieldCheck size={14} className="text-[#2E72A8]" />
                إدارة المستخدمين والأدوار
              </div>
            </div>
          )}
        </section>

        {/* ================================================= */}
        {/* USER MODAL */}
        {/* ================================================= */}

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

function SummaryCard({
  icon: Icon,
  label,
  value,
  description,
  color,
  bg,
  compact = false,
}) {
  return (
    <div className="group relative overflow-hidden rounded-[24px] border border-slate-200/80 bg-white p-5 shadow-[0_4px_20px_-12px_rgba(15,23,42,0.12)] transition duration-200 hover:-translate-y-0.5 hover:shadow-md sm:p-6">
      <div
        className="pointer-events-none absolute -left-8 -top-8 h-28 w-28 rounded-full opacity-40 transition-transform duration-300 group-hover:scale-110"
        style={{ backgroundColor: bg }}
      />

      <div className="relative flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-slate-500">
            {label}
          </p>

          <p
            className={`mt-3 font-extrabold tracking-tight text-slate-900 ${compact ? "text-xl" : "text-3xl"
              }`}
          >
            {value}
          </p>

          <p className="mt-2 text-xs leading-5 text-slate-400">
            {description}
          </p>
        </div>

        <div
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl transition-transform duration-200 group-hover:scale-105"
          style={{ backgroundColor: bg, color }}
        >
          <Icon size={23} strokeWidth={1.9} />
        </div>
      </div>

      <div
        className="absolute bottom-0 right-0 h-1 w-16 rounded-l-full"
        style={{ backgroundColor: color }}
      />
    </div>
  );
}

export default Users;
