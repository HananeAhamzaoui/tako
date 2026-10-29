
import { Search, RotateCcw } from "lucide-react";

export default function AuditLogFilters({
  search,
  setSearch,
  action,
  setAction,
  entity,
  setEntity,
  onReset,
}) {
  return (
    <div
      dir="rtl"
      className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm md:flex-row md:items-center"
    >
      {/* Search */}
      <div className="relative flex-1">
        <Search
          size={18}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
        />

        <input
          type="text"
          placeholder="البحث في سجل النشاط..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 pr-10 pl-4 text-sm text-slate-700 outline-none transition focus:border-blue-400 focus:bg-white focus:ring-2 focus:ring-blue-100"
        />
      </div>

      {/* Action */}
      <select
        value={action}
        onChange={(event) => setAction(event.target.value)}
        className="h-11 rounded-xl border border-slate-200 bg-slate-50 px-4 text-sm text-slate-700 outline-none transition focus:border-blue-400 focus:bg-white focus:ring-2 focus:ring-blue-100"
      >
        <option value="">جميع العمليات</option>
        <option value="CREATE">إنشاء</option>
        <option value="UPDATE">تعديل</option>
        <option value="DELETE">حذف</option>
        <option value="UPLOAD">رفع ملف</option>
        <option value="CLEAR">إزالة ملف</option>
      </select>

      {/* Entity */}
      {/* Entity */}
      <select
        value={entity}
        onChange={(event) => setEntity(event.target.value)}
        className="h-11 rounded-xl border border-slate-200 bg-slate-50 px-4 text-sm text-slate-700 outline-none transition focus:border-blue-400 focus:bg-white focus:ring-2 focus:ring-blue-100"
      >
        <option value="">جميع العناصر</option>
        <option value="Customer">المعتمرون</option>
        <option value="Account">الحسابات</option>
        <option value="Program">البرامج</option>
        <option value="Trip">الرحلات</option>
        <option value="Hotel">الفنادق</option>
        <option value="Room">الغرف</option>
        <option value="Passport">جوازات السفر</option>
        <option value="Visa">التأشيرات</option>
        <option value="Ticket">التذاكر</option>
        <option value="Payment">المدفوعات</option>
        <option value="Source">العملاء</option>
      </select>

      {/* Reset */}
      <button
        type="button"
        onClick={onReset}
        className="flex h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-medium text-slate-600 transition hover:border-slate-300 hover:bg-slate-50 hover:text-slate-800"
      >
        <RotateCcw size={16} />
        <span>إعادة ضبط</span>
      </button>
    </div>
  );
}
