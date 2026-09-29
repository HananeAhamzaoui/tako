import { ShieldCheck, CircleCheck, CircleX } from "lucide-react";

export default function Confirmation({ form, updateForm }) {
  return (
    <section className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
      <div className="mb-5 flex items-center gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
          <ShieldCheck size={19} />
        </div>

        <div>
          <h3 className="text-sm font-bold text-slate-800">حالة الحجز</h3>

          <p className="mt-0.5 text-[11px] text-slate-400">
            حدد ما إذا كان الحجز مؤكداً
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <label
          className={`group flex cursor-pointer items-center gap-3 rounded-2xl border p-4 transition ${
            form.confirmed
              ? "border-emerald-200 bg-emerald-50 shadow-sm"
              : "border-slate-100 bg-slate-50"
          }`}
        >
          <input
            type="radio"
            name="confirmed"
            checked={form.confirmed === true}
            onChange={() => updateForm("confirmed", true)}
            className="sr-only"
          />

          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
              form.confirmed
                ? "bg-emerald-500 text-white"
                : "bg-white text-slate-400"
            }`}
          >
            <CircleCheck size={21} />
          </div>

          <div>
            <p className="text-xs font-bold">مؤكد</p>

            <p className="mt-0.5 text-[10px] text-slate-400">الحجز مؤكد</p>
          </div>
        </label>

        <label
          className={`group flex cursor-pointer items-center gap-3 rounded-2xl border p-4 transition ${
            !form.confirmed
              ? "border-orange-200 bg-orange-50 shadow-sm"
              : "border-slate-100 bg-slate-50"
          }`}
        >
          <input
            type="radio"
            name="confirmed"
            checked={form.confirmed === false}
            onChange={() => updateForm("confirmed", false)}
            className="sr-only"
          />

          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
              !form.confirmed
                ? "bg-orange-500 text-white"
                : "bg-white text-slate-400"
            }`}
          >
            <CircleX size={21} />
          </div>

          <div>
            <p className="text-xs font-bold">غير مؤكد</p>

            <p className="mt-0.5 text-[10px] text-slate-400">
              الحجز في الانتظار
            </p>
          </div>
        </label>
      </div>
    </section>
  );
}
