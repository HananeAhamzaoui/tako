import { useState } from "react";

import {
  BedDouble,
  ChevronDown,
  ChevronUp,
  Edit3,
  Plus,
  Trash2,
  Users,
  StickyNote,
} from "lucide-react";

import Swal from "sweetalert2";

import CustomerCard from "./CustomerCard";

export default function RoomCard({
  room,
  hotelColors,
  openCustomerModal,
  openEditRoomModal,
  onDeleteRoom,
  canCreateCustomer,
  canUpdateRoom,
  canDeleteRoom,

  // =====================================================
  // BULK CUSTOMER SELECTION
  // =====================================================

  selectedCustomerIds = [],
  isCustomerSelected,
  onToggleCustomer,
  canSelectCustomers = false,
}) {
  const [collapsed, setCollapsed] = useState(true);

  const capacity = Number(room?.capacity || 0);

  const customers = Array.isArray(room?.customers) ? room.customers : [];

  const occupied = customers.length;

  const isFull = capacity > 0 && occupied >= capacity;

  const occupancyPercentage =
    capacity > 0 ? Math.min((occupied / capacity) * 100, 100) : 0;

  const colors = hotelColors || {
    room: "from-slate-50 via-slate-50 to-white",

    roomHover:
      "group-hover:from-slate-100 group-hover:via-slate-50 group-hover:to-white",

    roomBorder: "border-slate-200",

    icon: "bg-slate-100 text-slate-600",

    progress: "from-slate-500 to-slate-600",
  };

  // =====================================================
  // ADD CUSTOMER
  // =====================================================

  const handleOpenCustomer = () => {
    if (typeof openCustomerModal === "function") {
      openCustomerModal(room);
    }
  };

  // =====================================================
  // EDIT ROOM
  // =====================================================

  const handleEditRoom = () => {
    if (typeof openEditRoomModal === "function") {
      openEditRoomModal(room);
    }
  };

  // =====================================================
  // DELETE ROOM
  // =====================================================

  const handleDeleteRoom = async () => {
    if (customers.length > 0) {
      await Swal.fire({
        icon: "warning",
        title: "لا يمكن حذف الغرفة",
        text: "يجب إزالة المعتمرين من الغرفة أولاً.",
        confirmButtonText: "حسناً",
        confirmButtonColor: "#3b82f6",
      });

      return;
    }

    const result = await Swal.fire({
      icon: "warning",
      title: "حذف الغرفة؟",
      text: "هل أنت متأكد من حذف هذه الغرفة؟ لا يمكن التراجع عن هذا الإجراء.",
      showCancelButton: true,
      confirmButtonText: "نعم، حذف",
      cancelButtonText: "إلغاء",
      confirmButtonColor: "#ef4444",
      cancelButtonColor: "#64748b",
      reverseButtons: true,
    });

    if (!result.isConfirmed) {
      return;
    }

    if (typeof onDeleteRoom === "function") {
      await onDeleteRoom(room);
    }
  };

  // =====================================================
  // TOGGLE
  // =====================================================

  const toggleCollapsed = () => {
    setCollapsed((previous) => !previous);
  };

  return (
    <div
      dir="rtl"
      className={`
        group
        overflow-hidden
        rounded-2xl
        border
        ${colors.roomBorder}
        ${colors.borderHover || ""}
        bg-gradient-to-br
        ${colors.room}
        shadow-sm
        transition-all
        duration-300
        ${colors.roomHover}
        hover:border-3
        hover:-translate-y-[2px]
        hover:shadow-lg
      `}
    >
      {/* =====================================================
          ROOM HEADER
      ===================================================== */}

      <div
        className="
          flex
          items-center
          justify-between
          gap-3
          border-b
          border-white/70
          bg-white/35
          px-4
          py-3
          backdrop-blur-[2px]
          transition-all
          duration-300
          group-hover:bg-white/20
        "
      >
        {/* ROOM INFO */}

        <div className="flex min-w-0 items-center gap-3">
          {/* ICON */}

          <div
            className={`
              flex
              h-10
              w-10
              shrink-0
              items-center
              justify-center
              rounded-xl
              ${colors.icon}
            `}
          >
            <BedDouble className="h-5 w-5" />
          </div>

          {/* NAME */}

          <div className="min-w-0">
            <h4 className="truncate text-sm font-black text-slate-800">
              غرفة رقم {room?.roomNumber || room?.number || room?.name || "—"}
            </h4>

            {room?.description && (
              <p className="mt-0.5 truncate text-[10px] font-medium text-slate-400">
                {room.description}
              </p>
            )}
          </div>
        </div>

        {/* ACTIONS */}

        <div className="flex shrink-0 items-center gap-1.5">
          {/* ADD CUSTOMER */}

          {canCreateCustomer && (
            <button
              type="button"
              onClick={handleOpenCustomer}
              title="إضافة معتمر"
              className="
                flex
                h-8
                w-8
                items-center
                justify-center
                rounded-lg
                bg-blue-50
                text-blue-600
                transition-all
                duration-200
                hover:-translate-y-0.5
                hover:bg-blue-100
                hover:shadow-sm
                active:scale-95
              "
            >
              <Plus className="h-4 w-4" />
            </button>
          )}

          {/* EDIT */}

          {canUpdateRoom && (
            <button
              type="button"
              onClick={handleEditRoom}
              title="تعديل الغرفة"
              className="
                flex
                h-8
                w-8
                items-center
                justify-center
                rounded-lg
                bg-amber-50
                text-amber-600
                transition-all
                duration-200
                hover:-translate-y-0.5
                hover:bg-amber-100
                hover:shadow-sm
                active:scale-95
              "
            >
              <Edit3 className="h-3.5 w-3.5" />
            </button>
          )}

          {/* DELETE */}

          {canDeleteRoom && (
            <button
              type="button"
              onClick={handleDeleteRoom}
              title="حذف الغرفة"
              className="
                flex
                h-8
                w-8
                items-center
                justify-center
                rounded-lg
                bg-red-50
                text-red-500
                transition-all
                duration-200
                hover:-translate-y-0.5
                hover:bg-red-100
                hover:shadow-sm
                active:scale-95
              "
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}

          {/* COLLAPSE */}

          <button
            type="button"
            onClick={toggleCollapsed}
            title={collapsed ? "عرض التفاصيل" : "تصغير"}
            className="
              flex
              h-8
              w-8
              items-center
              justify-center
              rounded-lg
              bg-slate-100
              text-slate-500
              transition-all
              duration-200
              hover:-translate-y-0.5
              hover:bg-slate-200
              hover:text-slate-700
              hover:shadow-sm
              active:scale-95
            "
          >
            {collapsed ? (
              <ChevronDown className="h-4 w-4" />
            ) : (
              <ChevronUp className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>

      {/* =====================================================
          ALWAYS VISIBLE ROOM SUMMARY
      ===================================================== */}

      <div className="px-4 pb-4 pt-3">
        <div className="grid grid-cols-3 gap-2.5">
          {/* =================================================
              CAPACITY
          ================================================= */}

          <div
            className="
              rounded-xl
              border
              border-white/70
              bg-white/55
              px-3
              py-3
              shadow-sm
            "
          >
            <div className="flex items-center gap-1.5">
              <Users className="h-3.5 w-3.5 text-slate-500" />

              <p className="text-[11px] font-bold text-slate-500">السعة</p>
            </div>

            <p className="mt-1 text-lg font-black tracking-tight text-slate-800">
              {occupied}/{capacity}
            </p>
          </div>

          {/* =================================================
              CATEGORY
          ================================================= */}

          <div
            className="
              rounded-xl
              border
              border-white/70
              bg-white/55
              px-3
              py-3
              shadow-sm
            "
          >
            <p className="text-[11px] font-bold text-slate-500">الفئة</p>

            <p className="mt-1 truncate text-base font-black text-slate-800">
              {room?.type || "—"}
            </p>
          </div>

          {/* =================================================
              STATUS
          ================================================= */}

          <div
            className={`
              rounded-xl
              border
              px-3
              py-3
              shadow-sm
              ${
                isFull
                  ? "border-emerald-200 bg-emerald-50/80"
                  : "border-red-200 bg-red-50/80"
              }
            `}
          >
            <p className="text-[11px] font-bold text-slate-500">الحالة</p>

            <p
              className={`
                mt-1
                truncate
                text-base
                font-black
                ${isFull ? "text-emerald-600" : "text-red-600"}
              `}
            >
              {isFull ? "ممتلئة" : "غير ممتلئة"}
            </p>
          </div>
        </div>

        {/* =================================================
            OCCUPANCY BAR
        ================================================= */}

        <div className="mt-3">
          <div className="h-2.5 overflow-hidden rounded-full bg-white/70">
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
        </div>
      </div>

      {/* =====================================================
          COLLAPSIBLE DETAILS
      ===================================================== */}

      {!collapsed && (
        <div className="border-t border-white/70">
          {/* =================================================
              NOTES
          ================================================= */}

          {room?.notes && (
            <div className="px-4 pt-3">
              <div
                className="
                  flex
                  items-start
                  gap-2
                  rounded-xl
                  border
                  border-amber-200/70
                  bg-amber-50/70
                  px-3
                  py-2.5
                "
              >
                <StickyNote className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />

                <div className="min-w-0">
                  <p className="text-[10px] font-black text-amber-700">
                    ملاحظات
                  </p>

                  <p className="mt-0.5 text-[11px] font-medium leading-5 text-amber-800">
                    {room.notes}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* =================================================
              CUSTOMERS
          ================================================= */}

          <div className="px-4 pb-4 pt-3">
            {customers.length > 0 ? (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {customers.map((customer) => (
                  <CustomerCard
                    key={customer?._id}
                    customer={customer}
                    room={room}
                    hotelColors={hotelColors}
                    isSelected={
                      typeof isCustomerSelected === "function"
                        ? isCustomerSelected(customer)
                        : selectedCustomerIds.some(
                            (id) => String(id) === String(customer?._id),
                          )
                    }
                    onToggleSelect={onToggleCustomer}
                    canSelect={canSelectCustomers}
                  />
                ))}
              </div>
            ) : (
              <div
                className="
                  rounded-xl
                  border
                  border-dashed
                  border-white/80
                  bg-white/30
                  px-4
                  py-7
                  text-center
                "
              >
                <Users className="mx-auto h-6 w-6 text-slate-300" />

                <p className="mt-2 text-xs font-bold text-slate-500">
                  لا يوجد معتمرون في هذه الغرفة
                </p>

                {canCreateCustomer && (
                  <button
                    type="button"
                    onClick={handleOpenCustomer}
                    className="
                      mt-3
                      inline-flex
                      items-center
                      gap-1.5
                      rounded-lg
                      bg-white/70
                      px-3
                      py-2
                      text-[10px]
                      font-bold
                      text-slate-600
                      shadow-sm
                      transition-all
                      hover:bg-white
                      hover:shadow
                    "
                  >
                    <Plus className="h-3.5 w-3.5" />
                    إضافة معتمر
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
