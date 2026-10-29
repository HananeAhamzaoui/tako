
import { LoaderCircle, History, AlertCircle, Activity } from "lucide-react";
import { useEffect, useState } from "react";

import api from "../../api";
import AuditLogItem from "./AuditLogItem";

export default function AuditTimeline({ entity, entityId }) {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!entity || !entityId) {
      setLogs([]);
      setLoading(false);
      return;
    }

    const loadLogs = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await api.get(
          `/audit-logs/entity/${entity}/${entityId}`,
        );

        setLogs(
          Array.isArray(response.data)
            ? response.data
            : response.data?.logs || [],
        );
      } catch (error) {
        setError(
          error?.response?.data?.message ||
          "تعذر تحميل سجل النشاط.",
        );
      } finally {
        setLoading(false);
      }
    };

    loadLogs();
  }, [entity, entityId]);

  if (loading) {
    return (
      <div
        dir="rtl"
        className="flex min-h-44 flex-col items-center justify-center gap-3 rounded-2xl border border-slate-200/80 bg-white p-8 shadow-sm"
      >
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#2E72A8]/10">
          <LoaderCircle
            size={24}
            className="animate-spin text-[#2E72A8]"
          />
        </div>

        <p className="text-sm font-semibold text-slate-700">
          جاري تحميل سجل النشاط...
        </p>

        <span className="text-xs text-slate-400">
          يرجى الانتظار قليلًا
        </span>
      </div>
    );
  }

  if (error) {
    return (
      <div
        dir="rtl"
        role="alert"
        className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50/80 p-5"
      >
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-100 text-red-600">
          <AlertCircle size={20} />
        </div>

        <div className="min-w-0 pt-0.5">
          <p className="text-sm font-bold text-red-700">
            تعذر تحميل سجل النشاط
          </p>

          <p className="mt-1 break-words text-sm leading-6 text-red-600">
            {error}
          </p>
        </div>
      </div>
    );
  }

  if (logs.length === 0) {
    return (
      <div
        dir="rtl"
        className="flex min-h-60 flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-gradient-to-b from-slate-50 to-white px-6 py-10 text-center"
      >
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-slate-200 bg-white shadow-sm">
          <History size={30} className="text-slate-400" />
        </div>

        <h3 className="mt-5 text-base font-bold text-slate-800">
          لا يوجد نشاط بعد
        </h3>

        <p className="mt-2 max-w-sm text-sm leading-6 text-slate-500">
          ستظهر هنا جميع التغييرات والعمليات التي تتم على هذا العنصر.
        </p>
      </div>
    );
  }

  return (
    <div dir="rtl" className="space-y-5">
      {/* Timeline heading */}
      <div className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white px-4 py-3.5 shadow-sm">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#2E72A8]/10 text-[#2E72A8]">
            <Activity size={20} />
          </div>

          <div className="min-w-0">
            <h3 className="text-sm font-bold text-slate-800">
              سجل التغييرات
            </h3>

            <p className="mt-1 text-xs text-slate-400">
              العمليات المسجلة على هذا العنصر
            </p>
          </div>
        </div>

        <span className="shrink-0 rounded-xl border border-[#D17146]/20 bg-[#D17146]/10 px-3 py-2 text-xs font-bold text-[#B45C35]">
          {logs.length} {logs.length === 1 ? "عملية" : "عمليات"}
        </span>
      </div>

      {/* Activity entries */}
      <div className="rounded-2xl border border-slate-200/80 bg-slate-50/60 p-3 sm:p-5">
        <div className="space-y-1">
          {logs.map((log) => (
            <AuditLogItem key={log._id} log={log} />
          ))}
        </div>
      </div>
    </div>
  );
}
