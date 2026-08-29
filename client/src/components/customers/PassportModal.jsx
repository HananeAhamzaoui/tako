import { useEffect, useRef } from "react";
import { X, Upload, Loader2, FileText } from "lucide-react";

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

  return (
    <div
      dir="rtl"
      className="
        fixed
        inset-0
        z-50
        flex
        items-center
        justify-center
        bg-slate-950/40
        p-4
        backdrop-blur-sm
      "
    >
      <div
        className="
          w-full
          max-w-md
          overflow-hidden
          rounded-2xl
          bg-white
          shadow-2xl
        "
      >
        {/* HEADER */}

        <div
          className="
            flex
            items-center
            justify-between
            border-b
            border-slate-100
            px-4
            py-3
          "
        >
          <div className="flex items-center gap-2">
            <div
              className="
                flex
                h-8
                w-8
                items-center
                justify-center
                rounded-lg
                bg-blue-50
                text-blue-600
              "
            >
              <FileText size={15} />
            </div>

            <div>
              <h3 className="text-sm font-bold text-slate-800">
                {isEditing ? "تعديل بيانات الجواز" : "إضافة الجواز"}
              </h3>

              <p className="text-[9px] text-slate-400">
                {isEditing
                  ? "تعديل الرقم أو تاريخ الانتهاء أو الصورة"
                  : "أدخل بيانات الجواز"}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="
              flex
              h-7
              w-7
              items-center
              justify-center
              rounded-lg
              text-slate-400
              transition
              hover:bg-slate-100
              hover:text-slate-600
              disabled:opacity-50
            "
          >
            <X size={15} />
          </button>
        </div>

        {/* FORM */}

        <form onSubmit={handleSubmit} className="space-y-4 p-4">
          {/* PASSPORT NUMBER */}

          <div>
            <label className="mb-1 block text-[10px] font-bold text-slate-600">
              رقم الجواز
            </label>

            <input
              type="text"
              value={number || ""}
              onChange={(event) => setNumber(event.target.value)}
              disabled={saving}
              placeholder="أدخل رقم الجواز"
              className="
                w-full
                rounded-xl
                border
                border-slate-200
                bg-slate-50
                px-3
                py-2.5
                text-xs
                text-slate-800
                outline-none
                transition
                focus:border-blue-400
                focus:bg-white
              "
            />
          </div>

          {/* EXPIRY DATE */}

          <div>
            <label className="mb-1 block text-[10px] font-bold text-slate-600">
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
                block
                w-full
                appearance-none
                rounded-xl
                border
                border-slate-200
                bg-slate-50
                px-3
                py-2.5
                text-xs
                text-slate-800
                outline-none
                transition
                focus:border-blue-400
                focus:bg-white
                disabled:cursor-not-allowed
                disabled:opacity-60
              "
            />
          </div>

          {/* IMAGE */}

          <div>
            <label className="mb-1 block text-[10px] font-bold text-slate-600">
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
                flex
                w-full
                items-center
                justify-center
                gap-2
                rounded-xl
                border
                border-dashed
                border-slate-300
                bg-slate-50
                px-3
                py-4
                text-xs
                font-semibold
                text-slate-500
                transition
                hover:border-blue-300
                hover:bg-blue-50
                hover:text-blue-600
              "
            >
              <Upload size={15} />

              {file
                ? file.name
                : existingImage
                  ? "تغيير صورة الجواز"
                  : "اختيار صورة الجواز"}
            </button>

            {existingImage && !file && (
              <p className="mt-1 text-[8px] text-slate-400">
                الصورة الحالية ستبقى كما هي إذا لم تختر صورة جديدة
              </p>
            )}
          </div>

          {/* ERROR */}

          {error && (
            <div
              className="
                rounded-xl
                border
                border-red-200
                bg-red-50
                px-3
                py-2
                text-[10px]
                font-semibold
                text-red-600
              "
            >
              {error}
            </div>
          )}

          {/* ACTIONS */}

          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="
                flex-1
                rounded-xl
                border
                border-slate-200
                bg-white
                px-3
                py-2.5
                text-xs
                font-bold
                text-slate-600
                transition
                hover:bg-slate-50
              "
            >
              إلغاء
            </button>

            <button
              type="submit"
              disabled={saving}
              className="
                flex
                flex-1
                items-center
                justify-center
                gap-2
                rounded-xl
                bg-blue-600
                px-3
                py-2.5
                text-xs
                font-bold
                text-white
                transition
                hover:bg-blue-700
                disabled:cursor-not-allowed
                disabled:opacity-60
              "
            >
              {saving && <Loader2 size={13} className="animate-spin" />}

              {saving
                ? "جاري الحفظ..."
                : isEditing
                  ? "حفظ التعديلات"
                  : "حفظ الجواز"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
