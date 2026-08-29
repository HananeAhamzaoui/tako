import { useState } from "react";

import {
  BedDouble,
  UserPlus,
  Users,
  AlertTriangle,
  CheckCircle2,
  FileText,
  Plus,
  UserRound,
  ChevronUp,
} from "lucide-react";

import CustomerCard from "./CustomerCard";

export default function RoomCard({ room, openCustomerModal }) {
  // =====================================================
  // STATES
  // =====================================================

  const [isCollapsed, setIsCollapsed] = useState(true);

  // =====================================================
  // ROOM DATA
  // =====================================================

  const capacity = Number(room?.capacity || 0);

  const customers = Array.isArray(room?.customers) ? room.customers : [];

  const occupied = customers.length;

  const isFull = capacity > 0 && occupied >= capacity;

  const slotCount = Math.max(capacity, customers.length);

  const slots = Array.from(
    { length: slotCount },
    (_, index) => customers[index] || null,
  );

  const occupancyPercentage =
    capacity > 0 ? Math.min((occupied / capacity) * 100, 100) : 0;

  // =====================================================
  // TOGGLE COLLAPSE
  // =====================================================

  const toggleCollapse = () => {
    setIsCollapsed((prev) => !prev);
  };

  // =====================================================
  // RETURN
  // =====================================================

  return (
    <div
      className="
        group
        overflow-hidden
        rounded-[22px]
        border
        border-slate-200
        bg-slate-50
        shadow-[0_4px_20px_rgba(15,23,42,0.045)]
        transition-all
        duration-300
        hover:border-blue-200
        hover:bg-white
        hover:shadow-[0_12px_30px_rgba(15,23,42,0.08)]
      "
    >
      {/* =====================================================
          ROOM HEADER
      ===================================================== */}

      <div
        className="
          relative
          overflow-hidden
          border-b
          border-blue-100
          bg-gradient-to-br
          from-blue-50
          via-white
          to-indigo-50/70
          p-4
          sm:p-5
        "
      >
        {/* DECORATIVE CIRCLES */}

        <div
          className="
            pointer-events-none
            absolute
            -left-14
            -top-14
            h-32
            w-32
            rounded-full
            bg-blue-200/30
            blur-3xl
          "
        />

        <div
          className="
            pointer-events-none
            absolute
            -bottom-16
            -right-16
            h-36
            w-36
            rounded-full
            bg-indigo-200/25
            blur-3xl
          "
        />

        <div className="relative">
          {/* =================================================
              TOP ROW
          ================================================= */}

          <div
            className="
              flex
              flex-col
              gap-4
              sm:flex-row
              sm:items-center
              sm:justify-between
            "
          >
            {/* ROOM INFO */}

            <div className="flex min-w-0 items-center gap-3">
              {/* ICON */}

              <div
                className="
                  flex
                  h-12
                  w-12
                  shrink-0
                  items-center
                  justify-center
                  rounded-2xl
                  bg-gradient-to-br
                  from-blue-600
                  to-indigo-600
                  text-white
                  shadow-[0_8px_20px_rgba(37,99,235,0.22)]
                  transition-transform
                  duration-300
                  group-hover:scale-105
                "
              >
                <BedDouble size={23} strokeWidth={2} />
              </div>

              {/* DETAILS */}

              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-sm font-extrabold text-slate-900">
                    غرفة {room?.number || "-"}
                  </h3>

                  {room?.type && (
                    <span
                      className="
                        rounded-full
                        border
                        border-blue-100
                        bg-white/90
                        px-2.5
                        py-1
                        text-[9px]
                        font-bold
                        text-blue-600
                        shadow-sm
                      "
                    >
                      {room.type}
                    </span>
                  )}
                </div>

                {/* OCCUPANCY */}

                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <span
                    className={`
                      inline-flex
                      items-center
                      gap-1.5
                      rounded-full
                      px-2.5
                      py-1
                      text-[9px]
                      font-extrabold
                      ring-1
                      ${
                        isFull
                          ? "bg-orange-100 text-orange-700 ring-orange-200"
                          : "bg-emerald-100 text-emerald-700 ring-emerald-200"
                      }
                    `}
                  >
                    {isFull ? (
                      <AlertTriangle size={11} />
                    ) : (
                      <CheckCircle2 size={11} />
                    )}
                    {occupied} / {capacity}
                  </span>

                  <span
                    className="
                      flex
                      items-center
                      gap-1
                      text-[9px]
                      font-semibold
                      text-slate-400
                    "
                  >
                    <Users size={11} />
                    معتمرون
                  </span>
                </div>
              </div>
            </div>

            {/* =================================================
                ACTIONS
            ================================================= */}

            <div className="flex shrink-0 items-center gap-2">
              {/* COLLAPSE */}

              <button
                type="button"
                onClick={toggleCollapse}
                title={isCollapsed ? "فتح الغرفة" : "تصغير الغرفة"}
                aria-label={isCollapsed ? "فتح الغرفة" : "تصغير الغرفة"}
                className="
                  flex
                  h-10
                  w-10
                  shrink-0
                  items-center
                  justify-center
                  rounded-xl
                  border
                  border-slate-200
                  bg-white
                  text-slate-500
                  shadow-sm
                  transition-all
                  duration-200
                  hover:border-blue-200
                  hover:bg-blue-50
                  hover:text-blue-600
                  active:scale-95
                "
              >
                <ChevronUp
                  size={17}
                  strokeWidth={2.5}
                  className={`
                    transition-transform
                    duration-300
                    ${isCollapsed ? "rotate-180" : "rotate-0"}
                  `}
                />
              </button>

              {/* ADD CUSTOMER */}

              <button
                type="button"
                onClick={() => openCustomerModal(room)}
                className="
                  group/button
                  flex
                  shrink-0
                  items-center
                  justify-center
                  gap-2
                  rounded-xl
                  bg-gradient-to-l
                  from-blue-600
                  to-indigo-600
                  px-4
                  py-2.5
                  text-[10px]
                  font-extrabold
                  text-white
                  shadow-[0_6px_18px_rgba(37,99,235,0.20)]
                  transition-all
                  duration-200
                  hover:-translate-y-0.5
                  hover:from-blue-700
                  hover:to-indigo-700
                  hover:shadow-[0_10px_25px_rgba(37,99,235,0.25)]
                  active:translate-y-0
                "
              >
                <UserPlus
                  size={15}
                  className="
                    transition-transform
                    duration-200
                    group-hover/button:scale-110
                  "
                />
                إضافة معتمر
              </button>
            </div>
          </div>

          {/* =================================================
              COLLAPSIBLE HEADER CONTENT
          ================================================= */}

          <div
            className={`
              grid
              transition-all
              duration-300
              ease-in-out
              ${
                isCollapsed
                  ? "grid-rows-[0fr] opacity-0"
                  : "grid-rows-[1fr] opacity-100"
              }
            `}
          >
            <div className="min-h-0 overflow-hidden">
              {/* OCCUPANCY BAR */}

              <div className="relative mt-5">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-[9px] font-semibold text-slate-400">
                    إشغال الغرفة
                  </span>

                  <span
                    className={`
                      text-[9px]
                      font-extrabold
                      ${isFull ? "text-orange-600" : "text-blue-600"}
                    `}
                  >
                    {capacity > 0
                      ? `${Math.round(occupancyPercentage)}%`
                      : "غير محدد"}
                  </span>
                </div>

                <div
                  className="
                    h-2
                    overflow-hidden
                    rounded-full
                    bg-white/80
                    ring-1
                    ring-slate-100
                  "
                >
                  <div
                    className={`
                      h-full
                      rounded-full
                      transition-all
                      duration-500
                      ${
                        isFull
                          ? "bg-gradient-to-l from-orange-500 to-amber-400"
                          : "bg-gradient-to-l from-blue-700 to-indigo-500"
                      }
                    `}
                    style={{
                      width: `${occupancyPercentage}%`,
                    }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* =====================================================
          COLLAPSIBLE BODY
      ===================================================== */}

      <div
        className={`
          grid
          transition-all
          duration-300
          ease-in-out
          ${
            isCollapsed
              ? "grid-rows-[0fr] opacity-0"
              : "grid-rows-[1fr] opacity-100"
          }
        `}
      >
        <div className="min-h-0 overflow-hidden">
          {/* =================================================
              ROOM NOTE
          ================================================= */}

          {room?.note && (
            <div className="px-4 pt-4 sm:px-5">
              <div
                className="
                  flex
                  items-start
                  gap-3
                  rounded-2xl
                  border
                  border-orange-200
                  bg-gradient-to-l
                  from-orange-50
                  to-amber-50/50
                  px-3.5
                  py-3
                  shadow-sm
                "
              >
                <div
                  className="
                    flex
                    h-8
                    w-8
                    shrink-0
                    items-center
                    justify-center
                    rounded-xl
                    bg-orange-100
                    text-orange-600
                  "
                >
                  <FileText size={15} />
                </div>

                <div className="min-w-0">
                  <p className="text-[9px] font-extrabold text-orange-700">
                    ملاحظة الغرفة
                  </p>

                  <p className="mt-1 text-[10px] leading-5 text-orange-700/80">
                    {room.note}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* =================================================
              CUSTOMERS
          ================================================= */}

          <div className="space-y-2.5 p-4 sm:p-5">
            {slots.length > 0 ? (
              slots.map((customer, index) => {
                {
                  /* CUSTOMER */
                }

                if (customer) {
                  return (
                    <div
                      key={customer._id || `customer-${index}`}
                      className="relative"
                    >
                      <CustomerCard customer={customer} />
                    </div>
                  );
                }

                {
                  /* EMPTY SLOT */
                }

                return (
                  <div
                    key={`empty-${room?._id}-${index}`}
                    className="
                      group/empty
                      relative
                      overflow-hidden
                      rounded-2xl
                      border
                      border-dashed
                      border-blue-200
                      bg-gradient-to-l
                      from-blue-50/60
                      via-white
                      to-slate-50
                      px-4
                      py-3
                      transition-all
                      hover:border-blue-300
                      hover:bg-blue-50
                      hover:shadow-sm
                    "
                  >
                    <div className="flex items-center justify-between gap-3">
                      {/* SLOT INFO */}

                      <div className="flex min-w-0 items-center gap-3">
                        <div
                          className="
                            flex
                            h-9
                            w-9
                            shrink-0
                            items-center
                            justify-center
                            rounded-xl
                            border
                            border-blue-100
                            bg-white
                            text-[10px]
                            font-extrabold
                            text-blue-400
                            shadow-sm
                          "
                        >
                          {index + 1}
                        </div>

                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <UserRound size={13} className="text-blue-400" />

                            <p className="text-[10px] font-extrabold text-slate-600">
                              مكان شاغر
                            </p>
                          </div>

                          <p className="mt-0.5 text-[9px] text-slate-400">
                            لم يتم تعيين معتمر لهذا المكان
                          </p>
                        </div>
                      </div>

                      {/* ADD */}

                      <button
                        type="button"
                        onClick={() => openCustomerModal(room)}
                        className="
                          flex
                          shrink-0
                          items-center
                          gap-1.5
                          rounded-xl
                          border
                          border-blue-100
                          bg-white
                          px-3
                          py-2
                          text-[9px]
                          font-extrabold
                          text-blue-600
                          shadow-sm
                          transition-all
                          hover:border-blue-200
                          hover:bg-blue-50
                          hover:shadow
                        "
                      >
                        <Plus size={12} />
                        إضافة
                      </button>
                    </div>
                  </div>
                );
              })
            ) : (
              /* =================================================
                 NO CAPACITY
              ================================================= */

              <div
                className="
                  flex
                  flex-col
                  items-center
                  justify-center
                  rounded-2xl
                  border
                  border-dashed
                  border-slate-200
                  bg-white
                  px-5
                  py-8
                  text-center
                "
              >
                <div
                  className="
                    flex
                    h-12
                    w-12
                    items-center
                    justify-center
                    rounded-2xl
                    bg-slate-100
                    text-slate-300
                  "
                >
                  <BedDouble size={22} />
                </div>

                <p className="mt-3 text-[10px] font-extrabold text-slate-500">
                  سعة الغرفة غير محددة
                </p>

                <p className="mt-1 text-[9px] text-slate-400">
                  لم يتم تحديد عدد الأماكن المتاحة في هذه الغرفة
                </p>

                <button
                  type="button"
                  onClick={() => openCustomerModal(room)}
                  className="
                    mt-4
                    flex
                    items-center
                    gap-1.5
                    rounded-xl
                    bg-blue-50
                    px-3.5
                    py-2
                    text-[9px]
                    font-extrabold
                    text-blue-700
                    transition
                    hover:bg-blue-100
                  "
                >
                  <UserPlus size={12} />
                  إضافة معتمر
                </button>
              </div>
            )}
          </div>

          {/* =================================================
              FOOTER SUMMARY
          ================================================= */}

          {capacity > 0 && (
            <div
              className="
                border-t
                border-slate-200
                bg-white
                px-4
                py-3
                sm:px-5
              "
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div
                    className={`
                      flex
                      h-8
                      w-8
                      items-center
                      justify-center
                      rounded-xl
                      ${
                        isFull
                          ? "bg-orange-100 text-orange-600"
                          : "bg-emerald-100 text-emerald-600"
                      }
                    `}
                  >
                    <Users size={14} />
                  </div>

                  <div>
                    <p className="text-[9px] font-bold text-slate-400">
                      حالة الغرفة
                    </p>

                    <p
                      className={`
                        text-[9px]
                        font-extrabold
                        ${isFull ? "text-orange-600" : "text-emerald-600"}
                      `}
                    >
                      {isFull
                        ? "الغرفة ممتلئة"
                        : `متبقي ${capacity - occupied} مكان`}
                    </p>
                  </div>
                </div>

                <span
                  className={`
                    rounded-full
                    px-3
                    py-1
                    text-[8px]
                    font-extrabold
                    ${
                      isFull
                        ? "bg-orange-100 text-orange-700"
                        : "bg-emerald-100 text-emerald-700"
                    }
                  `}
                >
                  {isFull ? "ممتلئة" : "متاحة"}
                </span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* =====================================================
          COLLAPSED INDICATOR
      ===================================================== */}

      {isCollapsed && (
        <div
          className="
            border-t
            border-blue-100
            bg-gradient-to-l
            from-blue-50/70
            to-slate-50
            px-4
            py-2.5
            text-center
          "
        >
          <span className="text-[9px] font-semibold text-blue-400">
            الغرفة مصغّرة — اضغط على الزر لعرض المعتمرين
          </span>
        </div>
      )}
    </div>
  );
}
