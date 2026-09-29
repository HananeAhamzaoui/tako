import { Plane, FileText, Ticket, BedDouble, ChevronDown } from "lucide-react";

export default function Requirements({ form, updateForm, saving, inputClass }) {
  return (
    <section className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
      {/* ===================================================== */}
      {/* HEADER */}
      {/* ===================================================== */}

      <div className="mb-5 flex items-center gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
          <Plane size={19} />
        </div>

        <div>
          <h3 className="text-sm font-bold text-slate-800">متطلبات الرحلة</h3>

          <p className="mt-0.5 text-[11px] text-slate-400">
            حدد الوثائق والخدمات المطلوبة لهذا المعتمر
          </p>
        </div>
      </div>

      {/* ===================================================== */}
      {/* REQUIREMENTS */}
      {/* ===================================================== */}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {/* ================================================= */}
        {/* VISA */}
        {/* ================================================= */}

        <div className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
          <div className="mb-3 flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-100 text-blue-600">
              <FileText size={17} />
            </div>

            <div>
              <p className="text-xs font-bold text-slate-700">التأشيرة</p>

              <p className="text-[10px] text-slate-400">هل التأشيرة مطلوبة؟</p>
            </div>
          </div>

          <div className="relative">
            <select
              value={form.visaRequired ? "required" : "not_required"}
              onChange={(e) =>
                updateForm("visaRequired", e.target.value === "required")
              }
              disabled={saving}
              className={`${inputClass} appearance-none pl-10`}
            >
              <option value="not_required">غير مطلوبة</option>

              <option value="required">مطلوبة</option>
            </select>

            <ChevronDown
              size={17}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
          </div>
        </div>

        {/* ================================================= */}
        {/* TICKET */}
        {/* ================================================= */}

        <div className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
          <div className="mb-3 flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-100 text-orange-600">
              <Ticket size={17} />
            </div>

            <div>
              <p className="text-xs font-bold text-slate-700">التذكرة</p>

              <p className="text-[10px] text-slate-400">هل التذكرة مطلوبة؟</p>
            </div>
          </div>

          <div className="relative">
            <select
              value={form.ticketRequired ? "required" : "not_required"}
              onChange={(e) =>
                updateForm("ticketRequired", e.target.value === "required")
              }
              disabled={saving}
              className={`${inputClass} appearance-none pl-10`}
            >
              <option value="not_required">غير مطلوبة</option>

              <option value="required">مطلوبة</option>
            </select>

            <ChevronDown
              size={17}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
          </div>
        </div>

        {/* ================================================= */}
        {/* HOUSING */}
        {/* ================================================= */}

        <div className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
          <div className="mb-3 flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-100 text-emerald-600">
              <BedDouble size={17} />
            </div>

            <div>
              <p className="text-xs font-bold text-slate-700">السكن</p>

              <p className="text-[10px] text-slate-400">هل السكن مطلوب؟</p>
            </div>
          </div>

          <div className="relative">
            <select
              value={form.needsHousing ? "required" : "not_required"}
              onChange={(e) =>
                updateForm("needsHousing", e.target.value === "required")
              }
              disabled={saving}
              className={`${inputClass} appearance-none pl-10`}
            >
              <option value="not_required">غير مطلوب</option>

              <option value="required">مطلوب</option>
            </select>

            <ChevronDown
              size={17}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
