
import { useState } from "react";

import {
  Hotel,
  MapPin,
  BedDouble,
  Users,
  Layers3,
  Plus,
  Pencil,
  ChevronLeft,
  ChevronUp,
  StickyNote,
} from "lucide-react";

import RoomCard from "./RoomCard";

export default function HotelCard({
  hotel,
  tripId,
  openRoomModal,
  openCustomerModal,
  openEditRoomModal,
  openEditHotelModal,
  onDeleteRoom,
  canCreateRoom,
  canCreateCustomer,
  canUpdateRoom,
  canDeleteRoom,
  canUpdateHotel = false,

  selectedCustomerIds = [],
  isCustomerSelected,
  onToggleCustomer,
  canSelectCustomers = false,
}) {
  const [collapsed, setCollapsed] = useState(true);

  const hotelInfo = hotel?.hotel || null;
  const rooms = Array.isArray(hotel?.rooms) ? hotel.rooms : [];
  const hotelId = hotelInfo?._id;

  // =====================================================
  // HOTEL COLOR PALETTES
  // =====================================================

  const colorPalettes = [
    {
      name: "blue",
      header: "from-blue-50 via-indigo-50 to-blue-100",
      headerHover:
        "group-hover:from-blue-100 group-hover:via-indigo-100 group-hover:to-blue-200",
      border: "border-blue-200/70",
      borderHover: "hover:border-blue-300",
      accent: "from-blue-500 via-indigo-500 to-blue-600",
      icon: "bg-blue-100 text-blue-600",
      stat: "bg-blue-50/70",
      statIcon: "text-blue-500",
      room: "from-blue-50/70 via-indigo-50/50 to-white",
      roomHover:
        "group-hover:from-blue-100 group-hover:via-indigo-50 group-hover:to-blue-50",
      roomBorder: "border-blue-100/80",
      progress: "from-blue-500 to-indigo-500",
    },
    {
      name: "emerald",
      header: "from-emerald-50 via-teal-50 to-emerald-100",
      headerHover:
        "group-hover:from-emerald-100 group-hover:via-teal-100 group-hover:to-emerald-200",
      border: "border-emerald-200/70",
      borderHover: "hover:border-emerald-300",
      accent: "from-emerald-500 via-teal-500 to-emerald-600",
      icon: "bg-emerald-100 text-emerald-600",
      stat: "bg-emerald-50/70",
      statIcon: "text-emerald-500",
      room: "from-emerald-50/70 via-teal-50/50 to-white",
      roomHover:
        "group-hover:from-emerald-100 group-hover:via-teal-50 group-hover:to-emerald-50",
      roomBorder: "border-emerald-100/80",
      progress: "from-emerald-500 to-teal-500",
    },
    {
      name: "violet",
      header: "from-violet-50 via-purple-50 to-violet-100",
      headerHover:
        "group-hover:from-violet-100 group-hover:via-purple-100 group-hover:to-violet-200",
      border: "border-violet-200/70",
      borderHover: "hover:border-violet-300",
      accent: "from-violet-500 via-purple-500 to-violet-600",
      icon: "bg-violet-100 text-violet-600",
      stat: "bg-violet-50/70",
      statIcon: "text-violet-500",
      room: "from-violet-50/70 via-purple-50/50 to-white",
      roomHover:
        "group-hover:from-violet-100 group-hover:via-purple-50 group-hover:to-violet-50",
      roomBorder: "border-violet-100/80",
      progress: "from-violet-500 to-purple-500",
    },
    {
      name: "orange",
      header: "from-orange-50 via-amber-50 to-orange-100",
      headerHover:
        "group-hover:from-orange-100 group-hover:via-amber-100 group-hover:to-orange-200",
      border: "border-orange-200/70",
      borderHover: "hover:border-orange-300",
      accent: "from-orange-500 via-amber-500 to-orange-600",
      icon: "bg-orange-100 text-orange-600",
      stat: "bg-orange-50/70",
      statIcon: "text-orange-500",
      room: "from-orange-50/70 via-amber-50/50 to-white",
      roomHover:
        "group-hover:from-orange-100 group-hover:via-amber-50 group-hover:to-orange-50",
      roomBorder: "border-orange-100/80",
      progress: "from-orange-500 to-amber-500",
    },
    {
      name: "rose",
      header: "from-rose-50 via-pink-50 to-rose-100",
      headerHover:
        "group-hover:from-rose-100 group-hover:via-pink-100 group-hover:to-rose-200",
      border: "border-rose-200/70",
      borderHover: "hover:border-rose-300",
      accent: "from-rose-500 via-pink-500 to-rose-600",
      icon: "bg-rose-100 text-rose-600",
      stat: "bg-rose-50/70",
      statIcon: "text-rose-500",
      room: "from-rose-50/70 via-pink-50/50 to-white",
      roomHover:
        "group-hover:from-rose-100 group-hover:via-pink-50 group-hover:to-rose-50",
      roomBorder: "border-rose-100/80",
      progress: "from-rose-500 to-pink-500",
    },
    {
      name: "cyan",
      header: "from-cyan-50 via-sky-50 to-cyan-100",
      headerHover:
        "group-hover:from-cyan-100 group-hover:via-sky-100 group-hover:to-cyan-200",
      border: "border-cyan-200/70",
      borderHover: "hover:border-cyan-300",
      accent: "from-cyan-500 via-sky-500 to-cyan-600",
      icon: "bg-cyan-100 text-cyan-600",
      stat: "bg-cyan-50/70",
      statIcon: "text-cyan-500",
      room: "from-cyan-50/70 via-sky-50/50 to-white",
      roomHover:
        "group-hover:from-cyan-100 group-hover:via-sky-50 group-hover:to-cyan-50",
      roomBorder: "border-cyan-100/80",
      progress: "from-cyan-500 to-sky-500",
    },
  ];

  // =====================================================
  // STABLE COLOR PER HOTEL
  // =====================================================

  const colorIndex = hotelId
    ? Array.from(String(hotelId)).reduce(
      (sum, char) => sum + char.charCodeAt(0),
      0
    ) % colorPalettes.length
    : 0;

  const colors = colorPalettes[colorIndex];

  // =====================================================
  // HOTEL STATS
  // =====================================================

  const totalCustomers = rooms.reduce(
    (total, room) =>
      total +
      (Array.isArray(room?.customers)
        ? room.customers.length
        : 0),
    0
  );

  const totalCapacity = rooms.reduce(
    (total, room) =>
      total + Number(room?.capacity || 0),
    0
  );

  const availableBeds = Math.max(
    totalCapacity - totalCustomers,
    0
  );

  const occupancyPercentage =
    totalCapacity > 0
      ? Math.min(
        (totalCustomers / totalCapacity) * 100,
        100
      )
      : 0;

  // =====================================================
  // HOTEL NOTE — STRING
  // =====================================================

  const hotelNote =
    typeof hotelInfo?.note === "string"
      ? hotelInfo.note.trim()
      : "";

  // =====================================================
  // HANDLERS
  // =====================================================

  const handleOpenRoom = () => {
    if (typeof openRoomModal === "function") {
      openRoomModal(hotelInfo);
    }
  };

  const handleOpenCustomer = (room) => {
    if (typeof openCustomerModal === "function") {
      openCustomerModal(room, hotelInfo);
    }
  };

  const handleEditRoom = (room) => {
    if (typeof openEditRoomModal === "function") {
      openEditRoomModal(room, hotelInfo);
    }
  };

  // =====================================================
  // EDIT HOTEL
  // =====================================================

  const handleEditHotel = () => {
    if (!canUpdateHotel || !hotelInfo?._id) {
      return;
    }

    if (typeof openEditHotelModal === "function") {
      openEditHotelModal(hotelInfo);
    }
  };

  // =====================================================
  // DELETE ROOM
  // =====================================================

  const handleDeleteRoom = (room) => {
    if (typeof onDeleteRoom === "function") {
      onDeleteRoom(room, hotelInfo);
    }
  };

  // =====================================================
  // RENDER
  // =====================================================

  return (
    <article
      dir="rtl"
      className={`
        group
        overflow-hidden
        rounded-[24px]
        border
        ${colors.border}
        bg-white
        shadow-[0_8px_30px_rgba(15,23,42,0.05)]
        transition-all
        duration-300
        ${colors.borderHover}
        hover:-translate-y-0.5
        hover:shadow-[0_14px_40px_rgba(15,23,42,0.08)]
      `}
    >
      {/* =====================================================
          HOTEL HEADER
      ===================================================== */}

      <div
        className={`
          relative
          bg-gradient-to-br
          ${colors.header}
          ${colors.headerHover}
          transition-all
          duration-500
        `}
      >
        {/* TOP ACCENT LINE */}

        <div
          className={`
            absolute
            inset-x-0
            top-0
            h-1
            bg-gradient-to-l
            ${colors.accent}
          `}
        />

        <div className="p-4 sm:p-5">
          {/* =================================================
              HOTEL TOP ROW
          ================================================= */}

          <div className="flex items-start justify-between gap-4">
            {/* HOTEL INFORMATION */}

            <div className="flex min-w-0 flex-1 items-start gap-3">
              {/* HOTEL ICON */}

              <div
                className={`
                  flex
                  h-12
                  w-12
                  shrink-0
                  items-center
                  justify-center
                  rounded-2xl
                  ${colors.icon}
                  shadow-sm
                `}
              >
                <Hotel className="h-6 w-6" />
              </div>

              {/* HOTEL NAME, CITY AND NOTE */}

              <div className="min-w-0 flex-1">
                {/* NAME + CITY ON SAME LINE */}

                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <h2 className="text-sm font-black text-slate-900 sm:text-base">
                    {hotelInfo?.name || "بدون اسم"}
                  </h2>

                  <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-600 sm:text-sm">
                    <span>(</span>

                    <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />

                    <span>
                      {hotelInfo?.city || "لا توجد مدينة"}
                    </span>

                    <span>)</span>
                  </span>
                </div>

                {/* HOTEL NOTE BELOW NAME */}

                {hotelNote && (
                  <div className="mt-2 flex items-start gap-1.5">
                    <StickyNote className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />

                    <p className="min-w-0 whitespace-pre-wrap break-words text-xs font-medium leading-5 text-slate-600">
                      {hotelNote}
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* HOTEL ACTION BUTTONS */}

            <div className="flex shrink-0 items-center gap-2">
              {/* =================================================
                  EDIT HOTEL
              ================================================= */}

              {canUpdateHotel && (
                <button
                  type="button"
                  onClick={handleEditHotel}
                  disabled={
                    !hotelInfo?._id ||
                    typeof openEditHotelModal !== "function"
                  }
                  title="تعديل الفندق"
                  aria-label="تعديل الفندق"
                  className="
                    flex h-9 w-9 items-center justify-center
                    rounded-xl bg-white/60 text-[#2E72A8]
                    shadow-sm backdrop-blur-sm
                    transition-all duration-200
                    hover:bg-white hover:text-[#245f8d]
                    active:scale-95
                    disabled:cursor-not-allowed
                    disabled:opacity-40
                  "
                >
                  <Pencil className="h-4 w-4" />
                </button>
              )}

              {/* =================================================
                  COLLAPSE BUTTON
              ================================================= */}

              <button
                type="button"
                onClick={() =>
                  setCollapsed((prev) => !prev)
                }
                className="
                  flex h-9 w-9 items-center justify-center
                  rounded-xl bg-white/60 text-slate-500
                  shadow-sm backdrop-blur-sm
                  transition-all duration-200
                  hover:bg-white hover:text-slate-800
                  active:scale-95
                "
                aria-label={
                  collapsed
                    ? "فتح الفندق"
                    : "طي الفندق"
                }
                aria-expanded={!collapsed}
              >
                {collapsed ? (
                  <ChevronLeft className="h-4 w-4" />
                ) : (
                  <ChevronUp className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          {/* =================================================
              HOTEL STATS
          ================================================= */}

          <div className="mt-4 grid grid-cols-3 gap-2">
            {/* ROOMS */}

            <div
              className={`
                rounded-2xl
                ${colors.stat}
                px-3
                py-2.5
                backdrop-blur-sm
              `}
            >
              <div className="flex items-center gap-1.5">
                <Layers3
                  className={`
                    h-3.5
                    w-3.5
                    ${colors.statIcon}
                  `}
                />

                <span className="text-xs font-bold text-slate-500">
                  الغرف
                </span>
              </div>

              <div className="mt-1 font-black text-slate-800">
                {rooms.length}
              </div>
            </div>

            {/* CUSTOMERS */}

            <div
              className={`
                rounded-2xl
                ${colors.stat}
                px-3
                py-2.5
                backdrop-blur-sm
              `}
            >
              <div className="flex items-center gap-1.5">
                <Users
                  className={`
                    h-3.5
                    w-3.5
                    ${colors.statIcon}
                  `}
                />

                <span className="text-xs font-bold text-slate-500">
                  المعتمرون
                </span>
              </div>

              <div className="mt-1 font-black text-slate-800">
                {totalCustomers}
              </div>
            </div>

            {/* AVAILABLE BEDS */}

            <div
              className={`
                rounded-2xl
                ${colors.stat}
                px-3
                py-2.5
                backdrop-blur-sm
              `}
            >
              <div className="flex items-center gap-1.5">
                <BedDouble
                  className={`
                    h-3.5
                    w-3.5
                    ${colors.statIcon}
                  `}
                />

                <span className="text-xs font-bold text-slate-500">
                  الأسرة المتاحة
                </span>
              </div>

              <div className="mt-1 font-black text-slate-800">
                {availableBeds}
              </div>
            </div>
          </div>

          {/* =================================================
              OCCUPANCY
          ================================================= */}

          <div className="mt-4">
            <div className="mb-1.5 flex items-center justify-between">
              <span className="text-[9px] font-bold text-slate-500">
                نسبة الإشغال
              </span>

              <span className="text-[10px] font-black text-slate-700">
                {Math.round(occupancyPercentage)}%
              </span>
            </div>

            <div className="h-1.5 overflow-hidden rounded-full bg-white/60">
              <div
                className={`
                  h-full
                  rounded-full
                  bg-gradient-to-l
                  ${colors.progress}
                  transition-all
                  duration-500
                `}
                style={{
                  width: `${occupancyPercentage}%`,
                }}
              />
            </div>

            <div className="mt-1 flex justify-between text-[8px] font-medium text-slate-400">
              <span>
                {totalCustomers} معتمر
              </span>

              <span>
                {totalCapacity} سرير
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* =====================================================
          ROOMS SECTION
      ===================================================== */}

      {!collapsed && (
        <div
          className={`
            border-t
            border-white/70
            bg-gradient-to-b
            ${colors.room}
          `}
        >
          {/* =================================================
              ROOMS HEADER
          ================================================= */}

          <div
            className="
              flex
              items-center
              justify-between
              gap-3
              border-b
              border-white/60
              bg-white/20
              px-4
              py-3
              backdrop-blur-[2px]
              sm:px-5
            "
          >
            <div>
              <h3 className="text-xs font-black text-slate-800">
                الغرف
              </h3>

              <p className="mt-0.5 text-[9px] text-slate-400">
                إدارة الغرف والمعتمرين
              </p>
            </div>

            {/* ADD ROOM */}

            {canCreateRoom && (
              <button
                type="button"
                onClick={handleOpenRoom}
                className={`
                  flex
                  h-9
                  items-center
                  gap-1.5
                  rounded-xl
                  bg-gradient-to-l
                  ${colors.accent}
                  px-3.5
                  text-[10px]
                  font-bold
                  text-white
                  shadow-sm
                  transition-all
                  duration-200
                  hover:-translate-y-0.5
                  hover:shadow-md
                  active:scale-95
                `}
              >
                <Plus className="h-3.5 w-3.5" />
                إضافة غرفة
              </button>
            )}
          </div>

          {/* =================================================
              ROOM LIST
          ================================================= */}

          <div className="space-y-3 px-4 pb-4 pt-3 sm:px-5">
            {rooms.length > 0 ? (
              rooms.map((room) => (
                <RoomCard
                  key={room?._id}
                  room={room}
                  hotelColors={colors}
                  openCustomerModal={handleOpenCustomer}
                  openEditRoomModal={handleEditRoom}
                  onDeleteRoom={handleDeleteRoom}
                  canCreateCustomer={canCreateCustomer}
                  canUpdateRoom={canUpdateRoom}
                  canDeleteRoom={canDeleteRoom}

                  // =================================================
                  // BULK CUSTOMER SELECTION
                  // =================================================

                  selectedCustomerIds={selectedCustomerIds}
                  isCustomerSelected={isCustomerSelected}
                  onToggleCustomer={onToggleCustomer}
                  canSelectCustomers={canSelectCustomers}
                />
              ))
            ) : (
              /* =================================================
                 EMPTY STATE
              ================================================= */

              <div
                className={`
                  rounded-2xl
                  border
                  border-dashed
                  ${colors.roomBorder}
                  bg-white/30
                  px-5
                  py-10
                  text-center
                  transition-all
                  duration-300
                  hover:bg-white/50
                `}
              >
                <div
                  className={`
                    mx-auto
                    flex
                    h-12
                    w-12
                    items-center
                    justify-center
                    rounded-2xl
                    ${colors.icon}
                  `}
                >
                  <BedDouble className="h-5 w-5" />
                </div>

                <h4 className="mt-3 text-xs font-black text-slate-700">
                  لا توجد غرف
                </h4>

                <p className="mt-1 text-[9px] font-medium text-slate-400">
                  لم تتم إضافة أي غرفة لهذا الفندق بعد
                </p>

                {canCreateRoom && (
                  <button
                    type="button"
                    onClick={handleOpenRoom}
                    className={`
                      mx-auto
                      mt-4
                      flex
                      h-9
                      items-center
                      gap-1.5
                      rounded-xl
                      bg-gradient-to-l
                      ${colors.accent}
                      px-4
                      text-[10px]
                      font-bold
                      text-white
                      shadow-sm
                      transition-all
                      duration-200
                      hover:-translate-y-0.5
                      hover:shadow-md
                      active:scale-95
                    `}
                  >
                    <Plus className="h-3.5 w-3.5" />
                    إضافة أول غرفة
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </article>
  );
}
