import {
  X,
  UserCheck,
  UserPlus,
  BedDouble,
  Building2,
  UsersRound,
  AlertCircle,
} from "lucide-react";

export default function Header({
  isEdit,
  room,
  close,
  saving,
  creatingSource,
  capacity,
  occupied,
  isFull,
}) {
  console.log("HEADER DATA:", {
    isEdit,
    room,
    capacity,
    occupied,
    isFull,
  });
  return (
    <div className="shrink-0 border-b border-slate-100 bg-white px-5 py-5 sm:px-7">
      <div className="flex items-start justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-blue-500 text-white shadow-lg shadow-blue-100">
            {isEdit ? (
              <UserCheck size={23} strokeWidth={2} />
            ) : (
              <UserPlus size={23} strokeWidth={2} />
            )}
          </div>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-extrabold tracking-tight text-slate-900">
                {isEdit ? "تعديل معتمر" : "إضافة معتمر"}
              </h2>

              <span className="rounded-full bg-blue-50 px-2.5 py-1 text-[10px] font-bold text-blue-600">
                {isEdit ? "تعديل البيانات" : "بيانات جديدة"}
              </span>
            </div>

            <p className="mt-1 text-xs text-slate-400">
              {isEdit
                ? "عدّل بيانات المعتمر والحساب والعميل والبرنامج والوثائق"
                : "أضف بيانات المعتمر واربطه بالغرفة والحساب العميل والبرنامج"}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={close}
          disabled={saving || creatingSource}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-500 transition hover:border-red-100 hover:bg-red-50 hover:text-red-500 disabled:cursor-not-allowed disabled:opacity-50"
          title="إغلاق"
        >
          <X size={19} />
        </button>
      </div>

      <div className="mt-5 grid grid-cols-3 gap-2">
        <div className="flex items-center gap-2 rounded-xl border border-slate-100 bg-slate-50 px-3 py-2.5">
          <BedDouble size={16} className="text-blue-500" />

          <div className="min-w-0">
            <p className="text-[9px] font-medium text-slate-400">الغرفة</p>

            <p className="truncate text-xs font-bold text-slate-700">
              {room?.number || "-"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-slate-100 bg-slate-50 px-3 py-2.5">
          <Building2 size={16} className="text-orange-500" />

          <div className="min-w-0">
            <p className="text-[9px] font-medium text-slate-400">النوع</p>

            <p className="truncate text-xs font-bold text-slate-700">
              {room?.type || "-"}
            </p>
          </div>
        </div>

        <div
          className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 ${
            isFull
              ? "border-orange-100 bg-orange-50"
              : "border-emerald-100 bg-emerald-50"
          }`}
        >
          <UsersRound
            size={16}
            className={isFull ? "text-orange-500" : "text-emerald-500"}
          />

          <div className="min-w-0">
            <p
              className={`text-[9px] font-medium ${
                isFull ? "text-orange-500" : "text-emerald-500"
              }`}
            >
              الإشغال
            </p>

            <p
              dir="ltr"
              className={`text-xs font-extrabold ${
                isFull ? "text-orange-700" : "text-emerald-700"
              }`}
            >
              {occupied} / {capacity}
            </p>
          </div>
        </div>
      </div>

      {isFull && !isEdit && (
        <div className="mt-3 flex items-center gap-2 rounded-xl border border-orange-100 bg-orange-50 px-3 py-2 text-[11px] font-medium text-orange-700">
          <AlertCircle size={15} />

          <span>الغرفة ممتلئة، ولكن يمكنك إضافة معتمر إضافي.</span>
        </div>
      )}
    </div>
  );
}
