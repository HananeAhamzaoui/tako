import { WalletCards, ChevronDown } from "lucide-react";

export default function Program({
  form,
  updateForm,
  programs,
  programsLoading,
  saving,
  handleProgramChange,
  inputClass,
  labelClass,
}) {
  return (
    <section className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
      <div className="mb-5 flex items-center gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
          <WalletCards size={19} strokeWidth={2.2} />
        </div>

        <div>
          <h3 className="text-sm font-bold text-slate-800">
            البرنامج والأسعار
          </h3>

          <p className="mt-0.5 text-[11px] text-slate-400">
            اختر البرنامج وحدد الأسعار المالية
          </p>
        </div>
      </div>

      <div>
        <label className={labelClass}>البرنامج</label>

        <div className="relative">
          <select
            value={form.programId}
            onChange={(e) => handleProgramChange(e.target.value)}
            disabled={programsLoading || saving}
            className={`${inputClass} appearance-none pl-10`}
          >
            <option value="">
              {programsLoading ? "جاري تحميل البرامج..." : "بدون برنامج"}
            </option>

            {programs.map((program) => (
              <option key={program._id} value={program._id}>
                برنامج {program.number} - {program.name} -{" "}
                {Number(program.price || 0).toLocaleString("fr-MA")} DH
              </option>
            ))}
          </select>

          <ChevronDown
            size={17}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className={labelClass}>سعر البرنامج</label>

          <div className="relative">
            <input
              type="number"
              min="0"
              step="0.01"
              placeholder="اختياري"
              value={form.programPrice}
              onChange={(e) => updateForm("programPrice", e.target.value)}
              disabled={saving}
              className={`${inputClass} pl-14`}
            />

            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[10px] font-bold text-slate-400">
              DH
            </span>
          </div>
        </div>

        <div>
          <label className={labelClass}>السعر المتفق عليه</label>

          <div className="relative">
            <input
              type="number"
              min="0"
              step="0.01"
              placeholder="اختياري"
              value={form.agreedPrice}
              onChange={(e) => updateForm("agreedPrice", e.target.value)}
              disabled={saving}
              className={`${inputClass} pl-14`}
            />

            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[10px] font-bold text-slate-400">
              DH
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
