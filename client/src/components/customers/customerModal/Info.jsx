import { UserRound } from "lucide-react";

export default function Info({
  form,
  updateForm,
  saving,
  inputClass,
  labelClass,
}) {
  return (
    <section className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
      <div className="mb-5 flex items-center gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
          <UserRound size={19} strokeWidth={2.2} />
        </div>

        <div>
          <h3 className="text-sm font-bold text-slate-800">معلومات المعتمر</h3>

          <p className="mt-0.5 text-[11px] text-slate-400">
            أدخل الاسم بالعربية والفرنسية
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className={labelClass}>الاسم بالعربية</label>

          <input
            type="text"
            placeholder="الاسم"
            value={form.arFirstName}
            onChange={(e) => updateForm("arFirstName", e.target.value)}
            disabled={saving}
            className={inputClass}
          />
        </div>

        <div>
          <label className={labelClass}>النسب بالعربية</label>

          <input
            type="text"
            placeholder="النسب"
            value={form.arLastName}
            onChange={(e) => updateForm("arLastName", e.target.value)}
            disabled={saving}
            className={inputClass}
          />
        </div>

        <div>
          <label className={labelClass}>Prénom</label>

          <input
            type="text"
            placeholder="Prénom"
            value={form.frFirstName}
            onChange={(e) => updateForm("frFirstName", e.target.value)}
            disabled={saving}
            className={`${inputClass} text-left`}
            dir="ltr"
          />
        </div>

        <div>
          <label className={labelClass}>Nom</label>

          <input
            type="text"
            placeholder="Nom"
            value={form.frLastName}
            onChange={(e) => updateForm("frLastName", e.target.value)}
            disabled={saving}
            className={`${inputClass} text-left`}
            dir="ltr"
          />
        </div>
      </div>
    </section>
  );
}
