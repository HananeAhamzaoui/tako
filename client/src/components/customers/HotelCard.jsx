import { useState } from "react";

import {
  Hotel,
  MapPin,
  BedDouble,
  Users,
  Layers3,
  Plus,
  ChevronLeft,
  ChevronUp,
} from "lucide-react";

import RoomCard from "./RoomCard";

export default function HotelCard({
  hotel,
  tripId,
  openRoomModal,
  openCustomerModal,
}) {
  const [isCollapsed, setIsCollapsed] = useState(false);

  // =====================================================
  // HOTEL DATA
  // =====================================================

  /*
    Backend returns:

    {
      hotel: {
        _id,
        name,
        city,
        type,
        note
      },
      rooms: []
    }

    So we always use hotel.hotel first.
  */

  const hotelInfo = hotel?.hotel || null;

  // =====================================================
  // ROOMS
  // =====================================================

  /*
    IMPORTANT:

    A hotel can exist in a trip with ZERO rooms.

    Example:

    Trip: Umrah August

    Hotel:
      Anjum Saraya

    Rooms:
      []

    The hotel MUST still be displayed.
  */

  const rooms = Array.isArray(hotel?.rooms) ? hotel.rooms : [];

  // =====================================================
  // HOTEL ID
  // =====================================================

  const hotelId = hotelInfo?._id;

  // =====================================================
  // STATISTICS
  // =====================================================

  /*
    Rooms may exist without customers.

    Example:

    Room 1
      capacity: 4
      customers: []

    Room 2
      capacity: 3
      customers: []

    Total customers = 0
    Total capacity = 7
  */

  const totalCustomers = rooms.reduce((total, room) => {
    return total + (room?.customers?.length || 0);
  }, 0);

  const totalCapacity = rooms.reduce((total, room) => {
    return total + Number(room?.capacity || 0);
  }, 0);

  const availableBeds = Math.max(totalCapacity - totalCustomers, 0);

  const occupancyPercentage =
    totalCapacity > 0
      ? Math.min(Math.round((totalCustomers / totalCapacity) * 100), 100)
      : 0;

  // =====================================================
  // ADD ROOM
  // =====================================================

  const handleOpenRoomModal = () => {
    if (typeof openRoomModal !== "function") {
      console.error(
        "HotelCard: openRoomModal is not a function",
        openRoomModal,
      );

      return;
    }

    if (!tripId) {
      console.error("HotelCard: tripId is missing", tripId);

      return;
    }

    if (!hotelId) {
      console.error("HotelCard: hotelId is missing", hotelInfo);

      return;
    }

    /*
      VERY IMPORTANT:

      The room modal must receive the HOTEL and TRIP context.

      Room will be created with:

      tripId
      hotelId
      type
      capacity
      note
    */

    openRoomModal({
      ...hotelInfo,

      tripId,
    });
  };

  // =====================================================
  // OPEN CUSTOMER
  // =====================================================

  const handleOpenCustomerModal = (room) => {
    if (typeof openCustomerModal !== "function") {
      console.error(
        "HotelCard: openCustomerModal is not a function",
        openCustomerModal,
      );

      return;
    }

    if (!room?._id) {
      console.error("HotelCard: room is missing", room);

      return;
    }

    openCustomerModal(room);
  };

  // =====================================================
  // COLLAPSE
  // =====================================================

  const toggleCollapse = () => {
    setIsCollapsed((prev) => !prev);
  };

  // =====================================================
  // SAFETY
  // =====================================================

  if (!hotelInfo) {
    return null;
  }

  // =====================================================
  // RETURN
  // =====================================================

  return (
    <div
      dir="rtl"
      className="
        group
        overflow-hidden
        rounded-[26px]
        border
        border-slate-200
        bg-slate-100/70
        shadow-[0_8px_35px_rgba(15,23,42,0.055)]
        transition-all
        duration-300
        hover:border-blue-200
        hover:bg-white
        hover:shadow-[0_18px_45px_rgba(15,23,42,0.09)]
      "
    >
      {/* =====================================================
          HEADER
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
          to-indigo-50
        "
      >
        {/* DECORATION */}

        <div
          className="
            pointer-events-none
            absolute
            -left-16
            -top-20
            h-40
            w-40
            rounded-full
            bg-blue-200/25
            blur-3xl
          "
        />

        <div
          className="
            pointer-events-none
            absolute
            -right-16
            -bottom-20
            h-40
            w-40
            rounded-full
            bg-orange-200/20
            blur-3xl
          "
        />

        <div className="relative px-4 py-5 sm:px-6">
          {/* =================================================
              TOP
          ================================================= */}

          <div
            className="
              flex
              flex-col
              gap-5
              lg:flex-row
              lg:items-center
              lg:justify-between
            "
          >
            {/* =================================================
                HOTEL INFO
            ================================================= */}

            <div className="flex min-w-0 items-center gap-3.5">
              <div
                className="
                  flex
                  h-13
                  w-13
                  shrink-0
                  items-center
                  justify-center
                  rounded-2xl
                  bg-gradient-to-br
                  from-blue-600
                  via-blue-600
                  to-indigo-600
                  text-white
                  shadow-[0_10px_25px_rgba(37,99,235,0.25)]
                  transition-transform
                  duration-300
                  group-hover:scale-105
                "
              >
                <Hotel size={23} strokeWidth={2.2} />
              </div>

              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2
                    className="
                      truncate
                      text-[16px]
                      font-black
                      tracking-tight
                      text-slate-900
                      sm:text-[17px]
                    "
                  >
                    {hotelInfo.name || "فندق بدون اسم"}
                  </h2>

                  {hotelInfo.type && (
                    <span
                      className="
                        inline-flex
                        items-center
                        rounded-full
                        border
                        border-blue-200
                        bg-blue-100/70
                        px-2.5
                        py-1
                        text-[9px]
                        font-extrabold
                        text-blue-700
                      "
                    >
                      {hotelInfo.type}
                    </span>
                  )}
                </div>

                <div
                  className="
                    mt-1.5
                    flex
                    items-center
                    gap-1.5
                    text-[11px]
                    font-medium
                    text-slate-400
                  "
                >
                  <MapPin
                    size={13}
                    className="shrink-0 text-orange-500"
                    strokeWidth={2.2}
                  />

                  <span>{hotelInfo.city || "المدينة غير محددة"}</span>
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
                title={isCollapsed ? "فتح الفندق" : "تصغير الفندق"}
                aria-label={isCollapsed ? "فتح الفندق" : "تصغير الفندق"}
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

              {/* ADD ROOM */}

              <button
                type="button"
                onClick={handleOpenRoomModal}
                className="
                  group/button
                  inline-flex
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
                  text-[11px]
                  font-extrabold
                  text-white
                  shadow-[0_6px_18px_rgba(37,99,235,0.20)]
                  transition-all
                  duration-200
                  hover:-translate-y-0.5
                  hover:from-blue-700
                  hover:to-indigo-700
                  hover:shadow-[0_9px_22px_rgba(37,99,235,0.25)]
                  active:translate-y-0
                "
              >
                <Plus
                  size={15}
                  strokeWidth={2.5}
                  className="
                    transition-transform
                    duration-200
                    group-hover/button:rotate-90
                  "
                />

                <span>إضافة غرفة</span>
              </button>
            </div>
          </div>

          {/* =================================================
              CONTENT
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
              {/* =================================================
                  STATISTICS
              ================================================= */}

              <div className="mt-5 grid grid-cols-3 gap-2.5">
                {/* ROOMS */}

                <div
                  className="
                    rounded-2xl
                    border
                    border-blue-100
                    bg-gradient-to-br
                    from-blue-50
                    to-white
                    px-3
                    py-3
                    shadow-sm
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
                        rounded-xl
                        bg-blue-100
                        text-blue-600
                      "
                    >
                      <BedDouble size={15} strokeWidth={2.2} />
                    </div>

                    <div>
                      <p className="text-[9px] font-semibold text-slate-400">
                        الغرف
                      </p>

                      <p className="mt-0.5 text-sm font-black text-slate-800">
                        {rooms.length}
                      </p>
                    </div>
                  </div>
                </div>

                {/* CUSTOMERS */}

                <div
                  className="
                    rounded-2xl
                    border
                    border-orange-100
                    bg-gradient-to-br
                    from-orange-50
                    to-white
                    px-3
                    py-3
                    shadow-sm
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
                        rounded-xl
                        bg-orange-100
                        text-orange-600
                      "
                    >
                      <Users size={15} strokeWidth={2.2} />
                    </div>

                    <div>
                      <p className="text-[9px] font-semibold text-slate-400">
                        المعتمرون
                      </p>

                      <p className="mt-0.5 text-sm font-black text-slate-800">
                        {totalCustomers}
                      </p>
                    </div>
                  </div>
                </div>

                {/* CAPACITY */}

                <div
                  className="
                    rounded-2xl
                    border
                    border-indigo-100
                    bg-gradient-to-br
                    from-indigo-50
                    to-white
                    px-3
                    py-3
                    shadow-sm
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
                        rounded-xl
                        bg-indigo-100
                        text-indigo-600
                      "
                    >
                      <Layers3 size={15} strokeWidth={2.2} />
                    </div>

                    <div>
                      <p className="text-[9px] font-semibold text-slate-400">
                        السعة
                      </p>

                      <p className="mt-0.5 text-sm font-black text-slate-800">
                        {totalCapacity}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* =================================================
                  OCCUPANCY
              ================================================= */}

              {totalCapacity > 0 && (
                <div
                  className="
                    mt-4
                    rounded-2xl
                    border
                    border-slate-200
                    bg-white
                    px-4
                    py-3.5
                    shadow-sm
                  "
                >
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-[9px] font-semibold text-slate-400">
                      نسبة الإشغال
                    </span>

                    <span
                      className={`
                        text-[10px]
                        font-black
                        ${
                          occupancyPercentage >= 90
                            ? "text-orange-600"
                            : "text-blue-600"
                        }
                      `}
                    >
                      {occupancyPercentage}%
                    </span>
                  </div>

                  <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`
                        h-full
                        rounded-full
                        transition-all
                        duration-500
                        ${
                          occupancyPercentage >= 90
                            ? "bg-gradient-to-l from-orange-500 to-amber-400"
                            : "bg-gradient-to-l from-blue-600 to-indigo-500"
                        }
                      `}
                      style={{
                        width: `${occupancyPercentage}%`,
                      }}
                    />
                  </div>

                  <div
                    className="
                      mt-2
                      flex
                      items-center
                      justify-between
                      text-[9px]
                      font-medium
                      text-slate-400
                    "
                  >
                    <span>
                      {totalCustomers} من {totalCapacity} سرير
                    </span>

                    <span
                      className={
                        availableBeds === 0
                          ? "font-extrabold text-orange-500"
                          : "font-semibold text-emerald-500"
                      }
                    >
                      {availableBeds === 0
                        ? "ممتلئ"
                        : `${availableBeds} سرير متاح`}
                    </span>
                  </div>
                </div>
              )}

              {/* =================================================
                  ROOMS
              ================================================= */}

              <div
                className="
                  mt-5
                  rounded-[22px]
                  border
                  border-slate-200
                  bg-white
                  p-3
                  shadow-sm
                  sm:p-4
                "
              >
                <div className="mb-3 flex items-center justify-between px-1">
                  <div className="flex items-center gap-2">
                    <div
                      className="
                        h-2
                        w-2
                        rounded-full
                        bg-gradient-to-r
                        from-orange-500
                        to-amber-400
                      "
                    />

                    <h3 className="text-[11px] font-black text-slate-700">
                      غرف الفندق
                    </h3>

                    <span
                      className="
                        rounded-full
                        bg-slate-100
                        px-2
                        py-0.5
                        text-[9px]
                        font-extrabold
                        text-slate-500
                      "
                    >
                      {rooms.length}
                    </span>
                  </div>

                  {rooms.length > 0 && (
                    <span className="text-[9px] font-semibold text-slate-400">
                      إقامة الرحلة
                    </span>
                  )}
                </div>

                {/* =================================================
                    NO ROOMS
                ================================================= */}

                {rooms.length === 0 ? (
                  <div
                    className="
                      rounded-2xl
                      border
                      border-dashed
                      border-blue-200
                      bg-gradient-to-br
                      from-blue-50/70
                      via-white
                      to-indigo-50/40
                      px-5
                      py-10
                      text-center
                    "
                  >
                    <div
                      className="
                        mx-auto
                        flex
                        h-12
                        w-12
                        items-center
                        justify-center
                        rounded-2xl
                        bg-blue-100
                        text-blue-500
                      "
                    >
                      <BedDouble size={22} strokeWidth={1.8} />
                    </div>

                    <p className="mt-3 text-xs font-extrabold text-slate-600">
                      لا توجد غرف في هذه الرحلة
                    </p>

                    <p className="mt-1 text-[10px] text-slate-400">
                      أضف غرفة لهذا الفندق لبدء إضافة المعتمرين
                    </p>

                    <button
                      type="button"
                      onClick={handleOpenRoomModal}
                      className="
                        mt-4
                        inline-flex
                        items-center
                        gap-1.5
                        rounded-xl
                        bg-blue-600
                        px-4
                        py-2
                        text-[10px]
                        font-extrabold
                        text-white
                        shadow-sm
                        transition-all
                        hover:bg-blue-700
                        active:scale-95
                      "
                    >
                      <Plus size={13} strokeWidth={2.5} />
                      إضافة غرفة
                      <ChevronLeft size={12} strokeWidth={2.5} />
                    </button>
                  </div>
                ) : (
                  <div className="grid gap-3 xl:grid-cols-2">
                    {rooms.map((room) => (
                      <RoomCard
                        key={room?._id}
                        room={room}
                        openCustomerModal={handleOpenCustomerModal}
                      />
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* =====================================================
          COLLAPSED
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
            الفندق مصغّر — اضغط على الزر لعرض الغرف
          </span>
        </div>
      )}
    </div>
  );
}
