import {
  History,
  LoaderCircle,
  AlertCircle,
  RefreshCw,
  Activity,
} from "lucide-react";

import { useEffect, useMemo, useState } from "react";

import api from "../api";

import AuditLogItem from "../components/audit/AuditLogItem";
import AuditLogFilters from "../components/audit/AuditLogFilters";

export default function AuditLogs() {
  const [logs, setLogs] = useState([]);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");

  const [search, setSearch] = useState("");

  const [action, setAction] = useState("");

  const [entity, setEntity] = useState("");

  const loadLogs = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.get("/audit-logs");

      setLogs(
        Array.isArray(response.data)
          ? response.data
          : response.data?.logs || [],
      );
    } catch (error) {
      console.error("LOAD AUDIT LOGS ERROR:", error);

      setError(error?.response?.data?.message || "تعذر تحميل سجل النشاط.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLogs();
  }, []);

  const filteredLogs = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return logs.filter((log) => {
      if (action && log?.action !== action) {
        return false;
      }

      if (entity && log?.entity !== entity) {
        return false;
      }

      if (!normalizedSearch) {
        return true;
      }

      const username = log?.userId?.username || "";

      const description = log?.description || "";

      const entityName = log?.entity || "";

      return (
        username.toLowerCase().includes(normalizedSearch) ||
        description.toLowerCase().includes(normalizedSearch) ||
        entityName.toLowerCase().includes(normalizedSearch) ||
        log?.action?.toLowerCase().includes(normalizedSearch)
      );
    });
  }, [logs, search, action, entity]);

  const resetFilters = () => {
    setSearch("");
    setAction("");
    setEntity("");
  };

  return (
    <div dir="rtl" className="min-h-screen bg-slate-50 p-4 md:p-6 lg:p-8">
      <div className="mx-auto max-w-6xl">
        {/* Header */}
        <div className="mb-6 flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                <History size={24} />
              </div>

              <div>
                <h1 className="text-xl font-bold text-slate-900 md:text-2xl">
                  سجل النشاط
                </h1>

                <p className="mt-1 text-xs text-slate-500 md:text-sm">
                  تتبع جميع عمليات الإنشاء والتعديل والحذف في النظام.
                </p>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={loadLogs}
            disabled={loading}
            className="flex h-10 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-medium text-slate-600 shadow-sm transition hover:bg-slate-50 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RefreshCw size={17} className={loading ? "animate-spin" : ""} />
            تحديث
          </button>
        </div>

        {/* Filters */}
        <AuditLogFilters
          search={search}
          setSearch={setSearch}
          action={action}
          setAction={setAction}
          entity={entity}
          setEntity={setEntity}
          onReset={resetFilters}
        />

        {/* Results info */}
        <div className="my-4 flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm text-slate-500">
            <Activity size={16} />

            <span>
              {filteredLogs.length}{" "}
              {filteredLogs.length === 1 ? "نشاط" : "أنشطة"}
            </span>
          </div>
        </div>

        {/* Loading */}
        {loading && (
          <div className="flex min-h-48 flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white shadow-sm">
            <LoaderCircle
              size={26}
              className="mb-3 animate-spin text-blue-500"
            />

            <span className="text-sm text-slate-500">
              جاري تحميل سجل النشاط...
            </span>
          </div>
        )}

        {/* Error */}
        {!loading && error && (
          <div className="flex items-center gap-2 rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-600">
            <AlertCircle size={19} />

            {error}
          </div>
        )}

        {/* Empty */}
        {!loading && !error && filteredLogs.length === 0 && (
          <div className="flex min-h-64 flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 text-center">
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-slate-100 text-slate-400">
              <History size={28} />
            </div>

            <strong className="text-sm font-semibold text-slate-700">
              لا توجد سجلات
            </strong>

            <span className="mt-1 text-xs text-slate-500">
              لم يتم العثور على أي نشاط مطابق للفلاتر الحالية.
            </span>
          </div>
        )}

        {/* Logs */}
        {!loading && !error && filteredLogs.length > 0 && (
          <div className="rounded-2xl border border-slate-200 bg-white px-4 shadow-sm md:px-6">
            {filteredLogs.map((log) => (
              <AuditLogItem key={log._id} log={log} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
