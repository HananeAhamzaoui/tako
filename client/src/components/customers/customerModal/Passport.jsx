import { FileText, Upload, Eye, X } from "lucide-react";

/* =====================================================
   DATE HELPERS
===================================================== */

const parseDateInput = (value) => {
  if (!value) return null;

  const [year, month, day] = value.split("-").map(Number);

  return new Date(year, month - 1, day);
};

const addMonths = (date, months) => {
  const result = new Date(date);

  const originalDay = result.getDate();

  result.setDate(1);
  result.setMonth(result.getMonth() + months);

  const lastDayOfMonth = new Date(
    result.getFullYear(),
    result.getMonth() + 1,
    0
  ).getDate();

  result.setDate(Math.min(originalDay, lastDayOfMonth));

  return result;
};

const getPassportExpiryStatus = (expiryDate) => {
  if (!expiryDate) return null;

  const expiry = parseDateInput(expiryDate);

  if (!expiry || Number.isNaN(expiry.getTime())) {
    return null;
  }

  const today = new Date();

  today.setHours(0, 0, 0, 0);

  const sixMonthsFromToday = addMonths(today, 6);
  const oneYearFromToday = addMonths(today, 12);

  /* =====================================================
     EXPIRED
  ===================================================== */

  if (expiry < today) {
    return {
      type: "expired",
      message: "جواز السفر منتهي الصلاحية",
      className:
        "border-red-200 bg-red-50 text-red-600",
    };
  }

  /* =====================================================
     LESS THAN 6 MONTHS
  ===================================================== */

  if (expiry < sixMonthsFromToday) {
    return {
      type: "danger",
      message:
        "تنبيه: جواز السفر سينتهي خلال أقل من 6 أشهر",
      className:
        "border-red-200 bg-red-50 text-red-600",
    };
  }

  /* =====================================================
     6 MONTHS TO LESS THAN 1 YEAR
  ===================================================== */

  if (expiry < oneYearFromToday) {
    return {
      type: "warning",
      message:
        "جواز السفر ساري، لكن تنتهي صلاحيته خلال أقل من سنة",
      className:
        "border-amber-200 bg-amber-50 text-amber-700",
    };
  }

  /* =====================================================
     1 YEAR OR MORE
  ===================================================== */

  return {
    type: "valid",
    message: "جواز السفر ساري الصلاحية",
    className:
      "border-emerald-200 bg-emerald-50 text-emerald-600",
  };
};

export default function Passport({
  form,
  updateForm,

  saving,

  passportPreview,

  handlePassportFile,
  removePassportFile,

  inputClass,
  labelClass,
}) {
  const passportExpiryStatus = getPassportExpiryStatus(
    form.passportExpiryDate
  );

  return (
    <div className="space-y-6">
      {/* =====================================================
          HEADER
      ===================================================== */}

      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
          <FileText size={19} strokeWidth={2.2} />
        </div>

        <div>
          <h3 className="text-sm font-bold text-slate-800">
            جواز السفر
          </h3>

          <p className="mt-0.5 text-[11px] text-slate-400">
            معلومات وصورة جواز السفر
          </p>
        </div>
      </div>

      {/* =====================================================
          NUMBER + EXPIRY
      ===================================================== */}

      <div className="grid grid-cols-2 gap-4">
        {/* PASSPORT NUMBER */}

        <div>
          <label className={labelClass}>
            رقم جواز السفر
          </label>

          <input
            type="text"
            value={form.passportNumber || ""}
            onChange={(e) =>
              updateForm("passportNumber", e.target.value)
            }
            disabled={saving}
            placeholder="رقم الجواز"
            className={inputClass}
          />
        </div>

        {/* PASSPORT EXPIRY */}

        <div>
          <label className={labelClass}>
            تاريخ انتهاء الجواز
          </label>

          <input
            type="date"
            value={form.passportExpiryDate || ""}
            onChange={(e) =>
              updateForm("passportExpiryDate", e.target.value)
            }
            disabled={saving}
            className={inputClass}
          />

          {/* =====================================================
              EXPIRY STATUS
              DISPLAY ONLY — DOES NOT BLOCK ADDING
          ===================================================== */}

          {passportExpiryStatus && (
            <div
              className={`mt-2 rounded-xl border px-3 py-2 text-xs font-bold ${passportExpiryStatus.className}`}
            >
              {passportExpiryStatus.message}
            </div>
          )}
        </div>
      </div>

      {/* =====================================================
          NEW PASSPORT IMAGE PREVIEW
      ===================================================== */}

      {passportPreview && (
        <div>
          <label className={labelClass}>
            صورة جواز السفر
          </label>

          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-50">
            <img
              src={passportPreview}
              alt="Passport preview"
              className="max-h-[350px] w-full object-contain"
            />

            <div className="flex items-center justify-between border-t border-slate-200 bg-white p-3">
              <span className="text-xs font-medium text-slate-500">
                الصورة المحددة
              </span>

              <a
                href={passportPreview}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-2 rounded-lg bg-slate-100 px-3 py-2 text-xs font-bold text-slate-600 transition hover:bg-slate-200"
              >
                <Eye size={14} />
                معاينة
              </a>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================
          UPLOAD
      ===================================================== */}

      <div>
        <label className={labelClass}>
          {passportPreview
            ? "تغيير صورة الجواز"
            : "رفع صورة الجواز"}
        </label>

        <label
          className={`flex cursor-pointer items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50 p-6 transition hover:border-blue-300 hover:bg-blue-50/50 ${
            saving ? "pointer-events-none opacity-50" : ""
          }`}
        >
          <Upload size={20} className="text-slate-400" />

          <div>
            <p className="text-sm font-bold text-slate-700">
              اختر صورة
            </p>

            <p className="mt-1 text-[11px] text-slate-400">
              JPG أو PNG
            </p>
          </div>

          <input
            type="file"
            accept="image/jpeg,image/png"
            onChange={handlePassportFile}
            disabled={saving}
            className="hidden"
          />
        </label>

        {/* =====================================================
            REMOVE SELECTED IMAGE
        ===================================================== */}

        {passportPreview && (
          <button
            type="button"
            onClick={removePassportFile}
            disabled={saving}
            className="mt-3 flex items-center gap-2 text-xs font-bold text-red-500 hover:text-red-600"
          >
            <X size={14} />
            إلغاء الصورة
          </button>
        )}
      </div>

      {/* =====================================================
          NO IMAGE
      ===================================================== */}

      {!passportPreview && (
        <div className="rounded-xl bg-slate-50 p-4 text-xs text-slate-500">
          لم يتم اختيار صورة لجواز السفر بعد.
        </div>
      )}
    </div>
  );
}