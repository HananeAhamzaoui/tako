
import { useEffect, useMemo, useState } from "react";
import {
  Pencil,
  Plus,
  ShieldAlert,
  Trash2,
  Users as UsersIcon,
  Search,
  RefreshCw,
  X,
  Building2,
  UserRound,
  Phone,
  Eye,
  Plane,
  Loader2,
  Hash,
  ChevronLeft,
  Info,
} from "lucide-react";

import { swalConfirm, swalError } from "../utils/swal";
import api from "../api";

const ORANGE = "#D17146";
const BLUE = "#2E72A8";

// =====================================================
// MAIN PAGE
// =====================================================

function Sources() {
  const [sources, setSources] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");

  const [showModal, setShowModal] = useState(false);
  const [selectedSource, setSelectedSource] = useState(null);

  const [showDetails, setShowDetails] = useState(false);
  const [detailsSource, setDetailsSource] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);

  const currentUser = JSON.parse(localStorage.getItem("user") || "null");
  const permissions = currentUser?.permissions || [];

  const canRead = permissions.includes("sources.read");
  const canCreate = permissions.includes("sources.create");
  const canUpdate = permissions.includes("sources.update");
  const canDelete = permissions.includes("sources.delete");

  // ===================================================
  // LOAD SOURCES
  // ===================================================

  async function loadSources(showLoader = true) {
    try {
      if (showLoader) setLoading(true);

      const res = await api.get("/sources");
      setSources(Array.isArray(res.data) ? res.data : []);
    } catch (error) {
      await swalError(
        "تعذر تحميل العملاء",
        error.response?.data?.message ||
        error.message ||
        "حدث خطأ أثناء تحميل العملاء."
      );
    } finally {
      if (showLoader) setLoading(false);
    }
  }

  useEffect(() => {
    if (canRead) {
      loadSources();
    } else {
      setLoading(false);
    }
  }, []);

  // ===================================================
  // FILTERS AND STATISTICS
  // ===================================================

  const filteredSources = useMemo(() => {
    const query = search.trim().toLowerCase();

    return sources.filter((source) => {
      const matchesSearch =
        !query ||
        [source.name, source.phone, source.type].some((value) =>
          String(value || "").toLowerCase().includes(query)
        );

      const matchesType =
        typeFilter === "all" || source.type === typeFilter;

      return matchesSearch && matchesType;
    });
  }, [sources, search, typeFilter]);

  const totalCustomers = sources.reduce(
    (total, source) => total + (Number(source.customerCount) || 0),
    0
  );

  const agencyCount = sources.filter(
    (source) => source.type === "agency"
  ).length;

  const personCount = sources.filter(
    (source) => source.type === "person"
  ).length;

  // ===================================================
  // MODALS
  // ===================================================

  function openCreateModal() {
    setSelectedSource(null);
    setShowModal(true);
  }

  function openEditModal(source) {
    setSelectedSource(source);
    setShowModal(true);
  }

  async function openSourceDetails(source) {
    setDetailsSource(null);
    setShowDetails(true);
    setDetailsLoading(true);

    try {
      const res = await api.get(`/sources/${source._id}/customers`);

      setDetailsSource({
        ...res.data.source,
        customerCount: res.data.customerCount,
        customers: Array.isArray(res.data.customers)
          ? res.data.customers
          : [],
      });
    } catch (error) {
      setShowDetails(false);

      await swalError(
        "تعذر تحميل معلومات العميل",
        error.response?.data?.message ||
        error.message ||
        "حدث خطأ أثناء تحميل المعتمرين."
      );
    } finally {
      setDetailsLoading(false);
    }
  }

  // ===================================================
  // DELETE SOURCE
  // ===================================================

  async function deleteSource(source) {
    const customerCount = Number(source.customerCount) || 0;

    const result = await swalConfirm(
      "حذف العميل؟",
      customerCount > 0
        ? `هذا العميل مرتبط بـ ${customerCount} معتمر. سيتم حذف العميل وإزالة ارتباطه من جميع هؤلاء المعتمرين، دون حذف بيانات المعتمرين أو رحلاتهم.`
        : "لا يمكن التراجع عن هذه العملية."
    );

    if (!result.isConfirmed) return;

    try {
      await api.delete(`/sources/${source._id}`);
      await loadSources(false);

      if (showDetails && detailsSource?._id === source._id) {
        setShowDetails(false);
        setDetailsSource(null);
      }
    } catch (error) {
      await swalError(
        "تعذر حذف العميل",
        error.response?.data?.message ||
        error.message ||
        "حدث خطأ أثناء حذف العميل."
      );
    }
  }

  // ===================================================
  // PERMISSION DENIED
  // ===================================================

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
              لا يمكن الوصول إلى العملاء
            </h2>
            <p className="mt-2 max-w-md text-sm leading-7 text-slate-500">
              ليس لديك الصلاحية المطلوبة لعرض العملاء. يرجى التواصل مع
              المسؤول إذا كنت بحاجة إلى الوصول.
            </p>
          </div>
        </div>
      </div>
    );
  }

  // ===================================================
  // MAIN RENDER
  // ===================================================

  return (
    <div
      dir="rtl"
      className="min-h-full bg-[#F5F7FA] px-4 py-5 sm:px-6 sm:py-7 lg:px-8"
    >
      <div className="mx-auto max-w-[1600px] space-y-7">

        {/* HERO HEADER */}

        <section className="relative isolate overflow-hidden rounded-[28px] bg-gradient-to-l from-[#245D87] via-[#2E72A8] to-[#4389B8] px-5 py-7 shadow-[0_14px_40px_-18px_rgba(46,114,168,0.55)] sm:px-8 sm:py-9 lg:px-10">
          <div className="pointer-events-none absolute -left-16 -top-24 h-72 w-72 rounded-full border border-white/10" />
          <div className="pointer-events-none absolute -left-5 -top-12 h-52 w-52 rounded-full border border-white/10" />
          <div className="pointer-events-none absolute -bottom-32 right-[30%] h-72 w-72 rounded-full bg-white/[0.04]" />
          <div className="pointer-events-none absolute -bottom-20 -right-10 h-56 w-56 rounded-full border border-white/10" />

          <div className="relative flex flex-col gap-7 lg:flex-row lg:items-center lg:justify-between">
            <div className="min-w-0">
              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white/90">
                <span className="h-2 w-2 rounded-full bg-[#F0A078]" />
                إدارة العملاء والمعتمرين
              </div>

              <div className="flex items-start gap-4">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-white/20 bg-white/10 text-white sm:h-16 sm:w-16">
                  <Building2 size={30} strokeWidth={1.8} />
                </div>

                <div className="min-w-0">
                  <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl lg:text-[34px]">
                    العملاء
                  </h1>
                  <p className="mt-2 max-w-2xl text-sm leading-7 text-white/80 sm:text-base">
                    إدارة الوكالات والأشخاص الذين يجلبون المعتمرين، مع متابعة
                    جميع المعتمرين والرحلات المرتبطة بكل عميل.
                  </p>
                </div>
              </div>
            </div>

            <div className="flex shrink-0 flex-col gap-3 sm:flex-row lg:flex-col xl:flex-row">
              <div className="flex items-center gap-3 rounded-2xl border border-white/15 bg-white/10 px-4 py-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 text-white">
                  <Building2 size={21} />
                </div>
                <div>
                  <p className="text-xs font-medium text-white/70">
                    إجمالي العملاء
                  </p>
                  <p className="mt-0.5 text-xl font-extrabold text-white">
                    {sources.length}
                  </p>
                </div>
              </div>

              {canCreate && (
                <button
                  type="button"
                  onClick={openCreateModal}
                  className="inline-flex h-12 items-center justify-center gap-2.5 rounded-2xl bg-white px-5 text-sm font-bold text-[#2E72A8] shadow-lg transition hover:-translate-y-0.5 hover:bg-slate-50"
                >
                  <Plus size={19} strokeWidth={2.5} />
                  إضافة عميل
                </button>
              )}
            </div>
          </div>
        </section>

        {/* SUMMARY CARDS */}

        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <SummaryCard
            icon={Building2}
            label="إجمالي العملاء"
            value={sources.length}
            description="جميع العملاء المسجلين في النظام"
            color={BLUE}
            bg="#EAF3FB"
          />

          <SummaryCard
            icon={UsersIcon}
            label="إجمالي المعتمرين"
            value={totalCustomers}
            description="عدد المعتمرين المرتبطين بالعملاء"
            color={ORANGE}
            bg="#FFF1E9"
          />

          <SummaryCard
            icon={Building2}
            label="الوكالات"
            value={agencyCount}
            description="العملاء المسجلون كوكالات"
            color="#15803D"
            bg="#ECFDF3"
          />

          <SummaryCard
            icon={UserRound}
            label="الأشخاص"
            value={personCount}
            description="العملاء المسجلون كأشخاص"
            color="#7C3AED"
            bg="#F3EFFF"
          />
        </section>

        {/* CUSTOMERS TABLE */}

        <section className="overflow-hidden rounded-[26px] border border-slate-200/80 bg-white shadow-[0_6px_28px_-16px_rgba(15,23,42,0.18)]">
          <div className="flex flex-col gap-4 border-b border-slate-100 px-5 py-5 sm:px-7 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#EAF3FB] text-[#2E72A8]">
                <Building2 size={22} />
              </div>
              <div>
                <h2 className="text-base font-extrabold text-slate-800">
                  قائمة العملاء
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  عرض العملاء وأعداد المعتمرين المرتبطين بهم.
                </p>
              </div>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="relative w-full sm:w-64">
                <Search
                  size={18}
                  className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="text"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="ابحث عن عميل..."
                  className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/70 pr-10 pl-10 text-sm text-slate-700 outline-none focus:border-[#2E72A8]/50 focus:bg-white focus:ring-4 focus:ring-[#2E72A8]/10"
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch("")}
                    aria-label="مسح البحث"
                    className="absolute left-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-700"
                  >
                    <X size={15} />
                  </button>
                )}
              </div>

              <select
                value={typeFilter}
                onChange={(event) => setTypeFilter(event.target.value)}
                className="h-11 rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-600 outline-none focus:border-[#2E72A8]/50 focus:ring-4 focus:ring-[#2E72A8]/10"
              >
                <option value="all">جميع الأنواع</option>
                <option value="agency">وكالات</option>
                <option value="person">أشخاص</option>
              </select>

              <button
                type="button"
                onClick={() => loadSources()}
                disabled={loading}
                title="تحديث القائمة"
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 hover:border-[#2E72A8]/30 hover:bg-[#EAF3FB] hover:text-[#2E72A8] disabled:opacity-50"
              >
                <RefreshCw
                  size={17}
                  className={loading ? "animate-spin" : ""}
                />
              </button>

              <div className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-bold text-slate-600">
                <UsersIcon size={16} className="text-[#2E72A8]" />
                <span>{filteredSources.length} عميل</span>
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[950px] text-right">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/80 text-xs font-bold text-slate-500">
                  <th className="px-6 py-4">العميل</th>
                  <th className="px-6 py-4">النوع</th>
                  <th className="px-6 py-4">رقم الهاتف</th>
                  <th className="px-6 py-4">عدد المعتمرين</th>
                  <th className="px-6 py-4">الإجراءات</th>
                </tr>
              </thead>

              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-20">
                      <div className="flex flex-col items-center justify-center">
                        <Loader2
                          size={30}
                          className="animate-spin text-[#2E72A8]"
                        />
                        <p className="mt-4 text-sm font-semibold text-slate-500">
                          جاري تحميل العملاء...
                        </p>
                      </div>
                    </td>
                  </tr>
                ) : filteredSources.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-16">
                      <div className="flex flex-col items-center justify-center text-center">
                        <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-[22px] bg-slate-100 text-slate-400">
                          {search || typeFilter !== "all" ? (
                            <Search size={29} />
                          ) : (
                            <Building2 size={29} />
                          )}
                        </div>
                        <h3 className="text-sm font-extrabold text-slate-700">
                          {search || typeFilter !== "all"
                            ? "لا توجد نتائج مطابقة"
                            : "لا يوجد عملاء بعد"}
                        </h3>
                        <p className="mt-2 max-w-sm text-xs leading-6 text-slate-400">
                          {search || typeFilter !== "all"
                            ? "جرّب تغيير كلمات البحث أو نوع العميل."
                            : "سيظهر العملاء هنا عند إضافتهم إلى النظام."}
                        </p>
                        {(search || typeFilter !== "all") && (
                          <button
                            type="button"
                            onClick={() => {
                              setSearch("");
                              setTypeFilter("all");
                            }}
                            className="mt-4 inline-flex h-9 items-center gap-2 rounded-xl border border-slate-200 px-4 text-xs font-bold text-slate-600 hover:border-[#2E72A8]/30 hover:bg-[#EAF3FB] hover:text-[#2E72A8]"
                          >
                            <RefreshCw size={14} />
                            إعادة ضبط البحث
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ) : (
                  filteredSources.map((source) => {
                    const isAgency = source.type === "agency";

                    return (
                      <tr
                        key={source._id}
                        className="border-b border-slate-100 last:border-0 hover:bg-[#2E72A8]/[0.025]"
                      >
                        <td className="px-6 py-5">
                          <div className="flex items-center gap-3">
                            <div
                              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${isAgency
                                  ? "bg-[#EAF3FB] text-[#2E72A8]"
                                  : "bg-[#FFF1E9] text-[#D17146]"
                                }`}
                            >
                              {isAgency ? (
                                <Building2 size={21} />
                              ) : (
                                <UserRound size={21} />
                              )}
                            </div>
                            <div className="min-w-0">
                              <p className="font-bold text-slate-800">
                                {source.name}
                              </p>
                              <p className="mt-1 text-[11px] text-slate-400">
                                {isAgency
                                  ? "عميل من وكالة"
                                  : "عميل من شخص"}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="px-6 py-5">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold ${isAgency
                                ? "bg-[#EAF3FB] text-[#2E72A8]"
                                : "bg-[#FFF1E9] text-[#D17146]"
                              }`}
                          >
                            {isAgency ? (
                              <Building2 size={14} />
                            ) : (
                              <UserRound size={14} />
                            )}
                            {isAgency ? "وكالة" : "شخص"}
                          </span>
                        </td>

                        <td className="px-6 py-5">
                          {source.phone ? (
                            <div className="flex items-center gap-2 text-sm text-slate-600">
                              <Phone size={15} className="text-slate-400" />
                              <span dir="ltr" className="font-medium">
                                {source.phone}
                              </span>
                            </div>
                          ) : (
                            <span className="text-sm text-slate-400">
                              غير متوفر
                            </span>
                          )}
                        </td>

                        <td className="px-6 py-5">
                          <button
                            type="button"
                            onClick={() => openSourceDetails(source)}
                            className="group inline-flex items-center gap-2 rounded-xl border border-[#2E72A8]/10 bg-[#EAF3FB]/70 px-3 py-2 text-sm font-extrabold text-[#2E72A8] hover:border-[#2E72A8]/30 hover:bg-[#EAF3FB]"
                            title="عرض المعتمرين"
                          >
                            <UsersIcon size={16} />
                            <span className="tabular-nums">
                              {source.customerCount ?? 0}
                            </span>
                            <ChevronLeft
                              size={14}
                              className="opacity-0 group-hover:opacity-100"
                            />
                          </button>
                        </td>

                        <td className="px-6 py-5">
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => openSourceDetails(source)}
                              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-[#2E72A8]/20 bg-[#EAF3FB] px-3 text-xs font-bold text-[#2E72A8] hover:bg-[#DCECF9]"
                            >
                              <Eye size={14} />
                              عرض المعلومات
                            </button>

                            {canUpdate && (
                              <button
                                type="button"
                                onClick={() => openEditModal(source)}
                                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-bold text-slate-600 hover:border-[#2E72A8]/30 hover:bg-[#EAF3FB] hover:text-[#2E72A8]"
                              >
                                <Pencil size={14} />
                                تعديل
                              </button>
                            )}

                            {canDelete && (
                              <button
                                type="button"
                                onClick={() => deleteSource(source)}
                                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-red-100 bg-red-50 px-3 text-xs font-bold text-red-600 hover:border-red-200 hover:bg-red-100"
                              >
                                <Trash2 size={14} />
                                حذف
                              </button>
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

          {!loading && filteredSources.length > 0 && (
            <div className="flex flex-col gap-2 border-t border-slate-100 bg-slate-50/60 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-7">
              <p className="text-xs text-slate-500">
                عرض{" "}
                <span className="font-extrabold text-slate-700">
                  {filteredSources.length}
                </span>{" "}
                من أصل{" "}
                <span className="font-extrabold text-slate-700">
                  {sources.length}
                </span>{" "}
                عميل
              </p>
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <UsersIcon size={14} className="text-[#2E72A8]" />
                إدارة العملاء والمعتمرين
              </div>
            </div>
          )}
        </section>

        {/* CREATE / EDIT MODAL */}

        {showModal && (
          <SourceModal
            source={selectedSource}
            close={() => setShowModal(false)}
            refresh={() => loadSources(false)}
          />
        )}

        {/* DETAILS MODAL */}

        {showDetails && (
          <SourceDetailsModal
            source={detailsSource}
            loading={detailsLoading}
            close={() => {
              setShowDetails(false);
              setDetailsSource(null);
            }}
            onEdit={
              canUpdate
                ? () => {
                  const source = detailsSource;
                  setShowDetails(false);
                  setDetailsSource(null);
                  openEditModal(source);
                }
                : null
            }
          />
        )}
      </div>
    </div>
  );
}

// =====================================================
// SUMMARY CARD
// =====================================================

function SummaryCard({
  icon: Icon,
  label,
  value,
  description,
  color,
  bg,
}) {
  return (
    <div className="group relative overflow-hidden rounded-[24px] border border-slate-200/80 bg-white p-5 shadow-[0_4px_20px_-12px_rgba(15,23,42,0.12)] transition hover:-translate-y-0.5 hover:shadow-md sm:p-6">
      <div
        className="pointer-events-none absolute -left-8 -top-8 h-28 w-28 rounded-full opacity-40 transition-transform group-hover:scale-110"
        style={{ backgroundColor: bg }}
      />

      <div className="relative flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-slate-500">{label}</p>
          <p className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900">
            {value}
          </p>
          <p className="mt-2 text-xs leading-5 text-slate-400">
            {description}
          </p>
        </div>

        <div
          className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl"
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

// =====================================================
// SOURCE CREATE / EDIT MODAL
// =====================================================

function SourceModal({ source, close, refresh }) {
  const isEditing = Boolean(source);

  const [type, setType] = useState(source?.type || "agency");
  const [name, setName] = useState(source?.name || "");
  const [phone, setPhone] = useState(source?.phone || "");
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();

    if (!name.trim()) {
      await swalError("اسم العميل مطلوب", "يرجى إدخال اسم العميل.");
      return;
    }

    if (!["agency", "person"].includes(type)) {
      await swalError(
        "نوع العميل غير صالح",
        "يرجى اختيار نوع العميل."
      );
      return;
    }

    const payload = {
      type,
      name: name.trim(),
      phone: phone.trim(),
    };

    try {
      setSaving(true);

      if (isEditing) {
        await api.put(`/sources/${source._id}`, payload);
      } else {
        await api.post("/sources", payload);
      }

      close();
      await refresh();
    } catch (error) {
      await swalError(
        isEditing ? "تعذر تعديل العميل" : "تعذر إضافة العميل",
        error.response?.data?.message ||
        error.message ||
        "حدث خطأ أثناء حفظ البيانات."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4 backdrop-blur-[3px]"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !saving) close();
      }}
    >
      <div className="my-auto w-full max-w-[520px] overflow-hidden rounded-[26px] bg-white shadow-2xl">
        <div className="relative overflow-hidden bg-gradient-to-l from-[#245D87] via-[#2E72A8] to-[#4389B8] px-6 py-6">
          <div className="pointer-events-none absolute -left-10 -top-16 h-40 w-40 rounded-full border border-white/10" />

          <div className="relative flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/20 bg-white/10 text-white">
                {isEditing ? <Pencil size={22} /> : <Plus size={23} />}
              </div>
              <div>
                <h2 className="text-lg font-extrabold text-white">
                  {isEditing ? "تعديل العميل" : "إضافة عميل جديد"}
                </h2>
                <p className="mt-1 text-xs text-white/75">
                  {isEditing
                    ? "تحديث معلومات العميل"
                    : "إدخال معلومات العميل الجديد"}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={close}
              disabled={saving}
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-white hover:bg-white/20 disabled:opacity-50"
            >
              <X size={19} />
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 p-6">
          <div>
            <label className="mb-2 block text-sm font-bold text-slate-700">
              نوع العميل <span className="mr-1 text-red-500">*</span>
            </label>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setType("agency")}
                disabled={saving}
                className={`flex items-center justify-center gap-2 rounded-2xl border p-4 text-sm font-bold transition ${type === "agency"
                    ? "border-[#2E72A8] bg-[#EAF3FB] text-[#2E72A8] ring-2 ring-[#2E72A8]/10"
                    : "border-slate-200 bg-white text-slate-500 hover:bg-slate-50"
                  }`}
              >
                <Building2 size={19} />
                وكالة
              </button>

              <button
                type="button"
                onClick={() => setType("person")}
                disabled={saving}
                className={`flex items-center justify-center gap-2 rounded-2xl border p-4 text-sm font-bold transition ${type === "person"
                    ? "border-[#D17146] bg-[#FFF1E9] text-[#D17146] ring-2 ring-[#D17146]/10"
                    : "border-slate-200 bg-white text-slate-500 hover:bg-slate-50"
                  }`}
              >
                <UserRound size={19} />
                شخص
              </button>
            </div>
          </div>

          <div>
            <label className="mb-2 block text-sm font-bold text-slate-700">
              اسم العميل <span className="mr-1 text-red-500">*</span>
            </label>
            <div className="relative">
              <Building2
                size={17}
                className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="text"
                value={name}
                onChange={(event) => setName(event.target.value)}
                disabled={saving}
                autoFocus
                placeholder={type === "agency" ? "اسم الوكالة" : "اسم الشخص"}
                className="h-12 w-full rounded-xl border border-slate-200 bg-slate-50/70 pr-10 pl-4 text-sm text-slate-700 outline-none focus:border-[#2E72A8]/50 focus:bg-white focus:ring-4 focus:ring-[#2E72A8]/10 disabled:opacity-60"
              />
            </div>
          </div>

          <div>
            <label className="mb-2 block text-sm font-bold text-slate-700">
              رقم الهاتف{" "}
              <span className="mr-1 text-xs font-medium text-slate-400">
                (اختياري)
              </span>
            </label>
            <div className="relative">
              <Phone
                size={17}
                className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="tel"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                disabled={saving}
                dir="ltr"
                placeholder="06XXXXXXXX"
                className="h-12 w-full rounded-xl border border-slate-200 bg-slate-50/70 pr-10 pl-4 text-sm text-slate-700 outline-none focus:border-[#2E72A8]/50 focus:bg-white focus:ring-4 focus:ring-[#2E72A8]/10 disabled:opacity-60"
              />
            </div>
          </div>

          <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={close}
              disabled={saving}
              className="h-11 rounded-xl border border-slate-200 bg-white px-5 text-sm font-bold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
            >
              إلغاء
            </button>

            <button
              type="submit"
              disabled={saving || !name.trim()}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#2E72A8] px-6 text-sm font-bold text-white shadow-md hover:bg-[#245D87] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? (
                <>
                  <Loader2 size={17} className="animate-spin" />
                  جاري الحفظ...
                </>
              ) : (
                <>
                  {isEditing ? <Pencil size={16} /> : <Plus size={17} />}
                  {isEditing ? "حفظ التعديلات" : "إضافة العميل"}
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// =====================================================
// SOURCE DETAILS MODAL
// =====================================================

function SourceDetailsModal({ source, loading, close, onEdit }) {
  const customers = source?.customers || [];
  const isAgency = source?.type === "agency";

  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-slate-950/50 p-3 backdrop-blur-[3px] sm:p-5"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) close();
      }}
    >
      <div className="my-auto flex max-h-[94vh] w-full max-w-[1150px] flex-col overflow-hidden rounded-[26px] bg-white shadow-2xl">

        {/* HEADER */}

        <div className="relative shrink-0 overflow-hidden bg-gradient-to-l from-[#245D87] via-[#2E72A8] to-[#4389B8] px-5 py-6 sm:px-7">
          <div className="pointer-events-none absolute -left-12 -top-20 h-48 w-48 rounded-full border border-white/10" />
          <div className="pointer-events-none absolute -bottom-20 right-[40%] h-44 w-44 rounded-full bg-white/[0.04]" />

          <div className="relative flex items-start justify-between gap-4">
            <div className="flex min-w-0 items-center gap-3 sm:gap-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-white/20 bg-white/10 text-white sm:h-16 sm:w-16">
                {loading ? (
                  <Loader2 size={26} className="animate-spin" />
                ) : isAgency ? (
                  <Building2 size={28} />
                ) : (
                  <UserRound size={28} />
                )}
              </div>

              <div className="min-w-0">
                <div className="mb-1.5 flex flex-wrap items-center gap-2">
                  <span className="rounded-full border border-white/20 bg-white/10 px-2.5 py-1 text-[10px] font-bold text-white/90">
                    معلومات العميل
                  </span>
                  {!loading && (
                    <span className="rounded-full bg-white/15 px-2.5 py-1 text-[10px] font-bold text-white">
                      {isAgency ? "وكالة" : "شخص"}
                    </span>
                  )}
                </div>

                <h2 className="truncate text-xl font-extrabold text-white sm:text-2xl">
                  {loading
                    ? "جاري تحميل المعلومات..."
                    : source?.name}
                </h2>
                <p className="mt-1 text-xs text-white/75 sm:text-sm">
                  تفاصيل العميل والمعتمرين والرحلات المرتبطة به
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={close}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/10 text-white hover:bg-white/20"
            >
              <X size={19} />
            </button>
          </div>
        </div>

        {/* BODY */}

        <div className="min-h-0 flex-1 overflow-y-auto bg-[#F8FAFC] p-4 sm:p-6">
          {loading ? (
            <div className="flex min-h-[350px] flex-col items-center justify-center">
              <Loader2
                size={34}
                className="animate-spin text-[#2E72A8]"
              />
              <p className="mt-4 text-sm font-semibold text-slate-500">
                جاري تحميل بيانات العميل والمعتمرين...
              </p>
            </div>
          ) : (
            <div className="space-y-6">

              {/* SOURCE INFORMATION */}

              <section className="overflow-hidden rounded-[22px] border border-slate-200/80 bg-white shadow-sm">
                <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EAF3FB] text-[#2E72A8]">
                      <Info size={18} />
                    </div>
                    <h3 className="text-sm font-extrabold text-slate-800">
                      معلومات العميل
                    </h3>
                  </div>

                  {onEdit && (
                    <button
                      type="button"
                      onClick={onEdit}
                      className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 px-3 text-xs font-bold text-slate-600 hover:border-[#2E72A8]/30 hover:bg-[#EAF3FB] hover:text-[#2E72A8]"
                    >
                      <Pencil size={14} />
                      تعديل
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-3">
                  <InfoItem
                    icon={Hash}
                    label="اسم العميل"
                    value={source?.name}
                    color={BLUE}
                    bg="#EAF3FB"
                  />

                  <InfoItem
                    icon={isAgency ? Building2 : UserRound}
                    label="نوع العميل"
                    value={isAgency ? "وكالة" : "شخص"}
                    color={ORANGE}
                    bg="#FFF1E9"
                  />

                  <InfoItem
                    icon={Phone}
                    label="رقم الهاتف"
                    value={source?.phone || "غير متوفر"}
                    color="#15803D"
                    bg="#ECFDF3"
                    ltr
                  />
                </div>
              </section>

              {/* CUSTOMER SUMMARY */}

              <section className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="flex items-center gap-4 rounded-[22px] border border-slate-200/80 bg-white p-5 shadow-sm">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#EAF3FB] text-[#2E72A8]">
                    <UsersIcon size={23} />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-slate-500">
                      إجمالي المعتمرين
                    </p>
                    <p className="mt-1 text-2xl font-extrabold text-slate-800">
                      {source?.customerCount ?? customers.length}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-4 rounded-[22px] border border-slate-200/80 bg-white p-5 shadow-sm">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#FFF1E9] text-[#D17146]">
                    <Plane size={23} />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-slate-500">
                      المعتمرون المرتبطون برحلة
                    </p>
                    <p className="mt-1 text-2xl font-extrabold text-slate-800">
                      {
                        customers.filter((customer) => customer.tripName)
                          .length
                      }
                    </p>
                  </div>
                </div>
              </section>

              {/* CUSTOMERS TABLE: NAME + TRIP ONLY */}

              <section className="overflow-hidden rounded-[22px] border border-slate-200/80 bg-white shadow-sm">
                <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EAF3FB] text-[#2E72A8]">
                      <UsersIcon size={20} />
                    </div>
                    <div>
                      <h3 className="text-sm font-extrabold text-slate-800">
                        المعتمرون المرتبطون بهذا العميل
                      </h3>
                      <p className="mt-1 text-xs text-slate-400">
                        أسماء المعتمرين والرحلات المرتبطة بهم
                      </p>
                    </div>
                  </div>

                  <span className="inline-flex w-fit items-center gap-1.5 rounded-xl bg-[#EAF3FB] px-3 py-2 text-xs font-bold text-[#2E72A8]">
                    <UsersIcon size={14} />
                    {customers.length} معتمر
                  </span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full min-w-[520px] text-right">
                    <thead>
                      <tr className="border-b border-slate-100 bg-slate-50/80 text-xs font-bold text-slate-500">
                        <th className="px-5 py-4">اسم المعتمر</th>
                        <th className="px-5 py-4">الرحلة</th>
                      </tr>
                    </thead>

                    <tbody>
                      {customers.length === 0 ? (
                        <tr>
                          <td colSpan={2} className="px-5 py-16">
                            <div className="flex flex-col items-center justify-center text-center">
                              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                                <UsersIcon size={25} />
                              </div>
                              <h4 className="text-sm font-extrabold text-slate-700">
                                لا يوجد معتمرون مرتبطون بهذا العميل
                              </h4>
                              <p className="mt-2 text-xs text-slate-400">
                                سيظهر المعتمرون هنا عند ربطهم بهذا العميل.
                              </p>
                            </div>
                          </td>
                        </tr>
                      ) : (
                        customers.map((customer) => (
                          <tr
                            key={customer._id}
                            className="border-b border-slate-100 last:border-0 transition-colors hover:bg-[#2E72A8]/[0.025]"
                          >
                            <td className="px-5 py-4">
                              <div className="flex items-center gap-3">
                                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#2E72A8] to-[#4389B8] text-sm font-extrabold text-white">
                                  {(customer.name || "؟").charAt(0)}
                                </div>
                                <span className="text-sm font-bold text-slate-800">
                                  {customer.name || "بدون اسم"}
                                </span>
                              </div>
                            </td>

                            <td className="px-5 py-4">
                              {customer.tripName ? (
                                <div className="flex items-center gap-2">
                                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#FFF1E9] text-[#D17146]">
                                    <Plane size={15} />
                                  </div>
                                  <span
                                    dir="ltr"
                                    className="max-w-[280px] truncate text-xs font-bold text-slate-700"
                                  >
                                    {customer.tripName}
                                  </span>
                                </div>
                              ) : (
                                <span className="inline-flex items-center rounded-lg bg-slate-100 px-2.5 py-1.5 text-[11px] font-medium text-slate-400">
                                  بدون رحلة
                                </span>
                              )}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>

                {customers.length > 0 && (
                  <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/60 px-5 py-3.5">
                    <p className="text-xs text-slate-500">
                      إجمالي المعتمرين:
                      <span className="mr-1 font-extrabold text-slate-700">
                        {customers.length}
                      </span>
                    </p>
                    <span className="inline-flex items-center gap-1.5 text-xs text-slate-400">
                      <UsersIcon size={13} />
                      بيانات العميل
                    </span>
                  </div>
                )}
              </section>
            </div>
          )}
        </div>

        {/* FOOTER */}

        <div className="flex shrink-0 items-center justify-between gap-3 border-t border-slate-100 bg-white px-5 py-4 sm:px-7">
          <p className="hidden text-xs text-slate-400 sm:block">
            تفاصيل العميل والمعتمرين المرتبطين به
          </p>
          <button
            type="button"
            onClick={close}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 text-sm font-bold text-slate-600 hover:bg-slate-50"
          >
            <X size={15} />
            إغلاق
          </button>
        </div>
      </div>
    </div>
  );
}

// =====================================================
// SOURCE INFORMATION ITEM
// =====================================================

function InfoItem({
  icon: Icon,
  label,
  value,
  color,
  bg,
  ltr = false,
}) {
  return (
    <div className="flex min-w-0 items-center gap-3 rounded-2xl border border-slate-100 bg-slate-50/70 p-4">
      <div
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
        style={{ color, backgroundColor: bg }}
      >
        <Icon size={19} />
      </div>

      <div className="min-w-0">
        <p className="text-[11px] font-semibold text-slate-400">
          {label}
        </p>
        <p
          dir={ltr ? "ltr" : undefined}
          className={`mt-1 truncate text-sm font-bold text-slate-700 ${ltr ? "text-right" : ""
            }`}
        >
          {value || "—"}
        </p>
      </div>
    </div>
  );
}

export default Sources;
