
import {
  CheckCircle2,
  Edit3,
  Trash2,
  ChevronDown,
  UserRound,
  Clock3,
  Upload,
  Eraser,
  History,
  FileText,
} from "lucide-react";

import { useState } from "react";
import AuditLogDetails from "./AuditLogDetails";
import { formatDate } from "../../utils/date";

const ACTION_CONFIG = {
  CREATE: {
    label: "إنشاء",
    description: "تم إنشاء",
    icon: CheckCircle2,
    iconClass: "bg-emerald-50 text-emerald-600 ring-emerald-100",
    badgeClass: "border-emerald-200 bg-emerald-50 text-emerald-700",
    lineClass: "bg-emerald-200",
    accentClass: "bg-emerald-500",
  },

  UPDATE: {
    label: "تعديل",
    description: "تم تعديل",
    icon: Edit3,
    iconClass: "bg-blue-50 text-[#2E72A8] ring-blue-100",
    badgeClass: "border-blue-200 bg-blue-50 text-[#2E72A8]",
    lineClass: "bg-blue-200",
    accentClass: "bg-[#2E72A8]",
  },

  DELETE: {
    label: "حذف",
    description: "تم حذف",
    icon: Trash2,
    iconClass: "bg-red-50 text-red-600 ring-red-100",
    badgeClass: "border-red-200 bg-red-50 text-red-700",
    lineClass: "bg-red-200",
    accentClass: "bg-red-500",
  },

  UPLOAD: {
    label: "رفع ملف",
    description: "تم رفع ملف لـ",
    icon: Upload,
    iconClass: "bg-violet-50 text-violet-600 ring-violet-100",
    badgeClass: "border-violet-200 bg-violet-50 text-violet-700",
    lineClass: "bg-violet-200",
    accentClass: "bg-violet-500",
  },

  CLEAR: {
    label: "إزالة ملف",
    description: "تمت إزالة ملف من",
    icon: Eraser,
    iconClass: "bg-orange-50 text-[#D17146] ring-orange-100",
    badgeClass: "border-orange-200 bg-orange-50 text-[#B45C35]",
    lineClass: "bg-orange-200",
    accentClass: "bg-[#D17146]",
  },
};

const ENTITY_LABELS = {
  Customer: "المعتمرون",
  Account: "الحسابات",
  Program: "البرامج",
  Trip: "الرحلات",
  Hotel: "الفنادق",
  Room: "الغرف",
  Passport: "جوازات السفر",
  Visa: "التأشيرات",
  Ticket: "التذاكر",
  Payment: "المدفوعات",
  Source: "العملاء",
};

export default function AuditLogItem({ log }) {
  const [open, setOpen] = useState(false);

  const config = ACTION_CONFIG[log?.action] || ACTION_CONFIG.UPDATE;
  const Icon = config.icon;

  const entity =
    ENTITY_LABELS[log?.entity] || log?.entity || "العنصر";

  const username =
    log?.userId?.username ||
    log?.userId?.name ||
    "مستخدم غير معروف";

  return (
    <div
      dir="rtl"
      className="relative flex gap-3 pb-5 last:pb-0 sm:gap-4"
    >
      {/* Timeline connector */}
      <div className="relative flex w-10 shrink-0 justify-center">
        <div
          className={`absolute bottom-0 top-10 w-0.5 rounded-full ${config.lineClass} last:hidden`}
        />

        <div
          className={`relative z-10 flex h-10 w-10 items-center justify-center rounded-2xl ring-4 ring-slate-50 ${config.iconClass}`}
        >
          <Icon size={18} strokeWidth={2.2} />
        </div>
      </div>

      {/* Activity card */}
      <div
        className={`group relative min-w-0 flex-1 overflow-hidden rounded-2xl border bg-white transition-all duration-200 ${open
          ? "border-[#2E72A8]/30 shadow-md shadow-slate-200/50"
          : "border-slate-200/80 shadow-sm hover:border-slate-300 hover:shadow-md"
          }`}
      >
        {/* Action accent */}
        <div
          className={`absolute inset-y-0 right-0 w-1 ${config.accentClass}`}
        />

        <div className="p-4 pr-5 sm:p-5 sm:pr-6">
          {/* Card header */}
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-bold ${config.badgeClass}`}
                >
                  <Icon size={13} />
                  {config.label}
                </span>

                <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-semibold text-slate-600">
                  <FileText size={13} />
                  {entity}
                </span>
              </div>

              {/* Description */}
              <p className="mt-3 break-words text-sm font-semibold leading-7 text-slate-800">
                {log?.description || `${config.description} ${entity}`}
              </p>
            </div>

            {/* Details toggle */}
            <button
              type="button"
              onClick={() => setOpen((value) => !value)}
              aria-expanded={open}
              aria-label={open ? "إخفاء التفاصيل" : "عرض التفاصيل"}
              title={open ? "إخفاء التفاصيل" : "عرض التفاصيل"}
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition-all duration-200 ${open
                ? "border-[#2E72A8]/20 bg-[#2E72A8]/10 text-[#2E72A8]"
                : "border-slate-200 bg-white text-slate-400 hover:border-[#2E72A8]/30 hover:bg-[#2E72A8]/5 hover:text-[#2E72A8]"
                }`}
            >
              <ChevronDown
                size={18}
                className={`transition-transform duration-200 ${open ? "rotate-180" : ""
                  }`}
              />
            </button>
          </div>

          {/* Metadata */}
          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-slate-100 pt-3">
            <div className="inline-flex min-w-0 items-center gap-2 text-xs text-slate-500">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-50 text-slate-400">
                <UserRound size={14} />
              </span>

              <span className="break-all font-medium">
                {username}
              </span>
            </div>

            <div className="inline-flex items-center gap-2 text-xs text-slate-500">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-50 text-slate-400">
                <Clock3 size={14} />
              </span>

              <span className="font-medium" dir="auto">
                {formatDate(log?.createdAt)}
              </span>
            </div>
          </div>

          {/* Expanded details */}
          {open && (
            <div className="mt-4 border-t border-slate-100 pt-4">
              <div className="mb-3 flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#2E72A8]/10 text-[#2E72A8]">
                  <History size={16} />
                </div>

                <h4 className="text-sm font-bold text-slate-700">
                  تفاصيل العملية
                </h4>
              </div>

              <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3 sm:p-4">
                <AuditLogDetails log={log} />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
