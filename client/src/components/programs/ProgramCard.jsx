import api from "../../api";

const typeStyles = {
  عادي: "bg-gray-100 text-gray-700",
  برومو: "bg-amber-100 text-amber-700",
  "برومو ثاني": "bg-orange-100 text-orange-700",
  "برومو ثالث": "bg-red-100 text-red-700",
};

const getImageUrl = (image) => {
  if (!image) {
    return "";
  }

  // Already a complete URL
  if (image.startsWith("http://") || image.startsWith("https://")) {
    return image;
  }

  // Get backend URL from axios baseURL
  const baseURL = api.defaults.baseURL || "";

  // Example:
  // http://localhost:5000/api
  // becomes:
  // http://localhost:5000
  const backendURL = baseURL.replace(/\/api\/?$/, "");

  return `${backendURL}${image.startsWith("/") ? image : `/${image}`}`;
};

export default function ProgramCard({
  program,
  onEdit,
  onDelete,
  onPreview,
  canManage = true,
  canEdit = true,
  canDelete = true,
}) {
  const typeClass = typeStyles[program?.type] || "bg-gray-100 text-gray-600";

  const imageUrl = getImageUrl(program?.image);

  return (
    <article className="overflow-hidden rounded-3xl border border-gray-200 bg-white shadow-sm transition hover:shadow-md">
      {/* =====================================================
          IMAGE
      ===================================================== */}

      <div
        className={`group relative overflow-hidden bg-gray-100 ${
          imageUrl ? "cursor-pointer" : ""
        }`}
        onClick={() => {
          if (imageUrl && onPreview) {
            onPreview(imageUrl);
          }
        }}
      >
        {imageUrl ? (
          <img
            src={imageUrl}
            alt={program?.name || "برنامج"}
            className="h-[280px] w-full object-cover transition duration-300 group-hover:scale-[1.02]"
            onError={(e) => {
              console.error("PROGRAM IMAGE ERROR:", imageUrl);

              e.currentTarget.style.display = "none";
            }}
          />
        ) : (
          <div className="flex h-[280px] items-center justify-center bg-gradient-to-br from-gray-100 to-gray-50">
            <div className="text-center">
              <div className="text-4xl">🖼️</div>

              <p className="mt-2 text-xs text-gray-400">لا توجد صورة</p>
            </div>
          </div>
        )}

        {/* IMAGE PREVIEW */}

        {imageUrl && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/0 transition group-hover:bg-black/20">
            <span className="translate-y-2 rounded-xl bg-white/90 px-4 py-2 text-xs font-semibold text-gray-800 opacity-0 shadow-sm transition group-hover:translate-y-0 group-hover:opacity-100">
              عرض الصورة
            </span>
          </div>
        )}

        {/* NUMBER */}

        <div className="absolute right-4 top-4 flex h-11 min-w-11 items-center justify-center rounded-2xl bg-gray-900 px-3 text-sm font-bold text-white shadow-lg">
          #{program?.number || "-"}
        </div>
      </div>

      {/* =====================================================
          CONTENT
      ===================================================== */}

      <div className="p-5">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h3 className="truncate text-base font-bold text-gray-900">
              {program?.name || "برنامج بدون اسم"}
            </h3>

            <div className="mt-2">
              <span
                className={`inline-flex rounded-lg px-2.5 py-1 text-[10px] font-semibold ${typeClass}`}
              >
                {program?.type || "غير محدد"}
              </span>
            </div>
          </div>

          <div className="shrink-0 rounded-xl bg-gray-50 px-3 py-2 text-center">
            <p className="text-[9px] font-medium text-gray-400">البرنامج</p>

            <p className="text-lg font-bold text-gray-900">
              #{program?.number || "-"}
            </p>
          </div>
        </div>

        {/* =================================================
            ACTIONS
        ================================================= */}

        {canManage && (canEdit || canDelete) && (
          <div className="mt-5 flex gap-2 border-t border-gray-100 pt-4">
            {/* EDIT */}

            {canEdit && onEdit && (
              <button
                type="button"
                onClick={() => onEdit(program)}
                className="flex-1 rounded-xl border border-gray-200 px-4 py-2.5 text-xs font-semibold text-gray-700 transition hover:bg-gray-50"
              >
                تعديل
              </button>
            )}

            {/* DELETE */}

            {canDelete && onDelete && (
              <button
                type="button"
                onClick={() => onDelete(program)}
                className="rounded-xl border border-red-100 px-4 py-2.5 text-xs font-semibold text-red-500 transition hover:bg-red-50"
              >
                حذف
              </button>
            )}
          </div>
        )}
      </div>
    </article>
  );
}
