
import {
  History,
  LoaderCircle,
  AlertCircle,
  RefreshCw,
  Activity,
  ShieldCheck,
  Search,
  Filter,
  FileClock,
  ChevronRight,
  ChevronLeft,
  ChevronsRight,
  ChevronsLeft,
} from "lucide-react";

import { useCallback, useEffect, useState } from "react";

import api from "../api";

import AuditLogItem from "../components/audit/AuditLogItem";
import AuditLogFilters from "../components/audit/AuditLogFilters";

const ORANGE = "#D17146";
const BLUE = "#2E72A8";
const PER_PAGE = 10;

const INITIAL_PAGINATION = {
  page: 1,
  limit: PER_PAGE,
  total: 0,
  pages: 0,
};

const formatNumber = (value) =>
  Number(value || 0).toLocaleString("ar-MA");

export default function AuditLogs() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [action, setAction] = useState("");
  const [entity, setEntity] = useState("");

  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);

  const [pagination, setPagination] = useState(INITIAL_PAGINATION);

  // =====================================================
  // DEBOUNCE SEARCH
  // =====================================================

  useEffect(() => {
    const timeout = setTimeout(() => {
      setDebouncedSearch(search.trim());
    }, 350);

    return () => clearTimeout(timeout);
  }, [search]);

  // =====================================================
  // LOAD AUDIT LOGS
  // =====================================================

  const loadLogs = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/audit-logs", {
        params: {
          page,
          search: debouncedSearch || undefined,
          action: action || undefined,
          entity: entity || undefined,
        },
      });

      const data = response?.data;

      // Backward compatibility with the legacy array response.
      if (Array.isArray(data)) {
        setLogs(data);

        setPagination({
          page: 1,
          limit: PER_PAGE,
          total: data.length,
          pages: data.length ? 1 : 0,
        });

        return;
      }

      const fetchedLogs = Array.isArray(data?.logs)
        ? data.logs
        : [];

      const fetchedPagination = data?.pagination || {};

      const total = Number(fetchedPagination.total) || 0;
      const limit = Number(fetchedPagination.limit) || PER_PAGE;
      const currentPage = Number(fetchedPagination.page) || page;

      setLogs(fetchedLogs);

      setPagination({
        page: currentPage,
        limit,
        total,
        pages:
          Number(fetchedPagination.pages) ||
          Math.ceil(total / limit),
      });
    } catch (error) {
      setError(
        error?.response?.data?.message ||
        "تعذر تحميل سجل النشاط. يرجى المحاولة مرة أخرى."
      );

      setLogs([]);
      setPagination({
        ...INITIAL_PAGINATION,
        page,
      });
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, action, entity]);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  // =====================================================
  // FILTERS
  // =====================================================

  const resetFilters = () => {
    setSearch("");
    setDebouncedSearch("");
    setAction("");
    setEntity("");
    setPage(1);
  };

  const handleSearchChange = (value) => {
    setSearch(value);
    setPage(1);
  };

  const handleActionChange = (value) => {
    setAction(value);
    setPage(1);
  };

  const handleEntityChange = (value) => {
    setEntity(value);
    setPage(1);
  };

  const hasActiveFilters = Boolean(search || action || entity);

  // =====================================================
  // PAGINATION
  // =====================================================

  const totalPages = pagination.pages;
  const totalRecords = pagination.total;
  const pageLimit = pagination.limit;

  const startRecord =
    totalRecords === 0
      ? 0
      : (page - 1) * pageLimit + 1;

  const endRecord = Math.min(
    startRecord + logs.length - 1,
    totalRecords
  );

  const getPageNumbers = () => {
    const pages = [];
    const maxVisible = 5;

    let start = Math.max(
      1,
      page - Math.floor(maxVisible / 2)
    );

    let end = Math.min(
      totalPages,
      start + maxVisible - 1
    );

    start = Math.max(1, end - maxVisible + 1);

    for (let number = start; number <= end; number += 1) {
      pages.push(number);
    }

    return pages;
  };

  const goToPage = (nextPage) => {
    if (
      nextPage < 1 ||
      nextPage > totalPages ||
      nextPage === page ||
      loading
    ) {
      return;
    }

    setPage(nextPage);
  };

  // =====================================================
  // RENDER
  // =====================================================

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
              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white/90 backdrop-blur-sm">
                <span className="h-2 w-2 rounded-full bg-[#F0A078] shadow-[0_0_10px_rgba(240,160,120,0.7)]" />
                مراقبة النظام والعمليات
              </div>

              <div className="flex items-start gap-4">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-white/20 bg-white/10 text-white shadow-inner backdrop-blur-sm sm:h-16 sm:w-16">
                  <History size={30} strokeWidth={1.8} />
                </div>

                <div className="min-w-0">
                  <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl lg:text-[34px]">
                    سجل النشاط
                  </h1>

                  <p className="mt-2 max-w-2xl text-sm leading-7 text-white/80 sm:text-base">
                    راجع جميع العمليات التي تتم داخل النظام،
                    وتابع تفاصيل الإنشاء والتعديل والحذف بسهولة.
                  </p>
                </div>
              </div>
            </div>

            <div className="flex shrink-0 flex-col gap-3 sm:flex-row lg:flex-col xl:flex-row">
              <div className="flex items-center gap-3 rounded-2xl border border-white/15 bg-white/10 px-4 py-3 backdrop-blur-sm">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 text-white">
                  <Activity size={21} />
                </div>

                <div>
                  <p className="text-xs font-medium text-white/70">
                    إجمالي النتائج
                  </p>

                  <p className="mt-0.5 text-xl font-extrabold tabular-nums text-white">
                    {formatNumber(totalRecords)}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={loadLogs}
                disabled={loading}
                className="inline-flex h-12 items-center justify-center gap-2.5 rounded-2xl bg-white px-5 text-sm font-bold text-[#2E72A8] shadow-lg shadow-slate-950/10 transition duration-200 hover:-translate-y-0.5 hover:bg-slate-50 hover:shadow-xl disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
              >
                <RefreshCw
                  size={18}
                  className={loading ? "animate-spin" : ""}
                />
                {loading ? "جارٍ التحديث..." : "تحديث السجلات"}
              </button>
            </div>
          </div>
        </section>

        {/* SUMMARY CARDS */}

        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <SummaryCard
            icon={FileClock}
            label="إجمالي السجلات"
            value={formatNumber(totalRecords)}
            description="عدد السجلات المطابقة لجميع عوامل التصفية"
            color={BLUE}
            bg="#EAF3FB"
          />

          <SummaryCard
            icon={Filter}
            label="سجلات الصفحة الحالية"
            value={formatNumber(logs.length)}
            description={"عدد السجلات المعروضة في الصفحة الحالية، بحد أقصى " + formatNumber(pageLimit) + " سجلًا"}
            color={ORANGE}
            bg="#FFF1E9"
          />

          <SummaryCard
            icon={ShieldCheck}
            label="حالة السجل"
            value={loading ? "جارٍ التحميل" : error ? "غير متاح" : "متاح"}
            description={
              loading
                ? "جارٍ جلب البيانات من النظام"
                : error
                  ? "تعذر تحميل السجلات"
                  : "سجل النشاط جاهز للاستعراض"
            }
            color={loading ? BLUE : error ? "#DC2626" : "#15803D"}
            bg={loading ? "#EAF3FB" : error ? "#FEF2F2" : "#ECFDF3"}
            compact
          />
        </section>

        {/* FILTERS */}

        <section className="overflow-hidden rounded-[26px] border border-slate-200/80 bg-white shadow-[0_4px_24px_-12px_rgba(15,23,42,0.12)]">
          <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-7">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#EAF3FB] text-[#2E72A8]">
                <Search size={21} />
              </div>

              <div>
                <h2 className="text-base font-extrabold text-slate-800">
                  البحث وتصفية السجلات
                </h2>

                <p className="mt-1 text-xs leading-5 text-slate-500">
                  ابحث في سجل النشاط، وحدد نوع العملية أو العنصر لعرض النتائج المطلوبة.
                </p>
              </div>
            </div>

            <div className="flex w-fit items-center gap-2 rounded-xl border border-slate-100 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-500">
              <Filter size={15} />
              تصفية متقدمة
            </div>
          </div>

          <div className="p-4 sm:p-6 lg:p-7">
            <AuditLogFilters
              search={search}
              setSearch={handleSearchChange}
              action={action}
              setAction={handleActionChange}
              entity={entity}
              setEntity={handleEntityChange}
              onReset={resetFilters}
            />
          </div>
        </section>

        {/* RESULTS HEADER */}

        <div className="flex flex-col gap-3 px-1 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-extrabold text-slate-800">
              سجل العمليات
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              استعرض تفاصيل الأنشطة المسجلة داخل النظام.
            </p>
          </div>

          <div className="flex items-center gap-3 self-start rounded-2xl border border-slate-200/80 bg-white px-4 py-3 shadow-sm sm:self-auto">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FFF1E9] text-[#D17146]">
              <Activity size={19} />
            </div>

            <div>
              <p className="text-[11px] font-medium text-slate-500">
                إجمالي النتائج
              </p>

              <p className="mt-0.5 text-base font-extrabold tabular-nums text-slate-800">
                {formatNumber(totalRecords)}

                <span className="mr-1.5 text-xs font-medium text-slate-400">
                  سجل
                </span>
              </p>
            </div>
          </div>
        </div>

        {/* LOADING */}

        {loading && (
          <div className="flex min-h-[300px] flex-col items-center justify-center rounded-[26px] border border-slate-200/80 bg-white px-6 text-center shadow-sm">
            <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-[22px] bg-[#EAF3FB] text-[#2E72A8]">
              <LoaderCircle size={30} className="animate-spin" />
            </div>

            <h3 className="text-base font-extrabold text-slate-800">
              جارٍ تحميل سجل النشاط
            </h3>

            <p className="mt-2 max-w-sm text-sm leading-6 text-slate-500">
              يرجى الانتظار حتى يتم جلب البيانات من النظام.
            </p>

            <div className="mt-6 h-1.5 w-40 overflow-hidden rounded-full bg-slate-100">
              <div className="h-full w-1/2 animate-pulse rounded-full bg-[#2E72A8]" />
            </div>
          </div>
        )}

        {/* ERROR */}

        {!loading && error && (
          <div className="overflow-hidden rounded-[26px] border border-red-200 bg-white shadow-sm">
            <div className="h-1.5 bg-red-400" />

            <div className="flex flex-col items-center px-6 py-10 text-center">
              <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-[22px] bg-red-50 text-red-500">
                <AlertCircle size={30} />
              </div>

              <h3 className="text-base font-extrabold text-slate-800">
                تعذر تحميل سجل النشاط
              </h3>

              <p className="mt-2 max-w-lg text-sm leading-7 text-red-600">
                {error}
              </p>

              <button
                type="button"
                onClick={loadLogs}
                className="mt-6 inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#2E72A8] px-5 text-sm font-bold text-white shadow-sm transition hover:bg-[#245D87] disabled:cursor-not-allowed disabled:opacity-60"
              >
                <RefreshCw size={17} />
                إعادة المحاولة
              </button>
            </div>
          </div>
        )}

        {/* EMPTY STATE */}

        {!loading && !error && logs.length === 0 && (
          <div className="rounded-[26px] border border-dashed border-slate-300 bg-white px-6 py-14 text-center shadow-sm sm:py-16">
            <div className="mx-auto mb-5 flex h-[76px] w-[76px] items-center justify-center rounded-[26px] bg-slate-100 text-slate-400">
              <History size={34} strokeWidth={1.7} />
            </div>

            <h3 className="text-lg font-extrabold text-slate-800">
              لا توجد سجلات
            </h3>

            <p className="mx-auto mt-2 max-w-md text-sm leading-7 text-slate-500">
              لا توجد أنشطة تطابق البحث أو عوامل التصفية الحالية.
              جرّب تغيير كلمات البحث أو إعادة ضبط عوامل التصفية.
            </p>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="mt-6 inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-5 text-sm font-bold text-slate-600 shadow-sm transition hover:border-[#2E72A8]/30 hover:bg-[#EAF3FB] hover:text-[#2E72A8]"
              >
                <RefreshCw size={16} />
                إعادة ضبط الفلاتر
              </button>
            )}
          </div>
        )}

        {/* LOGS LIST */}

        {!loading && !error && logs.length > 0 && (
          <>
            <section className="overflow-hidden rounded-[26px] border border-slate-200/80 bg-white shadow-[0_6px_28px_-16px_rgba(15,23,42,0.18)]">
              <div className="flex flex-col gap-3 border-b border-slate-100 bg-slate-50/70 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-7">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EAF3FB] text-[#2E72A8]">
                    <History size={20} />
                  </div>

                  <div>
                    <h3 className="text-sm font-extrabold text-slate-800">
                      الأنشطة المسجلة
                    </h3>

                    <p className="mt-1 text-xs text-slate-500">
                      تفاصيل العمليات مرتبة حسب بيانات الاستجابة من الخادم.
                    </p>
                  </div>
                </div>

                <div className="flex w-fit items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-600">
                  <span className="h-2 w-2 rounded-full bg-emerald-500" />
                  {formatNumber(logs.length)} سجل في هذه الصفحة
                </div>
              </div>

              <div className="px-4 sm:px-6 lg:px-7">
                {logs.map((log) => (
                  <AuditLogItem key={log._id} log={log} />
                ))}
              </div>
            </section>

            {/* PAGINATION */}

            {totalPages > 1 && (
              <section className="rounded-[24px] border border-slate-200/80 bg-white p-4 shadow-sm sm:p-5">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                  <p className="text-center text-sm text-slate-500 lg:text-right">
                    عرض{" "}
                    <span className="font-extrabold text-slate-800">
                      {formatNumber(startRecord)}
                    </span>

                    {" – "}

                    <span className="font-extrabold text-slate-800">
                      {formatNumber(endRecord)}
                    </span>

                    {" من "}

                    <span className="font-extrabold text-slate-800">
                      {formatNumber(totalRecords)}
                    </span>

                    {" سجل"}
                  </p>

                  <nav
                    aria-label="التنقل بين صفحات سجل النشاط"
                    className="flex flex-wrap items-center justify-center gap-2"
                  >
                    <PageButton
                      label="أول صفحة"
                      disabled={page === 1 || loading}
                      onClick={() => goToPage(1)}
                    >
                      <ChevronsRight size={17} />
                    </PageButton>

                    <PageButton
                      label="الصفحة السابقة"
                      disabled={page === 1 || loading}
                      onClick={() => goToPage(page - 1)}
                    >
                      <ChevronRight size={17} />
                    </PageButton>

                    {getPageNumbers().map((number) => (
                      <button
                        key={number}
                        type="button"
                        onClick={() => goToPage(number)}
                        disabled={loading}
                        aria-label={"الصفحة " + formatNumber(number)}
                        aria-current={number === page ? "page" : undefined}
                        className={
                          "flex h-10 min-w-10 items-center justify-center rounded-xl px-3 text-sm font-extrabold transition disabled:cursor-not-allowed disabled:opacity-60 " +
                          (number === page
                            ? "bg-[#2E72A8] text-white shadow-md shadow-blue-900/15"
                            : "border border-slate-200 bg-white text-slate-600 hover:border-[#2E72A8]/40 hover:bg-[#EAF3FB] hover:text-[#2E72A8]")
                        }
                      >
                        {formatNumber(number)}
                      </button>
                    ))}

                    <PageButton
                      label="الصفحة التالية"
                      disabled={page >= totalPages || loading}
                      onClick={() => goToPage(page + 1)}
                    >
                      <ChevronLeft size={17} />
                    </PageButton>

                    <PageButton
                      label="آخر صفحة"
                      disabled={page >= totalPages || loading}
                      onClick={() => goToPage(totalPages)}
                    >
                      <ChevronsLeft size={17} />
                    </PageButton>
                  </nav>
                </div>
              </section>
            )}
          </>
        )}

        {/* FOOTER */}

        {!loading && !error && logs.length > 0 && (
          <div className="flex items-center justify-center gap-2 pb-2 text-xs text-slate-400">
            <ShieldCheck size={15} />
            <span>سجل النشاط — متابعة ومراجعة عمليات النظام</span>
          </div>
        )}
      </div>
    </div>
  );
}

// =====================================================
// PAGINATION BUTTON
// =====================================================

function PageButton({ children, label, disabled, onClick }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className="flex h-10 min-w-10 items-center justify-center rounded-xl border border-slate-200 bg-white px-2 text-slate-600 transition hover:border-[#2E72A8]/40 hover:bg-[#EAF3FB] hover:text-[#2E72A8] disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-slate-200 disabled:hover:bg-white disabled:hover:text-slate-600"
    >
      {children}
    </button>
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
            className={
              "mt-3 font-extrabold tracking-tight text-slate-900 " +
              (compact ? "text-xl" : "text-3xl")
            }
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
