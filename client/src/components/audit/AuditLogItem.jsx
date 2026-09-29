import {
  CheckCircle2,
  Edit3,
  Trash2,
  ChevronDown,
  UserRound,
  Clock3,
} from "lucide-react";

import { useState } from "react";

import AuditLogDetails from "./AuditLogDetails";

const ACTION_CONFIG = {
  CREATE: {
    label: "إنشاء",
    description: "تم إنشاء",
    icon: CheckCircle2,
    iconClass: "bg-emerald-100 text-emerald-600",
    badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
    lineClass: "bg-emerald-200",
  },

  UPDATE: {
    label: "تعديل",
    description: "تم تعديل",
    icon: Edit3,
    iconClass: "bg-blue-100 text-blue-600",
    badgeClass: "bg-blue-50 text-blue-700 border-blue-200",
    lineClass: "bg-blue-200",
  },

  DELETE: {
    label: "حذف",
    description: "تم حذف",
    icon: Trash2,
    iconClass: "bg-red-100 text-red-600",
    badgeClass: "bg-red-50 text-red-700 border-red-200",
    lineClass: "bg-red-200",
  },
};

const ENTITY_LABELS = {
  Customer: "العميل",
  Account: "الحساب",
  Program: "البرنامج",
  Trip: "الرحلة",
  Hotel: "الفندق",
  Room: "الغرفة",
  Passport: "جواز السفر",
  Visa: "التأشيرة",
  Ticket: "التذكرة",
  Payment: "الدفعة",
  Receipt: "الإيصال",
  Source: "العميل",
  User: "المستخدم",
};

const formatDate = (date) => {
  if (!date) return "-";

  return new Date(date).toLocaleString("ar-MA", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

export default function AuditLogItem({ log }) {
  const [open, setOpen] = useState(false);

  const config = ACTION_CONFIG[log?.action] || ACTION_CONFIG.UPDATE;

  const Icon = config.icon;

  const entity = ENTITY_LABELS[log?.entity] || log?.entity || "العنصر";

  const username =
    log?.userId?.username || log?.userId?.name || "مستخدم غير معروف";

  return (
    <div dir="rtl" className="relative flex gap-4 pb-6 last:pb-0">
      {/* Timeline */}
      <div
        className={`absolute right-[19px] top-10 h-[calc(100%-18px)] w-px ${config.lineClass} last:hidden`}
      />

      {/* Icon */}
      <div
        className={`relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${config.iconClass}`}
      >
        <Icon size={18} />
      </div>

      {/* Content */}
      <div className="min-w-0 flex-1 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:shadow-md">
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`rounded-lg border px-2.5 py-1 text-xs font-semibold ${config.badgeClass}`}
            >
              {config.label}
            </span>

            <span className="text-sm font-semibold text-slate-800">
              {entity}
            </span>
          </div>

          <button
            type="button"
            onClick={() => setOpen((value) => !value)}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          >
            <ChevronDown
              size={18}
              className={`transition-transform duration-200 ${
                open ? "rotate-180" : ""
              }`}
            />
          </button>
        </div>

        {/* Description */}
        <div className="mt-3 text-sm text-slate-600">
          {log?.description || `${config.description} ${entity}`}
        </div>

        {/* Meta */}
        <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-400">
          <span className="flex items-center gap-1.5">
            <UserRound size={14} />
            {username}
          </span>

          <span className="flex items-center gap-1.5">
            <Clock3 size={14} />
            {formatDate(log?.createdAt)}
          </span>
        </div>

        {/* Details */}
        {open && (
          <div className="mt-4 border-t border-slate-100 pt-4">
            <AuditLogDetails log={log} />
          </div>
        )}
      </div>
    </div>
  );
}
