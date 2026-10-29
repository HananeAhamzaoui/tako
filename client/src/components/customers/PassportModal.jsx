
import { createPortal } from "react-dom";
import { useEffect, useRef } from "react";
import {
  X,
  Upload,
  Loader2,
  FileText,
  CalendarDays,
  ShieldCheck,
  ImagePlus,
} from "lucide-react";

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

  if (expiry < today) {
    return {
      type: "expired",
      message: "جواز السفر منتهي الصلاحية",
      className: "border-red-200 bg-red-50 text-red-600",
    };
  }

  if (expiry < sixMonthsFromToday) {
    return {
      type: "danger",
      message: "تنبيه: جواز السفر سينتهي خلال أقل من 6 أشهر",
      className: "border-red-200 bg-red-50 text-red-600",
    };
  }

  if (expiry < oneYearFromToday) {
    return {
      type: "warning",
      message:
        "جواز السفر ساري، لكن تنتهي صلاحيته خلال أقل من سنة",
      className: "border-amber-200 bg-amber-50 text-amber-700",
    };
  }

  return {
    type: "valid",
    message: "جواز السفر ساري الصلاحية",
    className: "border-emerald-200 bg-emerald-50 text-emerald-600",
  };
};

export default function PassportModal({
  number,
  expiryDate,
  file,
  existingImage,
  error,
  saving,
  setNumber,
  setExpiryDate,
  setFile,
  setError,
  onClose,
  onSubmit,
  inputRef,
  isEditing,
}) {
  const fileInputRef = useRef(null);

  const passportExpiryStatus =
    getPassportExpiryStatus(expiryDate);

  useEffect(() => {
    if (inputRef) {
      inputRef.current = fileInputRef.current;
    }
  }, [inputRef]);

  const handleFileChange = (event) => {
    const selectedFile = event.target.files?.[0];

    if (!selectedFile) return;

    setError?.("");
    setFile?.(selectedFile);
  };

  const handleSubmit = (event) => {
    event.preventDefault();

    onSubmit(event);
  };

  return createPortal(
    <div
      dir="rtl"
      className="
        fixed inset-0 z-[9999]
        flex items-center justify-center
        bg-slate-950/45
        p-4
        backdrop-blur-sm
      "
    >
      <div
        className="
          w-full max-w-md
          overflow-hidden
          rounded-2xl
          border border-slate-100
          bg-white
          shadow-2xl
          shadow-slate-900/20
        "
      >
        {/* HEADER */}

        <div
          className="
            relative overflow-hidden
            bg-gradient-to-l from-[#2E72A8] to-[#245A87]
            px-5 py-4
          "
        >
          <div
            className="
              pointer-events-none absolute
              -left-8 -top-10
              h-28 w-28
              rounded-full
              border-[18px] border-white/5
            "
          />

          <div
            className="
              pointer-events-none absolute
              -left-2 -bottom-12
              h-24 w-24
              rounded-full
              bg-white/5
            "
          />

          <div className="relative flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <div
                className="
                  flex h-11 w-11 shrink-0
                  items-center justify-center
                  rounded-xl
                  border border-white/15
                  bg-white/10
                  text-white
                  shadow-sm
                "
              >
                <FileText size={21} strokeWidth={1.8} />
              </div>

              <div className="min-w-0">
                <h3 className="text-sm font-bold text-white">
                  {isEditing
                    ? "تعديل بيانات الجواز"
                    : "إضافة جواز السفر"}
                </h3>

                <p className="mt-1 text-[10px] leading-4 text-blue-100">
                  {isEditing
                    ? "تحديث بيانات جواز السفر والمستند"
                    : "أدخل معلومات جواز السفر لحفظها"}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              aria-label="إغلاق"
              className="
                flex h-8 w-8 shrink-0
                items-center justify-center
                rounded-lg
                border border-white/15
                bg-white/10
                text-white/80
                transition-all duration-200
                hover:bg-white/20
                hover:text-white
                disabled:cursor-not-allowed
                disabled:opacity-50
              "
            >
              <X size={16} />
            </button>
          </div>

          <div className="relative mt-4 flex items-center gap-2">
            <span className="h-1 w-8 rounded-full bg-[#D17146]" />
            <span className="h-1 w-2 rounded-full bg-white/40" />
            <span className="h-1 w-2 rounded-full bg-white/25" />
          </div>
        </div>

        {/* FORM */}

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          {/* PASSPORT NUMBER */}

          <div>
            <label className="mb-2 flex items-center gap-2 text-xs font-bold text-slate-700">
              <span className="h-4 w-1 rounded-full bg-[#D17146]" />
              رقم الجواز
            </label>

            <input
              type="text"
              value={number || ""}
              onChange={(event) => setNumber(event.target.value)}
              disabled={saving}
              placeholder="أدخل رقم الجواز"
              className="
                w-full rounded-xl
                border border-slate-200
                bg-slate-50/80
                px-3.5 py-3
                text-sm text-slate-800
                placeholder:text-slate-400
                outline-none
                transition-all duration-200
                hover:border-slate-300
                focus:border-[#2E72A8]
                focus:bg-white
                focus:ring-4 focus:ring-[#2E72A8]/10
                disabled:cursor-not-allowed
                disabled:opacity-60
              "
            />
          </div>

          {/* EXPIRY DATE */}

          <div>
            <label className="mb-2 flex items-center gap-2 text-xs font-bold text-slate-700">
              <span className="h-4 w-1 rounded-full bg-[#D17146]" />
              <CalendarDays
                size={15}
                className="text-[#2E72A8]"
              />
              تاريخ انتهاء الجواز
            </label>

            <input
              type="date"
              value={expiryDate || ""}
              onChange={(event) => {
                setExpiryDate(event.target.value);
                setError?.("");
              }}
              disabled={saving}
              className="
                block w-full appearance-none
                rounded-xl
                border border-slate-200
                bg-slate-50/80
                px-3.5 py-3
                text-sm text-slate-800
                outline-none
                transition-all duration-200
                hover:border-slate-300
                focus:border-[#2E72A8]
                focus:bg-white
                focus:ring-4 focus:ring-[#2E72A8]/10
                disabled:cursor-not-allowed
                disabled:opacity-60
              "
            />

            {/* EXPIRY STATUS */}

            {passportExpiryStatus && (
              <div
                className={`
                  mt-3 flex items-start gap-2.5
                  rounded-xl border
                  px-3 py-3
                  text-xs font-semibold leading-5
                  ${passportExpiryStatus.className}
                `}
              >
                <ShieldCheck
                  size={16}
                  className="mt-0.5 shrink-0"
                />

                <span>{passportExpiryStatus.message}</span>
              </div>
            )}
          </div>

          {/* PASSPORT IMAGE */}

          <div>
            <label className="mb-2 flex items-center gap-2 text-xs font-bold text-slate-700">
              <span className="h-4 w-1 rounded-full bg-[#D17146]" />
              صورة الجواز
            </label>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/jpg,image/png,image/webp"
              onChange={handleFileChange}
              disabled={saving}
              className="hidden"
            />

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={saving}
              className="
                group flex w-full
                items-center gap-3
                rounded-xl
                border border-dashed border-slate-300
                bg-slate-50/80
                px-4 py-4
                text-right
                transition-all duration-200
                hover:border-[#2E72A8]
                hover:bg-blue-50/60
                disabled:cursor-not-allowed
                disabled:opacity-60
              "
            >
              <div
                className="
                  flex h-10 w-10 shrink-0
                  items-center justify-center
                  rounded-xl
                  bg-[#2E72A8]/10
                  text-[#2E72A8]
                  transition-colors
                  group-hover:bg-[#2E72A8]
                  group-hover:text-white
                "
              >
                {file ? (
                  <FileText size={19} />
                ) : (
                  <ImagePlus size={19} />
                )}
              </div>

              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-bold text-slate-700 transition-colors group-hover:text-[#2E72A8]">
                  {file
                    ? file.name
                    : existingImage
                      ? "تغيير صورة الجواز"
                      : "اختيار صورة الجواز"}
                </p>

                <p className="mt-1 text-[10px] leading-4 text-slate-400">
                  {file
                    ? "تم اختيار الملف الجديد"
                    : "اختر صورة بصيغة JPG أو PNG أو WEBP"}
                </p>
              </div>

              <Upload
                size={17}
                className="shrink-0 text-slate-400 transition-colors group-hover:text-[#2E72A8]"
              />
            </button>

            {existingImage && !file && (
              <p className="mt-2 flex items-start gap-1.5 text-[10px] leading-5 text-slate-400">
                <ShieldCheck
                  size={13}
                  className="mt-0.5 shrink-0"
                />
                الصورة الحالية ستبقى كما هي إذا لم تختر صورة جديدة
              </p>
            )}
          </div>

          {/* ERROR */}

          {error && (
            <div
              className="
                flex items-start gap-2
                rounded-xl
                border border-red-200
                bg-red-50
                px-3.5 py-3
                text-xs font-semibold
                leading-5 text-red-600
              "
            >
              <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-red-100 text-[10px] font-bold">
                !
              </span>

              <span>{error}</span>
            </div>
          )}

          {/* ACTIONS */}

          <div className="flex gap-3 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="
                flex-1 rounded-xl
                border border-slate-200
                bg-white
                px-4 py-3
                text-xs font-bold text-slate-600
                transition-all duration-200
                hover:border-slate-300
                hover:bg-slate-50
                disabled:cursor-not-allowed
                disabled:opacity-50
              "
            >
              إلغاء
            </button>

            <button
              type="submit"
              disabled={saving}
              className="
                flex flex-1 items-center justify-center gap-2
                rounded-xl
                bg-[#2E72A8]
                px-4 py-3
                text-xs font-bold text-white
                shadow-sm shadow-[#2E72A8]/20
                transition-all duration-200
                hover:bg-[#245A87]
                hover:shadow-md
                active:scale-[0.98]
                disabled:cursor-not-allowed
                disabled:opacity-60
                disabled:shadow-none
              "
            >
              {saving ? (
                <>
                  <Loader2 size={15} className="animate-spin" />
                  جاري الحفظ...
                </>
              ) : (
                <>
                  <span>
                    {isEditing
                      ? "حفظ التعديلات"
                      : "حفظ الجواز"}
                  </span>
                </>
              )}
            </button>
          </div>
        </form>

        {/* FOOTER ACCENT */}

        <div className="h-1 w-full bg-gradient-to-l from-[#D17146] via-[#2E72A8] to-[#2E72A8]" />
      </div>
    </div>,
    document.body
  );
}
