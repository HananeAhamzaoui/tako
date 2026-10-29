
import {
  X,
  UserCheck,
  UserPlus,
  BedDouble,
  Building2,
  UsersRound,
  AlertCircle,
} from "lucide-react";

const BLUE = "#2e72a8";
const ORANGE = "#d17146";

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
  return (
    <div
      className="
        relative shrink-0 overflow-hidden
        px-3 py-3
        sm:px-6 sm:py-5
        lg:px-7 lg:py-6
      "
      style={{
        background:
          "linear-gradient(135deg, #2e72a8 0%, #245f8d 100%)",
      }}
    >
      {/* DECORATIVE BACKGROUND */}

      <div
        className="
          pointer-events-none absolute
          -left-10 -top-16
          h-32 w-32 sm:h-40 sm:w-40
          rounded-full bg-white/[0.08]
        "
      />

      <div
        className="
          pointer-events-none absolute
          -bottom-16 right-16
          h-28 w-28 sm:-bottom-20 sm:right-24
          sm:h-40 sm:w-40
          rounded-full bg-[#d17146]/20
        "
      />

      <div className="relative z-10">

        {/* TITLE ROW */}

        <div className="flex items-center justify-between gap-2 sm:items-start sm:gap-4">
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">

            {/* ICON */}

            <div
              className="
                flex h-9 w-9 shrink-0
                items-center justify-center
                rounded-xl
                border border-white/20
                bg-white/15
                text-white
                shadow-inner
                ring-1 ring-white/10
                sm:h-12 sm:w-12 sm:rounded-2xl
              "
            >
              {isEdit ? (
                <UserCheck
                  size={20}
                  strokeWidth={1.8}
                  className="sm:hidden"
                />
              ) : (
                <UserPlus
                  size={20}
                  strokeWidth={1.8}
                  className="sm:hidden"
                />
              )}

              {isEdit ? (
                <UserCheck
                  size={23}
                  strokeWidth={1.8}
                  className="hidden sm:block"
                />
              ) : (
                <UserPlus
                  size={23}
                  strokeWidth={1.8}
                  className="hidden sm:block"
                />
              )}
            </div>

            {/* TITLE */}

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                <h2 className="text-base font-extrabold tracking-tight text-white sm:text-xl">
                  {isEdit ? "تعديل معتمر" : "إضافة معتمر"}
                </h2>

                <span
                  className="
                    rounded-full
                    border border-white/15
                    bg-white/10
                    px-2 py-0.5
                    text-[9px] font-bold text-white/90
                    sm:px-2.5 sm:py-1 sm:text-[10px]
                  "
                >
                  {isEdit ? "تعديل البيانات" : "بيانات جديدة"}
                </span>
              </div>

              {/* Hide long description on phones */}

              <p className="mt-1 hidden max-w-xl text-xs leading-5 text-white/75 sm:block">
                {isEdit
                  ? "عدّل بيانات المعتمر والحساب والعميل والبرنامج والوثائق"
                  : "أضف بيانات المعتمر واربطه بالغرفة والحساب والعميل والبرنامج"}
              </p>
            </div>
          </div>

          {/* CLOSE BUTTON */}

          <button
            type="button"
            onClick={close}
            disabled={saving || creatingSource}
            className="
              flex h-8 w-8 shrink-0
              items-center justify-center
              rounded-lg
              border border-white/15
              bg-white/10
              text-white
              transition duration-200
              hover:border-white/30
              hover:bg-white/20
              active:scale-95
              disabled:cursor-not-allowed
              disabled:opacity-50
              sm:h-10 sm:w-10 sm:rounded-xl
            "
            title="إغلاق"
            aria-label="إغلاق النافذة"
          >
            <X size={18} strokeWidth={1.8} />
          </button>
        </div>

        {/* ROOM INFORMATION
            Three compact cards in one row on mobile */}

        <div className="mt-3 grid grid-cols-3 gap-1.5 sm:mt-5 sm:gap-2">

          {/* ROOM NUMBER */}

          <div
            className="
              flex min-w-0 items-center gap-1.5
              rounded-lg border border-white/15
              bg-white/[0.09]
              px-2 py-2
              sm:gap-3 sm:rounded-xl sm:px-3 sm:py-3
            "
          >
            <div
              className="
                flex h-7 w-7 shrink-0
                items-center justify-center
                rounded-lg bg-white/10 text-white
                sm:h-9 sm:w-9 sm:rounded-xl
                sm:border sm:border-white/10
              "
            >
              <BedDouble size={15} className="sm:hidden" />
              <BedDouble
                size={18}
                strokeWidth={1.8}
                className="hidden sm:block"
              />
            </div>

            <div className="min-w-0">
              <p className="text-[9px] font-medium leading-4 text-white/65 sm:text-[10px]">
                الغرفة
              </p>

              <p className="truncate text-xs font-bold text-white sm:mt-0.5 sm:text-sm">
                {room?.number || "-"}
              </p>
            </div>
          </div>

          {/* ROOM TYPE */}

          <div
            className="
              flex min-w-0 items-center gap-1.5
              rounded-lg border border-white/15
              bg-white/[0.09]
              px-2 py-2
              sm:gap-3 sm:rounded-xl sm:px-3 sm:py-3
            "
          >
            <div
              className="
                flex h-7 w-7 shrink-0
                items-center justify-center
                rounded-lg border border-[#d17146]/30
                bg-[#d17146]/20 text-white
                sm:h-9 sm:w-9 sm:rounded-xl
              "
            >
              <Building2 size={15} className="sm:hidden" />
              <Building2
                size={18}
                strokeWidth={1.8}
                className="hidden sm:block"
              />
            </div>

            <div className="min-w-0">
              <p className="text-[9px] font-medium leading-4 text-white/65 sm:text-[10px]">
                نوع الغرفة
              </p>

              <p className="truncate text-xs font-bold text-white sm:mt-0.5 sm:text-sm">
                {room?.type || "-"}
              </p>
            </div>
          </div>

          {/* OCCUPANCY */}

          <div
            className={`
              flex min-w-0 items-center gap-1.5
              rounded-lg border px-2 py-2
              sm:gap-3 sm:rounded-xl sm:px-3 sm:py-3
              ${isFull
                ? "border-[#d17146]/40 bg-[#d17146]/15"
                : "border-emerald-300/20 bg-emerald-400/10"
              }
            `}
          >
            <div
              className={`
                flex h-7 w-7 shrink-0
                items-center justify-center
                rounded-lg border
                sm:h-9 sm:w-9 sm:rounded-xl
                ${isFull
                  ? "border-[#d17146]/30 bg-[#d17146]/20 text-orange-100"
                  : "border-emerald-300/20 bg-emerald-300/10 text-emerald-100"
                }
              `}
            >
              <UsersRound size={15} className="sm:hidden" />
              <UsersRound
                size={18}
                strokeWidth={1.8}
                className="hidden sm:block"
              />
            </div>

            <div className="min-w-0">
              <p
                className={`
                  text-[9px] font-medium leading-4 sm:text-[10px]
                  ${isFull
                    ? "text-orange-100/80"
                    : "text-emerald-100/80"
                  }
                `}
              >
                الإشغال
              </p>

              <p
                dir="ltr"
                className="text-xs font-extrabold text-white sm:mt-0.5 sm:text-sm"
              >
                {occupied} / {capacity}
              </p>
            </div>
          </div>
        </div>

        {/* FULL ROOM WARNING */}

        {isFull && !isEdit && (
          <div
            className="
              mt-2 flex items-start gap-2
              rounded-lg border border-[#d17146]/30
              bg-[#d17146]/15
              px-2.5 py-2
              text-[10px] font-semibold leading-4 text-white
              sm:mt-3 sm:items-center sm:rounded-xl
              sm:px-3 sm:py-2.5 sm:text-xs
            "
          >
            <AlertCircle
              size={15}
              className="mt-0.5 shrink-0 text-orange-200 sm:mt-0"
            />

            <span>
              الغرفة ممتلئة. يرجى التأكد من السعة قبل إضافة معتمر جديد.
            </span>
          </div>
        )}
      </div>

      {/* ORANGE ACCENT */}

      <div
        className="
          absolute bottom-0 right-0
          h-0.5 w-16 rounded-l-full
          bg-[#d17146]
          sm:h-1 sm:w-24
        "
      />
    </div>
  );
}
