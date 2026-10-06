import {
  Eye,
  Image,
  Pencil,
  Trash2,
} from "lucide-react";

import api from "../../api";

const typeStyles = {
  عادي: "bg-gray-100 text-gray-700 border-gray-200",
  برومو: "bg-amber-50 text-amber-700 border-amber-100",
  "برومو ثاني":
    "bg-orange-50 text-orange-700 border-orange-100",
  "برومو ثالث":
    "bg-red-50 text-red-700 border-red-100",
};

const getImageUrl = (image) => {
  if (!image) {
    return "";
  }

  if (
    image.startsWith("http://") ||
    image.startsWith("https://")
  ) {
    return image;
  }

  const baseURL = api.defaults.baseURL || "";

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
  const typeClass =
    typeStyles[program?.type] ||
    "bg-gray-100 text-gray-600 border-gray-200";

  const imageUrl = getImageUrl(program?.image);

  return (
    <article className="overflow-hidden rounded-[24px] border border-gray-200 bg-white shadow-sm transition duration-300 hover:-translate-y-0.5 hover:border-gray-300 hover:shadow-lg">
      {/* IMAGE */}

      <div
        className={`group relative overflow-hidden bg-gray-100 ${imageUrl ? "cursor-pointer" : ""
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
            className="h-[270px] w-full object-cover transition duration-500 group-hover:scale-[1.03]"
            onError={(e) => {
              console.error(
                "PROGRAM IMAGE ERROR:",
                imageUrl,
              );

              e.currentTarget.style.display = "none";
            }}
          />
        ) : (
          <div className="flex h-[270px] items-center justify-center bg-gradient-to-br from-gray-100 to-white">
            <div className="text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-gray-300 shadow-sm">
                <Image size={27} />
              </div>

              <p className="mt-3 text-[10px] text-gray-400">
                لا توجد صورة
              </p>
            </div>
          </div>
        )}

        {/* IMAGE PREVIEW */}

        {imageUrl && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/0 transition group-hover:bg-black/20">
            <span className="flex translate-y-2 items-center gap-2 rounded-xl bg-white/95 px-4 py-2 text-[10px] font-bold text-gray-800 opacity-0 shadow-lg transition group-hover:translate-y-0 group-hover:opacity-100">
              <Eye size={13} />
              عرض الصورة
            </span>
          </div>
        )}

        {/* NUMBER */}

        <div className="absolute right-4 top-4 flex h-11 min-w-11 items-center justify-center rounded-2xl bg-gray-900 px-3 text-sm font-bold text-white shadow-lg">
          #{program?.number || "-"}
        </div>

        {/* TYPE */}

        <div className="absolute left-4 top-4">
          <span
            className={`rounded-xl border bg-white/95 px-3 py-1.5 text-[10px] font-bold shadow-sm ${typeClass}`}
          >
            {program?.type || "غير محدد"}
          </span>
        </div>
      </div>

      {/* CONTENT */}

      <div className="p-5">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="mb-1 text-[9px] font-bold text-gray-400">
              البرنامج
            </p>

            <h3 className="truncate text-base font-bold text-gray-900">
              {program?.name || "برنامج بدون اسم"}
            </h3>

            <div className="mt-2.5">
              <span
                className={`inline-flex rounded-lg border px-2.5 py-1 text-[10px] font-bold ${typeClass}`}
              >
                {program?.type || "غير محدد"}
              </span>
            </div>
          </div>

          <div className="flex h-12 min-w-12 shrink-0 flex-col items-center justify-center rounded-xl border border-gray-100 bg-gray-50">
            <span className="text-[8px] font-medium text-gray-400">
              رقم
            </span>

            <span className="text-base font-bold text-gray-900">
              #{program?.number || "-"}
            </span>
          </div>
        </div>

        {/* ACTIONS */}

        {canManage && (canEdit || canDelete) && (
          <div className="mt-5 flex gap-2 border-t border-gray-100 pt-4">
            {/* EDIT */}

            {canEdit && onEdit && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onEdit(program);
                }}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-xs font-semibold text-gray-700 transition hover:border-[#D4A017]/40 hover:bg-[#D4A017]/5 hover:text-[#A87900] active:scale-[0.98]"
              >
                <Pencil size={14} />
                تعديل
              </button>
            )}

            {/* DELETE */}

            {canDelete && onDelete && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onDelete(program);
                }}
                className="flex items-center justify-center gap-2 rounded-xl border border-red-100 bg-red-50/40 px-4 py-2.5 text-xs font-semibold text-red-500 transition hover:border-red-200 hover:bg-red-50 active:scale-[0.98]"
              >
                <Trash2 size={14} />
                حذف
              </button>
            )}
          </div>
        )}
      </div>
    </article>
  );
}