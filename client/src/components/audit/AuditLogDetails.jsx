import { FileText } from "lucide-react";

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
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <table className="w-full min-w-[500px] text-right text-sm">
              <thead className="bg-slate-50">
                <tr>
                  <th className="border-b border-slate-200 px-4 py-3 font-semibold text-slate-600">
                    الحقل
                  </th>

                  <th className="border-b border-slate-200 px-4 py-3 font-semibold text-emerald-600">
                    القيمة
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {fields.map(([field, value]) => (
                  <tr key={field} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-medium text-slate-700">
                      {prettifyField(field)}
                    </td>

                    <td className="px-4 py-3 text-slate-600">
                      <div className="whitespace-pre-wrap break-all">
                        {formatValue(value)}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="text-sm text-slate-400">لا توجد بيانات متاحة.</div>
        )}
      </div>
    );
  }

  /* DELETE */
  if (log?.action === "DELETE") {
    const fields = oldData ? Object.entries(oldData) : [];

    return (
      <div dir="rtl" className="rounded-xl bg-red-50/50 p-4">
        <div className="mb-4 flex items-center gap-2 text-sm font-semibold text-red-700">
          <FileText size={16} />
          البيانات التي تم حذفها
        </div>

        {fields.length > 0 ? (
          <div className="overflow-x-auto rounded-xl border border-red-100 bg-white">
            <table className="w-full min-w-[500px] text-right text-sm">
              <thead className="bg-red-50">
                <tr>
                  <th className="border-b border-red-100 px-4 py-3 font-semibold text-slate-600">
                    الحقل
                  </th>

                  <th className="border-b border-red-100 px-4 py-3 font-semibold text-red-600">
                    القيمة المحذوفة
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {fields.map(([field, value]) => (
                  <tr key={field} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-medium text-slate-700">
                      {prettifyField(field)}
                    </td>

                    <td className="px-4 py-3 text-red-700">
                      <div className="whitespace-pre-wrap break-all">
                        {formatValue(value)}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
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

      {/* Changes Table */}
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full min-w-[650px] text-right text-sm">
          <thead className="bg-slate-50">
            <tr>
              <th className="border-b border-slate-200 px-4 py-3 font-semibold text-slate-600">
                الحقل
              </th>

              <th className="border-b border-slate-200 px-4 py-3 font-semibold text-red-600">
                القيمة القديمة
              </th>

              <th className="border-b border-slate-200 px-4 py-3 font-semibold text-emerald-600">
                القيمة الجديدة
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100">
            {changedFields.map((field) => {
              const oldValue = oldData?.[field];
              const newValue = newData?.[field];

              return (
                <tr key={field} className="transition hover:bg-slate-50">
                  {/* Field */}
                  <td className="px-4 py-3 align-top font-semibold text-slate-700">
                    {prettifyField(field)}
                  </td>

                  {/* Old value */}
                  <td className="px-4 py-3 align-top">
                    <div className="rounded-lg bg-red-50 px-3 py-2 text-red-700">
                      <div className="whitespace-pre-wrap break-all">
                        {formatValue(oldValue)}
                      </div>
                    </div>
                  </td>

                  {/* New value */}
                  <td className="px-4 py-3 align-top">
                    <div className="rounded-lg bg-emerald-50 px-3 py-2 text-emerald-700">
                      <div className="whitespace-pre-wrap break-all">
                        {formatValue(newValue)}
                      </div>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
