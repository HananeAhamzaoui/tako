import { LoaderCircle, History, AlertCircle } from "lucide-react";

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
        console.error("LOAD AUDIT LOGS ERROR:", error);

        setError(error?.response?.data?.message || "تعذر تحميل سجل النشاط.");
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
        className="flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white p-8 text-sm text-slate-500"
      >
        <LoaderCircle size={20} className="animate-spin" />
        جاري تحميل سجل النشاط...
      </div>
    );
  }

  if (error) {
    return (
      <div
        dir="rtl"
        className="flex items-center gap-2 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-600"
      >
        <AlertCircle size={18} />

        {error}
      </div>
    );
  }

  if (logs.length === 0) {
    return (
      <div
        dir="rtl"
        className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-10 text-center"
      >
        <History size={30} className="text-slate-300" />

        <strong className="text-sm text-slate-700">لا يوجد نشاط بعد</strong>

        <span className="text-xs text-slate-400">
          ستظهر هنا جميع التغييرات التي تتم على هذا العنصر.
        </span>
      </div>
    );
  }

  return (
    <div dir="rtl" className="space-y-0">
      {logs.map((log) => (
        <AuditLogItem key={log._id} log={log} />
      ))}
    </div>
  );
}
