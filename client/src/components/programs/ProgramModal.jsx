import { useEffect, useState } from "react";
import Swal from "sweetalert2";

import {
  CheckCircle2,
  Image,
  Loader2,
  Upload,
  X,
  Plus,
} from "lucide-react";

import api from "../../api";

const initialForm = {
  name: "",
  type: "عادي",
  number: "",
};

const programTypes = ["عادي", "برومو", "برومو ثاني", "برومو ثالث"];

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
          program.number !== undefined && program.number !== null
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

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  // =====================================================
  // IMAGE CHANGE
  // =====================================================

  const handleImageChange = (e) => {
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
      Swal.fire({
        icon: "warning",
        title: "نوع الصورة غير صالح",
        text: "يسمح فقط بصور JPG و PNG و WEBP",
        confirmButtonText: "حسناً",
        confirmButtonColor: "#D4A017",
      });

      e.target.value = "";

      return;
    }

    const maxSize = 20 * 1024 * 1024;

    if (file.size > maxSize) {
      Swal.fire({
        icon: "warning",
        title: "حجم الصورة كبير",
        text: "حجم الصورة يجب ألا يتجاوز 20 ميغابايت",
        confirmButtonText: "حسناً",
        confirmButtonColor: "#D4A017",
      });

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

      imageFile,
    };

    await onSubmit(data);
  };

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
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
    >
      <div className="max-h-[94vh] w-full max-w-2xl overflow-hidden rounded-[28px] border border-white/50 bg-white shadow-[0_25px_80px_rgba(0,0,0,0.2)]">
        {/* HEADER */}

        <div className="flex items-center justify-between border-b border-gray-100 bg-white px-5 py-5 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#D4A017]/10 text-[#D4A017]">
              {program ? (
                <CheckCircle2 size={20} />
              ) : (
                  <Plus size={21} />
              )}
            </div>

            <div>
              <h2 className="text-lg font-bold text-gray-900">
                {program
                  ? "تعديل البرنامج"
                  : "إضافة برنامج"}
              </h2>

              <p className="mt-1 text-[11px] text-gray-400">
                {program
                  ? "تعديل معلومات البرنامج"
                  : "إضافة برنامج جديد إلى هذه الرحلة"}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            className="flex h-10 w-10 items-center justify-center rounded-xl bg-gray-50 text-gray-400 transition hover:bg-gray-100 hover:text-gray-800 disabled:opacity-40"
          >
            <X size={19} />
          </button>
        </div>

        {/* FORM */}

        <form onSubmit={handleSubmit}>
          <div className="max-h-[calc(94vh-145px)] space-y-6 overflow-y-auto p-5 sm:p-6">
            {/* NUMBER + TYPE */}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {/* NUMBER */}

              <div>
                <label className="mb-2 block text-[11px] font-bold text-gray-700">
                  رقم البرنامج
                </label>

                <input
                  type="number"
                  min="1"
                  name="number"
                  value={form.number}
                  onChange={handleChange}
                  placeholder="1"
                  className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm font-medium text-gray-900 outline-none transition placeholder:text-gray-300 hover:border-gray-300 focus:border-[#D4A017] focus:bg-white focus:ring-4 focus:ring-[#D4A017]/10"
                />

                <p className="mt-1.5 text-[10px] text-gray-400">
                  ترتيب البرنامج داخل الرحلة
                </p>
              </div>

              {/* TYPE */}

              <div>
                <label className="mb-2 block text-[11px] font-bold text-gray-700">
                  نوع البرنامج
                </label>

                <select
                  name="type"
                  value={form.type}
                  onChange={handleChange}
                  className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm font-medium text-gray-900 outline-none transition hover:border-gray-300 focus:border-[#D4A017] focus:bg-white focus:ring-4 focus:ring-[#D4A017]/10"
                >
                  {programTypes.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* NAME */}

            <div>
              <label className="mb-2 block text-[11px] font-bold text-gray-700">
                اسم البرنامج
              </label>

              <input
                type="text"
                name="name"
                value={form.name}
                onChange={handleChange}
                placeholder="مثال: البرنامج الاقتصادي"
                required
                className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-900 outline-none transition placeholder:text-gray-300 hover:border-gray-300 focus:border-[#D4A017] focus:bg-white focus:ring-4 focus:ring-[#D4A017]/10"
              />
            </div>

            {/* IMAGE FILE */}

            <div>
              <div className="mb-2 flex items-center justify-between">
                <label className="block text-[11px] font-bold text-gray-700">
                  صورة البرنامج
                </label>

                <span className="text-[9px] text-gray-400">
                  اختياري
                </span>
              </div>

              <label className="group flex min-h-[155px] cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-gray-200 bg-gray-50/80 px-6 py-7 text-center transition hover:border-[#D4A017]/60 hover:bg-[#D4A017]/5">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-gray-400 shadow-sm transition group-hover:scale-105 group-hover:text-[#D4A017]">
                  <Upload size={22} />
                </div>

                <p className="mt-3 text-xs font-bold text-gray-700">
                  {imageFile
                    ? imageFile.name
                    : program?.image
                      ? "اختر صورة جديدة لاستبدال الحالية"
                      : "اختر صورة البرنامج"}
                </p>

                <p className="mt-1.5 text-[10px] text-gray-400">
                  JPG أو PNG أو WEBP — بحد أقصى 20 ميغابايت
                </p>

                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleImageChange}
                  className="hidden"
                />
              </label>
            </div>

            {/* IMAGE PREVIEW */}

            {imagePreview && (
              <div className="relative overflow-hidden rounded-2xl border border-gray-200 bg-gray-50">
                <div className="absolute right-3 top-3 z-10 flex items-center gap-1.5 rounded-lg bg-black/60 px-2.5 py-1.5 text-[9px] font-bold text-white backdrop-blur-sm">
                  <Image size={11} />
                  معاينة
                </div>

                {imageError ? (
                  <div className="flex h-64 items-center justify-center text-center">
                    <div>
                      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 text-red-400">
                        <Image size={22} />
                      </div>

                      <p className="mt-2 text-xs font-medium text-red-500">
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

                {imageFile && (
                  <button
                    type="button"
                    onClick={handleRemoveImage}
                    disabled={isSaving}
                    className="absolute left-3 top-3 flex items-center gap-1.5 rounded-xl bg-white px-3 py-2 text-[10px] font-bold text-red-500 shadow-lg transition hover:bg-red-50 disabled:opacity-50"
                  >
                    <X size={13} />
                    إزالة الصورة الجديدة
                  </button>
                )}
              </div>
            )}
          </div>

          {/* FOOTER */}

          <div className="flex justify-start gap-3 border-t border-gray-100 bg-gray-50/70 px-5 py-4 sm:px-6">
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-5 py-2.5 text-xs font-bold text-gray-600 shadow-sm transition hover:bg-gray-50 disabled:opacity-50"
            >
              <X size={14} />
              إلغاء
            </button>

            <button
              type="submit"
              disabled={isSaving || !form.name.trim()}
              className="flex items-center gap-2 rounded-xl bg-[#D4A017] px-5 py-2.5 text-xs font-bold text-white shadow-sm shadow-[#D4A017]/20 transition hover:bg-[#bd8e0d] hover:shadow-md disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSaving ? (
                <>
                  <Loader2
                    size={14}
                    className="animate-spin"
                  />
                  جاري الحفظ...
                </>
              ) : (
                <>
                  <CheckCircle2 size={14} />
                  {program
                    ? "حفظ التغييرات"
                    : "إضافة البرنامج"}
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}