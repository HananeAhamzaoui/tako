import { useEffect, useState } from "react";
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

    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

    if (!allowedTypes.includes(file.type)) {
      window.alert("يسمح فقط بصور JPG و PNG و WEBP");

      e.target.value = "";

      return;
    }

    const maxSize = 20 * 1024 * 1024;

    if (file.size > maxSize) {
      window.alert("حجم الصورة يجب ألا يتجاوز 20 ميغابايت");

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

    setImagePreview(program?.image ? getImageUrl(program.image) : "");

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

      number: Number.isFinite(number) && number > 0 ? number : undefined,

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
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4"
    >
      <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white shadow-2xl">
        {/* HEADER */}

        <div className="flex items-center justify-between border-b border-gray-100 px-6 py-5">
          <div>
            <h2 className="text-xl font-bold text-gray-900">
              {program ? "تعديل البرنامج" : "إضافة برنامج"}
            </h2>

            <p className="mt-1 text-xs text-gray-400">
              {program
                ? "تعديل معلومات البرنامج"
                : "إضافة برنامج جديد إلى هذه الرحلة"}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            className="flex h-9 w-9 items-center justify-center rounded-xl text-xl text-gray-400 transition hover:bg-gray-100 hover:text-gray-800 disabled:opacity-40"
          >
            ×
          </button>
        </div>

        {/* FORM */}

        <form onSubmit={handleSubmit}>
          <div className="space-y-6 p-6">
            {/* NUMBER + TYPE */}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {/* NUMBER */}

              <div>
                <label className="mb-2 block text-xs font-semibold text-gray-700">
                  رقم البرنامج
                </label>

                <input
                  type="number"
                  min="1"
                  name="number"
                  value={form.number}
                  onChange={handleChange}
                  placeholder="1"
                  className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-[#D4A017] focus:ring-2 focus:ring-[#D4A017]/10"
                />

                <p className="mt-1 text-[10px] text-gray-400">
                  ترتيب البرنامج داخل الرحلة
                </p>
              </div>

              {/* TYPE */}

              <div>
                <label className="mb-2 block text-xs font-semibold text-gray-700">
                  نوع البرنامج
                </label>

                <select
                  name="type"
                  value={form.type}
                  onChange={handleChange}
                  className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-[#D4A017] focus:ring-2 focus:ring-[#D4A017]/10"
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
              <label className="mb-2 block text-xs font-semibold text-gray-700">
                اسم البرنامج
              </label>

              <input
                type="text"
                name="name"
                value={form.name}
                onChange={handleChange}
                placeholder="مثال: البرنامج الاقتصادي"
                required
                className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none transition focus:border-[#D4A017] focus:ring-2 focus:ring-[#D4A017]/10"
              />
            </div>

            {/* IMAGE FILE */}

            <div>
              <label className="mb-2 block text-xs font-semibold text-gray-700">
                صورة البرنامج
              </label>

              <label className="flex min-h-[140px] cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-gray-300 bg-gray-50 px-6 py-6 text-center transition hover:border-[#D4A017] hover:bg-[#D4A017]/5">
                <div className="text-3xl">🖼️</div>

                <p className="mt-2 text-xs font-semibold text-gray-700">
                  {imageFile
                    ? imageFile.name
                    : program?.image
                      ? "اختر صورة جديدة لاستبدال الحالية"
                      : "اختر صورة البرنامج"}
                </p>

                <p className="mt-1 text-[10px] text-gray-400">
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
                {imageError ? (
                  <div className="flex h-64 items-center justify-center text-center">
                    <div>
                      <div className="text-3xl">🖼️</div>

                      <p className="mt-2 text-xs text-red-500">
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
                    className="absolute left-3 top-3 rounded-xl bg-white px-3 py-2 text-[10px] font-semibold text-red-500 shadow-md transition hover:bg-red-50 disabled:opacity-50"
                  >
                    إزالة الصورة الجديدة
                  </button>
                )}
              </div>
            )}
          </div>

          {/* FOOTER */}

          <div className="flex justify-start gap-3 border-t border-gray-100 px-6 py-4">
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="rounded-xl border border-gray-200 px-5 py-2.5 text-xs font-semibold text-gray-700 transition hover:bg-gray-50 disabled:opacity-50"
            >
              إلغاء
            </button>

            <button
              type="submit"
              disabled={isSaving || !form.name.trim()}
              className="rounded-xl bg-[#D4A017] px-5 py-2.5 text-xs font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSaving
                ? "جاري الحفظ..."
                : program
                  ? "حفظ التغييرات"
                  : "إضافة البرنامج"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
