import { ArrowRight, FileText } from "lucide-react";

const formatValue = (value) => {
  if (value === null || value === undefined || value === "") {
    return "فارغ";
  }

  if (typeof value === "boolean") {
    return value ? "نعم" : "لا";
  }

  if (typeof value === "object") {
    return JSON.stringify(value, null, 2);
  }

  return String(value);
};

const prettifyField = (field) => {
  const labels = {
    arFirstName: "الاسم بالعربية",
    arLastName: "النسب بالعربية",
    frFirstName: "الاسم بالفرنسية",
    frLastName: "النسب بالفرنسية",

    programId: "البرنامج",
    programPrice: "سعر البرنامج",
    agreedPrice: "السعر المتفق عليه",

    accountId: "الحساب",
    tripId: "الرحلة",
    roomId: "الغرفة",

    visaRequired: "التأشيرة مطلوبة",
    ticketRequired: "التذكرة مطلوبة",

    passportId: "جواز السفر",
    visaId: "التأشيرة",
    ticketId: "التذكرة",

    confirmed: "مؤكد",
    note: "ملاحظة",
  };

  if (labels[field]) {
    return labels[field];
  }

  return field
    .replace(/([A-Z])/g, " $1")
    .replace(/^./, (char) => char.toUpperCase());
};

const getChangedFields = (oldData, newData) => {
  const oldObject = oldData && typeof oldData === "object" ? oldData : {};

  const newObject = newData && typeof newData === "object" ? newData : {};

  const keys = new Set([...Object.keys(oldObject), ...Object.keys(newObject)]);

  return [...keys].filter((key) => {
    return JSON.stringify(oldObject[key]) !== JSON.stringify(newObject[key]);
  });
};

export default function AuditLogDetails({ log }) {
  const oldData = log?.oldData;
  const newData = log?.newData;

  /* CREATE */
  if (log?.action === "CREATE") {
    const fields = newData ? Object.entries(newData) : [];

    return (
      <div dir="rtl" className="rounded-xl bg-slate-50 p-4">
        <div className="mb-4 flex items-center gap-2 text-sm font-semibold text-slate-700">
          <FileText size={16} />
          البيانات التي تم إنشاؤها
        </div>

        {fields.length > 0 ? (
          <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
            {fields.map(([field, value]) => (
              <div
                key={field}
                className="rounded-xl border border-slate-200 bg-white p-3"
              >
                <div className="mb-1 text-xs font-semibold text-slate-400">
                  {prettifyField(field)}
                </div>

                <div className="break-all text-sm font-medium text-slate-700">
                  {formatValue(value)}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-sm text-slate-400">لا توجد بيانات متاحة.</div>
        )}
      </div>
    );
  }

  /* DELETE */
  if (log?.action === "DELETE") {
    return (
      <div dir="rtl" className="rounded-xl bg-red-50/50 p-4">
        <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-red-700">
          <FileText size={16} />
          البيانات التي تم حذفها
        </div>

        {oldData ? (
          <pre
            dir="ltr"
            className="max-h-80 overflow-auto rounded-xl border border-red-100 bg-white p-4 text-xs leading-6 text-slate-600"
          >
            {JSON.stringify(oldData, null, 2)}
          </pre>
        ) : (
          <div className="text-sm text-slate-400">لا توجد بيانات متاحة.</div>
        )}
      </div>
    );
  }

  /* UPDATE */
  const changedFields = getChangedFields(oldData, newData);

  if (changedFields.length === 0) {
    return (
      <div
        dir="rtl"
        className="rounded-xl bg-slate-50 p-4 text-sm text-slate-400"
      >
        لم يتم اكتشاف أي تغييرات.
      </div>
    );
  }

  return (
    <div dir="rtl" className="rounded-xl bg-slate-50 p-4">
      <div className="mb-4 flex items-center gap-2 text-sm font-semibold text-slate-700">
        <FileText size={16} />
        الحقول التي تم تغييرها
      </div>

      <div className="space-y-3">
        {changedFields.map((field) => {
          const oldValue = oldData?.[field];
          const newValue = newData?.[field];

          return (
            <div
              key={field}
              className="rounded-xl border border-slate-200 bg-white p-3"
            >
              <div className="mb-2 text-xs font-semibold text-slate-500">
                {prettifyField(field)}
              </div>

              <div className="flex flex-col gap-2 md:flex-row md:items-center">
                <div className="min-w-0 flex-1 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">
                  <span className="mb-1 block text-[10px] font-semibold text-red-400">
                    القيمة القديمة
                  </span>

                  <span className="break-all">{formatValue(oldValue)}</span>
                </div>

                <ArrowRight
                  size={16}
                  className="mx-auto rotate-180 shrink-0 text-slate-400 md:rotate-0"
                />

                <div className="min-w-0 flex-1 rounded-lg bg-emerald-50 px-3 py-2 text-xs text-emerald-700">
                  <span className="mb-1 block text-[10px] font-semibold text-emerald-500">
                    القيمة الجديدة
                  </span>

                  <span className="break-all">{formatValue(newValue)}</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
