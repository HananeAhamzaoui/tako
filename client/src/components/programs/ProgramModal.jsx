
import { useEffect, useState } from "react";
import { swalWarning } from "../../utils/swal";

import {
  CheckCircle2,
  FileImage,
  Image,
  Layers3,
  Loader2,
  Upload,
  X,
  Plus,
  Hash,
  FileText,
} from "lucide-react";

import api from "../../api";

// =====================================================
// BRAND COLORS
// =====================================================

const ORANGE = "#d17146";
const BLUE = "#2e72a8";

// =====================================================
// INITIAL FORM
// =====================================================

const initialForm = {
  name: "",
  type: "عادي",
  number: "",
};

const programTypes = [
  "عادي",
  "برومو",
  "برومو ثاني",
  "برومو ثالث",
];

// =====================================================
// IMAGE URL
// =====================================================

const getImageUrl = (image) => {
  if (!image) {
    return "";
  }

  if (
    image.startsWith("http://") ||
    image.startsWith("https://") ||
    image.startsWith("blob:")
  ) {
    return image;
  }

  const baseURL = api.defaults.baseURL || "";

  const backendURL = baseURL.replace(/\/api\/?$/, "");

  return `${backendURL}${image.startsWith("/") ? image : `/${image}`}`;
};

// =====================================================
// COMPONENT
// =====================================================

export default function ProgramModal({
  isOpen,
  onClose,
  onSubmit,
  program = null,
  existingPrograms = [],
  isSaving = false,
}) {
  const [form, setForm] = useState(initialForm);

  const [imageFile, setImageFile] = useState(null);

  const [imagePreview, setImagePreview] = useState("");

  const [imageError, setImageError] = useState(false);

  // =====================================================
  // LOAD FORM
  // =====================================================

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    if (program) {
      setForm({
        name: program.name || "",
        type: program.type || "عادي",
        number:
          program.number !== undefined &&
            program.number !== null
            ? String(program.number)
            : "",
      });

      setImageFile(null);

      setImagePreview(getImageUrl(program.image));

      setImageError(false);

      return;
    }

    const maxNumber = existingPrograms.reduce((max, item) => {
      const number = Number(item?.number || 0);

      return Math.max(max, number);
    }, 0);

    setForm({
      ...initialForm,
      number: String(maxNumber + 1),
    });

    setImageFile(null);
    setImagePreview("");
    setImageError(false);
  }, [isOpen, program, existingPrograms]);

  // =====================================================
  // CLEAN OBJECT URL
  // =====================================================

  useEffect(() => {
    return () => {
      if (imagePreview && imagePreview.startsWith("blob:")) {
        URL.revokeObjectURL(imagePreview);
      }
    };
  }, [imagePreview]);

  // =====================================================
  // CHANGE
  // =====================================================

  const handleChange = (field) => (e) => {
    const { value } = e.target;

    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  // =====================================================
  // IMAGE CHANGE
  // =====================================================

  const handleImageChange = async (e) => {
    const file = e.target.files?.[0];

    if (!file) {
      return;
    }

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    if (!allowedTypes.includes(file.type)) {
      await swalWarning(
        "نوع الصورة غير صالح",
        "يسمح فقط بصور JPG و PNG و WEBP",
      );

      e.target.value = "";

      return;
    }

    const maxSize = 20 * 1024 * 1024;

    if (file.size > maxSize) {
      await swalWarning(
        "حجم الصورة كبير",
        "حجم الصورة يجب ألا يتجاوز 20 ميغابايت",
      );

      e.target.value = "";

      return;
    }

    if (imagePreview && imagePreview.startsWith("blob:")) {
      URL.revokeObjectURL(imagePreview);
    }

    const previewUrl = URL.createObjectURL(file);

    setImageFile(file);

    setImagePreview(previewUrl);

    setImageError(false);
  };

  // =====================================================
  // REMOVE NEW IMAGE
  // =====================================================

  const handleRemoveImage = () => {
    if (imagePreview && imagePreview.startsWith("blob:")) {
      URL.revokeObjectURL(imagePreview);
    }

    setImageFile(null);

    setImagePreview(
      program?.image ? getImageUrl(program.image) : "",
    );

    setImageError(false);
  };

  // =====================================================
  // SUBMIT
  // =====================================================

  const handleSubmit = async (e) => {
    e.preventDefault();

    const name = form.name.trim();

    if (!name) {
      return;
    }

    const number = Number(form.number);

    const data = {
      name,
      type: form.type || "",
      number:
        Number.isFinite(number) && number > 0
          ? number
          : undefined,
      imageFile: imageFile || null,
      image: program?.image || "",
    };

    await onSubmit(data);
  };

  // =====================================================
  // STYLES
  // =====================================================

  const inputClass =
    "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-[#2e72a8] focus:ring-4 focus:ring-[#2e72a8]/10";

  const labelClass =
    "mb-2 block text-sm font-semibold text-slate-700";

  // =====================================================
  // DON'T SHOW
  // =====================================================

  if (!isOpen) {
    return null;
  }

  // =====================================================
  // MODAL
  // =====================================================

  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-[2px]"
    >
      <div className="flex max-h-[94vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl">

        {/* =================================================
            HEADER
        ================================================= */}

        <div
          className="relative shrink-0 overflow-hidden px-6 py-5"
          style={{
            background:
              "linear-gradient(135deg, #2e72a8 0%, #245f8d 100%)",
          }}
        >
          {/* DECORATIVE CIRCLES */}

          <div className="pointer-events-none absolute -left-10 -top-16 h-40 w-40 rounded-full bg-white/10" />

          <div className="pointer-events-none absolute -bottom-20 right-20 h-36 w-36 rounded-full bg-[#d17146]/20" />

          {/* HEADER CONTENT */}

          <div className="relative flex items-center justify-between gap-4">

            <div className="flex min-w-0 items-center gap-4">

              {/* HEADER ICON */}

              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/15 shadow-inner ring-1 ring-white/20">
                <Layers3
                  size={24}
                  strokeWidth={1.8}
                  className="text-white"
                />
              </div>

              {/* HEADER TEXT */}

              <div className="min-w-0 text-right">
                <h2 className="text-xl font-bold text-white">
                  {program
                    ? "تعديل البرنامج"
                    : "إضافة برنامج"}
                </h2>

                <p className="mt-1 text-sm text-white/75">
                  {program
                    ? "تعديل معلومات البرنامج"
                    : "إضافة برنامج جديد إلى هذه الرحلة"}
                </p>
              </div>
            </div>

            {/* CLOSE */}

            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/10 text-white transition hover:bg-white/20 disabled:cursor-not-allowed disabled:opacity-50"
              aria-label="إغلاق"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        {/* =================================================
            FORM
        ================================================= */}

        <form
          onSubmit={handleSubmit}
          className="flex min-h-0 flex-1 flex-col"
        >
          {/* SCROLLABLE CONTENT */}

          <div className="min-h-0 flex-1 space-y-6 overflow-y-auto px-6 py-6">

            {/* =================================================
                PROGRAM INFORMATION
            ================================================= */}

            <section>

              {/* SECTION HEADER */}

              <div className="mb-4 flex items-center gap-3">

                <div
                  className="flex h-9 w-9 items-center justify-center rounded-xl"
                  style={{
                    backgroundColor: `${BLUE}12`,
                    color: BLUE,
                  }}
                >
                  <Layers3 size={18} />
                </div>

                <div>
                  <h3 className="text-sm font-bold text-slate-800">
                    معلومات البرنامج
                  </h3>

                  <p className="text-xs text-slate-400">
                    البيانات الأساسية للبرنامج
                  </p>
                </div>
              </div>

              {/* NUMBER + TYPE */}

              <div className="grid gap-4 sm:grid-cols-2">

                {/* NUMBER */}

                <div>
                  <label className={labelClass}>
                    رقم البرنامج
                  </label>

                  <div className="relative">
                    <Hash
                      size={18}
                      className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-slate-400"
                    />

                    <input
                      type="number"
                      min="1"
                      value={form.number}
                      onChange={handleChange("number")}
                      placeholder="1"
                      className={`${inputClass} pr-11`}
                    />
                  </div>

                  <p className="mt-1.5 text-xs text-slate-400">
                    ترتيب البرنامج داخل الرحلة
                  </p>
                </div>

                {/* TYPE */}

                <div>
                  <label className={labelClass}>
                    نوع البرنامج
                  </label>

                  <select
                    value={form.type}
                    onChange={handleChange("type")}
                    className={inputClass}
                  >
                    {programTypes.map((type) => (
                      <option key={type} value={type}>
                        {type}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* PROGRAM NAME */}

              <div className="mt-4">
                <label className={labelClass}>
                  اسم البرنامج
                </label>

                <div className="relative">
                  <FileText
                    size={18}
                    className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-slate-400"
                  />

                  <input
                    type="text"
                    value={form.name}
                    onChange={handleChange("name")}
                    placeholder="مثال: البرنامج الاقتصادي"
                    required
                    className={`${inputClass} pr-11`}
                  />
                </div>
              </div>
            </section>

            {/* =================================================
                PROGRAM IMAGE
            ================================================= */}

            <section>

              {/* SECTION HEADER */}

              <div className="mb-4 flex items-center gap-3">

                <div
                  className="flex h-9 w-9 items-center justify-center rounded-xl"
                  style={{
                    backgroundColor: `${ORANGE}15`,
                    color: ORANGE,
                  }}
                >
                  <FileImage size={18} />
                </div>

                <div className="flex-1">
                  <h3 className="text-sm font-bold text-slate-800">
                    صورة البرنامج
                  </h3>

                  <p className="text-xs text-slate-400">
                    إضافة أو تغيير صورة البرنامج
                  </p>
                </div>

                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-500">
                  اختياري
                </span>
              </div>

              {/* UPLOAD AREA */}

              <label className="group flex cursor-pointer items-center gap-4 rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50/70 px-5 py-6 transition hover:border-[#2e72a8]/40 hover:bg-[#2e72a8]/[0.03]">

                {/* UPLOAD ICON */}

                <div
                  className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white shadow-sm transition group-hover:bg-[#2e72a8]/10"
                  style={{ color: BLUE }}
                >
                  <Upload size={22} strokeWidth={1.8} />
                </div>

                {/* UPLOAD TEXT */}

                <div className="min-w-0 flex-1">

                  <p className="truncate text-sm font-bold text-slate-700">
                    {imageFile
                      ? imageFile.name
                      : program?.image
                        ? "اختر صورة جديدة لاستبدال الحالية"
                        : "اختر صورة البرنامج"}
                  </p>

                  <p className="mt-1 text-xs text-slate-400">
                    JPG أو PNG أو WEBP — بحد أقصى 20 ميغابايت
                  </p>
                </div>

                {/* BROWSE LABEL */}

                <div
                  className="hidden shrink-0 rounded-xl px-3 py-2 text-xs font-bold sm:block"
                  style={{
                    backgroundColor: `${BLUE}12`,
                    color: BLUE,
                  }}
                >
                  استعراض
                </div>

                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleImageChange}
                  className="hidden"
                />
              </label>
            </section>

            {/* =================================================
                IMAGE PREVIEW
            ================================================= */}

            {imagePreview && (
              <section>

                {/* SECTION HEADER */}

                <div className="mb-4 flex items-center gap-3">

                  <div
                    className="flex h-9 w-9 items-center justify-center rounded-xl"
                    style={{
                      backgroundColor: `${BLUE}12`,
                      color: BLUE,
                    }}
                  >
                    <Image size={18} />
                  </div>

                  <div>
                    <h3 className="text-sm font-bold text-slate-800">
                      معاينة الصورة
                    </h3>

                    <p className="text-xs text-slate-400">
                      {imageFile
                        ? "معاينة الصورة الجديدة"
                        : "الصورة الحالية للبرنامج"}
                    </p>
                  </div>
                </div>

                {/* IMAGE CONTAINER */}

                <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-50/70">

                  {/* PREVIEW BADGE */}

                  <div className="absolute right-3 top-3 z-10 flex items-center gap-1.5 rounded-xl bg-slate-900/70 px-3 py-2 text-xs font-semibold text-white backdrop-blur-sm">
                    <Image size={14} />
                    معاينة
                  </div>

                  {/* IMAGE ERROR */}

                  {imageError ? (
                    <div className="flex h-64 items-center justify-center text-center">

                      <div>
                        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 text-red-500">
                          <Image size={22} />
                        </div>

                        <p className="mt-3 text-sm font-medium text-red-500">
                          تعذر تحميل الصورة
                        </p>
                      </div>
                    </div>
                  ) : (
                    <img
                      src={imagePreview}
                      alt="معاينة البرنامج"
                      onError={() => setImageError(true)}
                      onLoad={() => setImageError(false)}
                      className="max-h-[360px] w-full object-contain"
                    />
                  )}

                  {/* REMOVE NEW IMAGE */}

                  {imageFile && (
                    <button
                      type="button"
                      onClick={handleRemoveImage}
                      disabled={isSaving}
                      className="absolute left-3 top-3 z-10 flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-red-500 shadow-sm transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <X size={15} />
                      إزالة الصورة الجديدة
                    </button>
                  )}
                </div>
              </section>
            )}
          </div>

          {/* =================================================
              FOOTER
          ================================================= */}

          <div className="flex shrink-0 items-center justify-between gap-3 border-t border-slate-200 bg-white px-6 py-4">

            {/* FOOTER INFO */}

            <div className="hidden items-center gap-2 text-xs text-slate-400 sm:flex">
              <Layers3 size={15} />

              <span>
                {program
                  ? "تعديل بيانات البرنامج"
                  : "إضافة برنامج جديد"}
              </span>
            </div>

            {/* ACTIONS */}

            <div className="mr-auto flex items-center gap-3">

              {/* CANCEL */}

              <button
                type="button"
                onClick={onClose}
                disabled={isSaving}
                className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                إلغاء
              </button>

              {/* SUBMIT */}

              <button
                type="submit"
                disabled={isSaving || !form.name.trim()}
                className="flex items-center gap-2 rounded-xl px-6 py-2.5 text-sm font-bold text-white shadow-sm transition hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-60"
                style={{
                  backgroundColor: BLUE,
                }}
              >
                {isSaving ? (
                  <>
                    <Loader2
                      size={17}
                      className="animate-spin"
                    />
                    جاري الحفظ...
                  </>
                ) : (
                  <>
                    <CheckCircle2 size={17} />

                    {program
                      ? "حفظ التغييرات"
                      : "إضافة البرنامج"}
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
