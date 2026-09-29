import { useState } from "react";

import {
  Building2,
  Hotel,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Check,
  Trash2,
  X,
  MoveRight,
  Users,
  Loader2,
  ChevronDown,
  BarChart3,
  SlidersHorizontal,
  UserCheck,
} from "lucide-react";

import Swal from "sweetalert2";

import HotelModal from "../components/customers/HotelModal";
import RoomModal from "../components/customers/RoomModal";
import CustomerModal from "../components/customers/CustomerModal";
import CustomerInfoModal from "../components/customers/CustomerInfoModal";
import CustomerTripRoomModal from "../components/customers/CustomerTripRoomModal";
import ReserveSeatsModal from "../components/customers/ReserveSeatsModal";

import CustomersHeader from "../components/customers/CustomersHeader";
import CustomersStatistics from "../components/customers/CustomersStatistics";
import CustomersFilters from "../components/customers/CustomersFilters";
import CustomersHotels from "../components/customers/CustomersHotels";
import CustomersLoading from "../components/customers/CustomersLoading";
import CustomersEmpty from "../components/customers/CustomersEmpty";
import CustomersTable from "../components/customers/CustomersTable";

import useCustomers from "../components/customers/hooks/useCustomers";

export default function Customers() {
  // =====================================================
  // UI MODALS
  // =====================================================

  const [customerModal, setCustomerModal] = useState(null);
  const [infoCustomer, setInfoCustomer] = useState(null);
  const [tripRoomCustomer, setTripRoomCustomer] = useState(null);
  const [roomModal, setRoomModal] = useState(null);
  const [hotelModal, setHotelModal] = useState(false);
  const [reserveSeatsModal, setReserveSeatsModal] = useState(false);

  // =====================================================
  // CUSTOMERS HOOK
  // =====================================================

  const {
    tripId,

    data,
    filteredHotels,
    filterHotels,

    tableCustomers,

    isLoading,
    isFetching,

    statistics,
    seatStatistics,

    search,
    setSearch,

    statusFilter,
    setStatusFilter,

    hotelFilter,
    setHotelFilter,

    resetFilters,

    viewMode,
    setViewMode,

    hasPermission,

    handleHotelAdded,

    handleDeleteCustomer,
    handleDeleteRoom,
    handleBulkDelete,

    refreshCustomers,

    handleOpenRoom,
    handleOpenRoomEdit,
    handleOpenCustomer,

    getCustomer,

    selectedCustomerIds,
    selectedCount,
    selectableCustomerIds,
    allVisibleSelected,

    handleToggleCustomerSelection,
    handleSelectAllCustomers,
    handleClearSelection,

    bulkMoveOpen,
    setBulkMoveOpen,

    bulkMoveLoading,

    bulkTrips,
    bulkHotels,
    bulkRooms,

    bulkDestinationTripId,
    bulkDestinationHotelId,
    bulkDestinationRoomId,

    setBulkDestinationRoomId,

    bulkMoveMode,
    setBulkMoveMode,

    bulkTripsLoading,
    bulkHotelsLoading,
    bulkRoomsLoading,

    normalizedBulkHotels,
    normalizedBulkRooms,

    handleOpenBulkMove,
    handleBulkDestinationTripChange,
    handleBulkDestinationHotelChange,
    handleBulkMove,

    bulkDeleteLoading,

    handleTripChange,
  } = useCustomers();

  // =====================================================
  // ADD HOTEL
  // =====================================================

  const openHotelModal = () => {
    if (!tripId) {
      Swal.fire({
        icon: "info",
        title: "اختر رحلة أولاً",
        text: "يجب تحديد الرحلة قبل إضافة فندق.",
        confirmButtonText: "حسناً",
        confirmButtonColor: "#2563EB",
        customClass: {
          popup: "rounded-3xl",
          confirmButton: "rounded-xl px-6 py-2.5",
        },
      });

      return;
    }

    setHotelModal(true);
  };

  // =====================================================
  // RESERVE SEATS
  // =====================================================

  const openReserveSeatsModal = () => {
    if (!tripId) {
      Swal.fire({
        icon: "info",
        title: "اختر رحلة أولاً",
        text: "يجب تحديد الرحلة قبل حجز المقاعد.",
        confirmButtonText: "حسناً",
        confirmButtonColor: "#2563EB",
        customClass: {
          popup: "rounded-3xl",
          confirmButton: "rounded-xl px-6 py-2.5",
        },
      });

      return;
    }

    setReserveSeatsModal(true);
  };

  const handleReservationSaved = async () => {
    setReserveSeatsModal(false);

    try {
      await refreshCustomers();

      await Swal.fire({
        toast: true,
        position: "top-start",
        icon: "success",
        title: "تم حجز المقاعد بنجاح",
        showConfirmButton: false,
        timer: 1800,
        timerProgressBar: true,
        customClass: {
          popup: "rounded-xl",
        },
      });
    } catch (error) {
      console.error("RESERVATION REFRESH ERROR:", error);

      await Swal.fire({
        icon: "error",
        title: "تم الحجز ولكن تعذر التحديث",
        text: "تم حفظ الحجز، لكن تعذر تحديث بيانات الرحلة.",
        confirmButtonText: "حسناً",
        confirmButtonColor: "#2563EB",
        customClass: {
          popup: "rounded-2xl",
        },
      });
    }
  };

  // =====================================================
  // OPEN ROOM
  // =====================================================

  const openRoomModal = (hotel) => {
    if (!tripId) {
      Swal.fire({
        icon: "info",
        title: "الرحلة غير موجودة",
        text: "اختر رحلة أولاً قبل إضافة غرفة.",
        confirmButtonText: "حسناً",
        confirmButtonColor: "#2563EB",
        customClass: {
          popup: "rounded-2xl",
        },
      });

      return;
    }

    const result = handleOpenRoom(hotel);

    if (!result) {
      Swal.fire({
        icon: "error",
        title: "الفندق غير موجود",
        text: "تعذر تحديد الفندق الذي ستضاف إليه الغرفة.",
        confirmButtonText: "حسناً",
        confirmButtonColor: "#2563EB",
        customClass: {
          popup: "rounded-2xl",
        },
      });

      return;
    }

    setRoomModal(result);
  };

  // =====================================================
  // OPEN EDIT ROOM
  // =====================================================

  const openRoomEditModal = (payload) => {
    const result = handleOpenRoomEdit(payload);

    if (!result) {
      Swal.fire({
        icon: "error",
        title: "تعذر فتح الغرفة",
        text: "تعذر تحديد الغرفة أو الفندق المرتبط بها.",
        confirmButtonText: "حسناً",
        confirmButtonColor: "#2563EB",
        customClass: {
          popup: "rounded-2xl",
        },
      });

      return;
    }

    setRoomModal(result);
  };

  // =====================================================
  // OPEN CUSTOMER
  // =====================================================

  const openCustomerModal = (room) => {
    const result = handleOpenCustomer(room);

    if (!result) {
      return;
    }

    setCustomerModal(result);
  };

  // =====================================================
  // EDIT CUSTOMER
  // =====================================================

  const handleEditCustomer = (item) => {
    const customer = item?.customer || null;
    const room = item?.room || null;

    if (!customer) {
      return;
    }

    setCustomerModal({
      tripId,
      room,
      customer,
    });
  };

  // =====================================================
  // OPEN CUSTOMER INFO
  // =====================================================

  const openCustomerInfo = async (customer) => {
    const customerId = customer?._id;

    if (!customerId) {
      return;
    }

    try {
      const fullCustomer = await getCustomer(customerId);

      if (!fullCustomer) {
        return;
      }

      setInfoCustomer(fullCustomer);
    } catch (error) {
      console.error("GET CUSTOMER INFO ERROR:", error);

      Swal.fire({
        icon: "error",
        title: "تعذر تحميل بيانات المعتمر",
        text: "حدث خطأ أثناء تحميل بيانات المعتمر.",
        confirmButtonText: "حسناً",
        confirmButtonColor: "#2563EB",
        customClass: {
          popup: "rounded-2xl",
        },
      });
    }
  };

  // =====================================================
  // REFRESH
  // =====================================================

  const handleRefresh = async () => {
    if (!tripId || isFetching) {
      return;
    }

    try {
      await refreshCustomers();

      await Swal.fire({
        toast: true,
        position: "top-start",
        icon: "success",
        title: "تم تحديث البيانات",
        showConfirmButton: false,
        timer: 1600,
        timerProgressBar: true,
        customClass: {
          popup: "rounded-xl",
        },
      });
    } catch (error) {
      console.error("REFRESH CUSTOMERS ERROR:", error);

      await Swal.fire({
        icon: "error",
        title: "تعذر تحديث البيانات",
        text: "حدث خطأ أثناء تحديث المعلومات.",
        confirmButtonText: "حسناً",
        confirmButtonColor: "#2563EB",
        customClass: {
          popup: "rounded-2xl",
        },
      });
    }
  };

  // =====================================================
  // TRIP CHANGE
  // =====================================================

  const handleChangeTrip = (id) => {
    setCustomerModal(null);
    setInfoCustomer(null);
    setTripRoomCustomer(null);
    setRoomModal(null);
    setHotelModal(false);
    setReserveSeatsModal(false);
    setBulkMoveOpen(false);

    handleTripChange(id);
  };

  // =====================================================
  // MAIN UI
  // =====================================================

  return (
    <div
      dir="rtl"
      className="
        min-h-full
        bg-[#F5F7FA]
        px-3
        py-4
        sm:px-5
        sm:py-6
        lg:px-8
      "
    >
      <div className="mx-auto w-full max-w-[1600px]">
        {/* =================================================
            PAGE HEADER
        ================================================= */}

        <section
          className="
            relative
            z-40
            mb-5
            overflow-hidden
            rounded-[28px]
            border
            border-slate-200/80
            bg-white
            shadow-[0_8px_35px_rgba(15,23,42,0.06)]
          "
        >
          {/* TOP ACCENT */}

          <div
            className="
              absolute
              inset-x-0
              top-0
              h-1
              bg-gradient-to-l
              from-blue-600
              via-indigo-500
              to-orange-400
            "
          />

          {/* DECORATION */}

          <div
            className="
              pointer-events-none
              absolute
              -left-20
              -top-24
              h-56
              w-56
              rounded-full
              bg-blue-50/70
              blur-3xl
            "
          />

          <div
            className="
              pointer-events-none
              absolute
              -right-20
              -bottom-28
              h-64
              w-64
              rounded-full
              bg-orange-50/70
              blur-3xl
            "
          />

          <div className="relative z-10 p-4 sm:p-5 lg:p-6">
            {/* TITLE ROW */}

            <div
              className="
                flex
                flex-col
                gap-5
                xl:flex-row
                xl:items-center
                xl:justify-between
              "
            >
              {/* TITLE */}

              <div className="flex min-w-0 items-center gap-3.5">
                <div
                  className="
                    relative
                    flex
                    h-14
                    w-14
                    shrink-0
                    items-center
                    justify-center
                    rounded-[18px]
                    bg-gradient-to-br
                    from-blue-600
                    to-indigo-700
                    text-white
                    shadow-lg
                    shadow-blue-200/70
                  "
                >
                  <Building2 className="h-6.5 w-6.5" />

                  <span
                    className="
                      absolute
                      -bottom-1.5
                      -left-1.5
                      flex
                      h-6
                      w-6
                      items-center
                      justify-center
                      rounded-full
                      border-[3px]
                      border-white
                      bg-orange-500
                      shadow-sm
                    "
                  >
                    <Sparkles className="h-3 w-3 text-white" />
                  </span>
                </div>

                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h1
                      className="
                        text-xl
                        font-black
                        tracking-tight
                        text-slate-900
                        sm:text-2xl
                      "
                    >
                      إدارة المعتمرين
                    </h1>

                    <span
                      className="
                        rounded-full
                        border
                        border-blue-100
                        bg-blue-50
                        px-2.5
                        py-1
                        text-[9px]
                        font-black
                        text-blue-600
                      "
                    >
                      العملاء
                    </span>
                  </div>

                  <p
                    className="
                      mt-1.5
                      text-[11px]
                      leading-5
                      text-slate-400
                      sm:text-xs
                    "
                  >
                    إدارة المعتمرين والفنادق والغرف والوثائق الخاصة بالرحلة
                  </p>
                </div>
              </div>

              {/* ACTIONS */}

              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                {tripId && (
                  <button
                    type="button"
                    onClick={handleRefresh}
                    disabled={isFetching}
                    className="
                      group
                      flex
                      h-10
                      items-center
                      justify-center
                      gap-2
                      rounded-xl
                      border
                      border-slate-200
                      bg-white
                      px-4
                      text-[11px]
                      font-bold
                      text-slate-600
                      shadow-sm
                      transition-all
                      hover:border-blue-200
                      hover:bg-blue-50
                      hover:text-blue-600
                      disabled:cursor-not-allowed
                      disabled:opacity-50
                    "
                  >
                    <RefreshCw
                      className={`h-4 w-4 ${
                        isFetching
                          ? "animate-spin"
                          : "transition-transform group-hover:rotate-180"
                      }`}
                    />

                    <span>{isFetching ? "جاري التحديث..." : "تحديث"}</span>
                  </button>
                )}

                {hasPermission("hotels.create") && (
                  <button
                    type="button"
                    onClick={openHotelModal}
                    className="
                      group
                      flex
                      h-10
                      items-center
                      justify-center
                      gap-2
                      rounded-xl
                      bg-gradient-to-l
                      from-blue-600
                      to-indigo-700
                      px-5
                      text-[11px]
                      font-black
                      text-white
                      shadow-md
                      shadow-blue-200
                      transition-all
                      hover:-translate-y-0.5
                      hover:shadow-lg
                      active:translate-y-0
                    "
                  >
                    <span
                      className="
                        flex
                        h-5
                        w-5
                        items-center
                        justify-center
                        rounded-md
                        bg-white/15
                      "
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </span>
                    إضافة فندق
                  </button>
                )}
              </div>
            </div>

            {/* TRIP CONTROLS */}

            <div
              className="
                relative
                z-50
                mt-5
                border-t
                border-slate-100
                pt-5
              "
            >
              <CustomersHeader
                tripId={tripId}
                onTripChange={handleChangeTrip}
                viewMode={viewMode}
                onViewChange={setViewMode}
                onReserve={openReserveSeatsModal}
              />
            </div>
          </div>
        </section>

        {/* =================================================
            NO TRIP
        ================================================= */}

        {!tripId && (
          <div
            className="
              relative
              overflow-hidden
              rounded-[28px]
              border
              border-slate-200
              bg-white
              px-5
              py-16
              text-center
              shadow-[0_8px_30px_rgba(15,23,42,0.05)]
              sm:px-8
            "
          >
            <div
              className="
                pointer-events-none
                absolute
                -right-16
                -top-16
                h-40
                w-40
                rounded-full
                bg-blue-50
              "
            />

            <div
              className="
                pointer-events-none
                absolute
                -bottom-20
                -left-16
                h-44
                w-44
                rounded-full
                bg-orange-50
              "
            />

            <div
              className="
                relative
                mx-auto
                flex
                h-20
                w-20
                items-center
                justify-center
                rounded-3xl
                bg-gradient-to-br
                from-blue-50
                to-indigo-50
                text-blue-600
                shadow-inner
              "
            >
              <Hotel className="h-9 w-9" />

              <div
                className="
                  absolute
                  -bottom-2
                  -left-2
                  flex
                  h-7
                  w-7
                  items-center
                  justify-center
                  rounded-xl
                  border-4
                  border-white
                  bg-orange-500
                  text-white
                  shadow-sm
                "
              >
                <Search className="h-3 w-3" />
              </div>
            </div>

            <h2
              className="
                relative
                mt-6
                text-base
                font-black
                text-slate-900
                sm:text-lg
              "
            >
              اختر رحلة للبدء
            </h2>

            <p
              className="
                relative
                mx-auto
                mt-2
                max-w-md
                text-xs
                leading-6
                text-slate-400
              "
            >
              اختر رحلة من القائمة أعلاه لعرض الفنادق والغرف والمعتمرين والوثائق
              المرتبطة بها.
            </p>
          </div>
        )}

        {/* =================================================
            TRIP CONTENT
        ================================================= */}

        {tripId && (
          <div className="relative z-10 space-y-5">
            {/* =================================================
                STATISTICS SECTION
            ================================================= */}

            {!isLoading && (
              <section
                className="
                  overflow-hidden
                  rounded-[28px]
                  border
                  border-slate-200/80
                  bg-white
                  shadow-[0_6px_28px_rgba(15,23,42,0.045)]
                "
              >
                {/* SECTION HEADER */}

                <div
                  className="
                    flex
                    flex-col
                    gap-3
                    border-b
                    border-slate-100
                    px-4
                    py-4
                    sm:flex-row
                    sm:items-center
                    sm:justify-between
                    sm:px-5
                  "
                >
                  <div className="flex items-center gap-3">
                    <div
                      className="
                        flex
                        h-10
                        w-10
                        shrink-0
                        items-center
                        justify-center
                        rounded-xl
                        bg-gradient-to-br
                        from-blue-50
                        to-indigo-50
                        text-blue-600
                        ring-1
                        ring-blue-100
                      "
                    >
                      <BarChart3 className="h-5 w-5" />
                    </div>

                    <div>
                      <div className="flex items-center gap-2">
                        <h2 className="text-sm font-black text-slate-900">
                          إحصائيات الرحلة
                        </h2>

                        <span
                          className="
                            rounded-full
                            bg-slate-100
                            px-2
                            py-0.5
                            text-[8px]
                            font-black
                            text-slate-500
                          "
                        >
                          نظرة عامة
                        </span>
                      </div>

                      <p className="mt-0.5 text-[10px] text-slate-400">
                        ملخص سريع للمقاعد والمعتمرين والسكن والوثائق
                      </p>
                    </div>
                  </div>

                  <div
                    className="
                      flex
                      w-fit
                      items-center
                      gap-1.5
                      rounded-xl
                      border
                      border-emerald-100
                      bg-emerald-50
                      px-3
                      py-1.5
                      text-[9px]
                      font-bold
                      text-emerald-600
                    "
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                    بيانات الرحلة
                  </div>
                </div>

                {/* STATISTICS */}

                <div className="p-3 sm:p-4">
                  <CustomersStatistics
                    statistics={statistics}
                    seatStatistics={seatStatistics}
                  />
                </div>
              </section>
            )}

            {/* =================================================
                FILTERS SECTION
            ================================================= */}

            {!isLoading && data.length > 0 && (
              <section
                className="
                  overflow-hidden
                  rounded-[28px]
                  border
                  border-slate-200/80
                  bg-white
                  shadow-[0_6px_28px_rgba(15,23,42,0.045)]
                "
              >
                {/* SECTION HEADER */}

                <div
                  className="
                    flex
                    flex-col
                    gap-3
                    border-b
                    border-slate-100
                    px-4
                    py-4
                    sm:flex-row
                    sm:items-center
                    sm:justify-between
                    sm:px-5
                  "
                >
                  <div className="flex items-center gap-3">
                    <div
                      className="
                        flex
                        h-10
                        w-10
                        shrink-0
                        items-center
                        justify-center
                        rounded-xl
                        bg-gradient-to-br
                        from-blue-50
                        to-indigo-50
                        text-blue-600
                        ring-1
                        ring-blue-100
                      "
                    >
                      <SlidersHorizontal className="h-5 w-5" />
                    </div>

                    <div>
                      <div className="flex items-center gap-2">
                        <h2 className="text-sm font-black text-slate-900">
                          البحث والتصفية
                        </h2>

                        <span
                          className="
                            rounded-full
                            bg-blue-50
                            px-2
                            py-0.5
                            text-[8px]
                            font-black
                            text-blue-600
                          "
                        >
                          تصفية النتائج
                        </span>
                      </div>

                      <p className="mt-0.5 text-[10px] text-slate-400">
                        ابحث عن معتمر أو استخدم الفلاتر للوصول إلى النتائج بسرعة
                      </p>
                    </div>
                  </div>

                  {(search || hotelFilter || statusFilter !== "all") && (
                    <button
                      type="button"
                      onClick={resetFilters}
                      className="
                        flex
                        h-8
                        w-fit
                        items-center
                        justify-center
                        gap-1.5
                        rounded-lg
                        border
                        border-slate-200
                        bg-white
                        px-3
                        text-[9px]
                        font-bold
                        text-slate-500
                        transition-all
                        hover:border-red-200
                        hover:bg-red-50
                        hover:text-red-500
                      "
                    >
                      <X className="h-3.5 w-3.5" />
                      إعادة الضبط
                    </button>
                  )}
                </div>

                {/* FILTER CONTENT */}

                <div className="p-3 sm:p-4">
                  <CustomersFilters
                    search={search}
                    setSearch={setSearch}
                    hotelFilter={hotelFilter}
                    setHotelFilter={setHotelFilter}
                    statusFilter={statusFilter}
                    setStatusFilter={setStatusFilter}
                    filterHotels={filterHotels}
                  />
                </div>
              </section>
            )}

            {/* =================================================
                BULK SELECTION
            ================================================= */}

            {!isLoading && selectableCustomerIds.length > 0 && (
              <section
                className="
                  sticky
                  top-3
                  z-30
                  overflow-hidden
                  rounded-[22px]
                  border
                  border-blue-200
                  bg-white
                  shadow-[0_12px_35px_rgba(37,99,235,0.13)]
                "
              >
                {/* ACCENT */}

                <div
                  className="
                    absolute
                    inset-x-0
                    top-0
                    h-1
                    bg-gradient-to-l
                    from-blue-600
                    via-indigo-500
                    to-orange-400
                  "
                />

                <div
                  className="
                    flex
                    flex-col
                    gap-4
                    p-4
                    pt-5
                    lg:flex-row
                    lg:items-center
                    lg:justify-between
                  "
                >
                  {/* SELECTION INFO */}

                  <div className="flex items-center gap-3">
                    <div
                      className={`
                        flex
                        h-11
                        w-11
                        shrink-0
                        items-center
                        justify-center
                        rounded-xl
                        text-white
                        shadow-sm
                        ${
                          selectedCount > 0
                            ? "bg-blue-600 shadow-blue-200"
                            : "bg-slate-700"
                        }
                      `}
                    >
                      {selectedCount > 0 ? (
                        <Check className="h-5 w-5" strokeWidth={3} />
                      ) : (
                        <UserCheck className="h-5 w-5" />
                      )}
                    </div>

                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-sm font-black text-slate-900">
                          {selectedCount > 0
                            ? `${selectedCount} معتمر محدد`
                            : "تحديد المعتمرين"}
                        </h2>

                        {selectedCount > 0 && (
                          <span
                            className="
                              rounded-full
                              border
                              border-blue-100
                              bg-blue-50
                              px-2.5
                              py-1
                              text-[8px]
                              font-black
                              text-blue-600
                            "
                          >
                            إجراء جماعي
                          </span>
                        )}
                      </div>

                      <p className="mt-1 text-[9px] text-slate-400">
                        {selectedCount > 0
                          ? "اختر الإجراء الذي تريد تنفيذه على المعتمرين المحددين"
                          : "حدد المعتمرين من البطاقات لتنفيذ النقل أو الحذف"}
                      </p>
                    </div>
                  </div>

                  {/* ACTIONS */}

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleSelectAllCustomers}
                      className="
                        flex
                        h-9
                        items-center
                        justify-center
                        gap-2
                        rounded-xl
                        border
                        border-slate-200
                        bg-white
                        px-3.5
                        text-[10px]
                        font-bold
                        text-slate-600
                        transition-all
                        hover:border-blue-200
                        hover:bg-blue-50
                        hover:text-blue-600
                      "
                    >
                      <Check className="h-3.5 w-3.5" />
                      {allVisibleSelected ? "إلغاء تحديد الكل" : "تحديد الكل"}
                    </button>

                    {selectedCount > 0 && (
                      <>
                        <button
                          type="button"
                          onClick={handleOpenBulkMove}
                          disabled={bulkMoveLoading || bulkDeleteLoading}
                          className="
                            flex
                            h-9
                            items-center
                            justify-center
                            gap-2
                            rounded-xl
                            bg-blue-600
                            px-4
                            text-[10px]
                            font-black
                            text-white
                            shadow-sm
                            transition-all
                            hover:bg-blue-700
                            disabled:cursor-not-allowed
                            disabled:opacity-50
                          "
                        >
                          <MoveRight className="h-3.5 w-3.5" />
                          نقل المحددين
                        </button>

                        <button
                          type="button"
                          onClick={handleBulkDelete}
                          disabled={bulkMoveLoading || bulkDeleteLoading}
                          className="
                            flex
                            h-9
                            items-center
                            justify-center
                            gap-2
                            rounded-xl
                            bg-red-500
                            px-4
                            text-[10px]
                            font-black
                            text-white
                            shadow-sm
                            transition-all
                            hover:bg-red-600
                            disabled:cursor-not-allowed
                            disabled:opacity-50
                          "
                        >
                          {bulkDeleteLoading ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Trash2 className="h-3.5 w-3.5" />
                          )}
                          حذف المحددين
                        </button>

                        <button
                          type="button"
                          onClick={handleClearSelection}
                          disabled={bulkMoveLoading || bulkDeleteLoading}
                          className="
                            flex
                            h-9
                            w-9
                            items-center
                            justify-center
                            rounded-xl
                            border
                            border-slate-200
                            bg-white
                            text-slate-500
                            transition-all
                            hover:border-red-200
                            hover:bg-red-50
                            hover:text-red-500
                            disabled:cursor-not-allowed
                            disabled:opacity-50
                          "
                          title="إلغاء التحديد"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </section>
            )}

            {/* =================================================
                LOADING
            ================================================= */}

            {isLoading && (
              <div className="overflow-hidden rounded-3xl">
                <CustomersLoading />
              </div>
            )}

            {/* =================================================
                FETCHING
            ================================================= */}

            {isFetching && !isLoading && (
              <div
                className="
                  flex
                  items-center
                  justify-center
                  gap-2
                  rounded-xl
                  border
                  border-blue-100
                  bg-blue-50
                  px-4
                  py-2.5
                  text-[10px]
                  font-semibold
                  text-blue-600
                "
              >
                <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                جاري تحديث بيانات الرحلة...
              </div>
            )}

            {/* =================================================
                HOTELS / TABLE
            ================================================= */}

            {!isLoading && filteredHotels.length > 0 && (
              <div className="space-y-4">
                <div
                  className="
                    flex
                    flex-col
                    gap-3
                    px-1
                    sm:flex-row
                    sm:items-center
                    sm:justify-between
                  "
                >
                  <div className="flex items-center gap-3">
                    <div
                      className="
                        flex
                        h-10
                        w-10
                        items-center
                        justify-center
                        rounded-xl
                        bg-orange-50
                        text-orange-500
                        ring-1
                        ring-orange-100
                      "
                    >
                      <Hotel className="h-5 w-5" />
                    </div>

                    <div>
                      <h2 className="text-sm font-black text-slate-900">
                        {viewMode === "cards" ? "الفنادق" : "جميع المعتمرين"}
                      </h2>

                      <p className="mt-0.5 text-[9px] text-slate-400">
                        {viewMode === "cards"
                          ? "الفنادق والغرف والمعتمرين في الرحلة"
                          : "عرض جميع المعتمرين في جدول واحد"}
                      </p>
                    </div>
                  </div>

                  <div
                    className="
                      flex
                      w-fit
                      items-center
                      gap-1.5
                      rounded-full
                      border
                      border-slate-200
                      bg-white
                      px-3
                      py-1.5
                      text-[9px]
                      font-bold
                      text-slate-500
                      shadow-sm
                    "
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-blue-500" />

                    {viewMode === "cards"
                      ? `${filteredHotels.length} ${
                          filteredHotels.length === 1 ? "فندق" : "فنادق"
                        }`
                      : `${tableCustomers.length} معتمر`}
                  </div>
                </div>

                {viewMode === "cards" ? (
                  <CustomersHotels
                    hotels={filteredHotels}
                    tripId={tripId}
                    onOpenRoom={openRoomModal}
                    onOpenRoomEdit={openRoomEditModal}
                    onOpenCustomer={openCustomerModal}
                    onDeleteRoom={handleDeleteRoom}
                    canCreateRoom={hasPermission("rooms.create")}
                    canCreateCustomer={hasPermission("customers.create")}
                    canUpdateRoom={hasPermission("rooms.update")}
                    canDeleteRoom={hasPermission("rooms.delete")}
                    selectedCustomerIds={selectedCustomerIds}
                    isCustomerSelected={(customer) =>
                      selectedCustomerIds.includes(String(customer?._id))
                    }
                    onToggleCustomer={handleToggleCustomerSelection}
                    canSelectCustomers={
                      hasPermission("customers.update") ||
                      hasPermission("customers.delete")
                    }
                  />
                ) : (
                  <CustomersTable
                    customers={tableCustomers}
                    allCustomers={data}
                    onInfo={openCustomerInfo}
                    selectedCustomerIds={selectedCustomerIds}
                    selectableCustomerIds={selectableCustomerIds}
                    onToggleSelect={handleToggleCustomerSelection}
                    onSelectAll={handleSelectAllCustomers}
                    onClearSelection={handleClearSelection}
                    hasPermission={hasPermission}
                  />
                )}
              </div>
            )}

            {/* =================================================
                FILTER EMPTY
            ================================================= */}

            {!isLoading && data.length > 0 && filteredHotels.length === 0 && (
              <div className="overflow-hidden rounded-3xl">
                <CustomersEmpty type="filters" onResetFilters={resetFilters} />
              </div>
            )}

            {/* =================================================
                NO HOTELS
            ================================================= */}

            {!isLoading && data.length === 0 && (
              <div className="overflow-hidden rounded-3xl">
                <CustomersEmpty
                  type="hotels"
                  onAddHotel={
                    hasPermission("hotels.create") ? openHotelModal : undefined
                  }
                />
              </div>
            )}
          </div>
        )}
      </div>

      {/* =====================================================
          HOTEL MODAL
      ===================================================== */}

      {hotelModal && tripId && (
        <HotelModal
          tripId={tripId}
          close={() => setHotelModal(false)}
          refresh={handleHotelAdded}
        />
      )}

      {/* =====================================================
          ROOM MODAL
      ===================================================== */}

      {roomModal && (
        <RoomModal
          hotel={roomModal.hotel}
          tripId={roomModal.tripId || tripId}
          room={roomModal.room || null}
          mode={roomModal.mode || "add"}
          close={() => setRoomModal(null)}
          refresh={refreshCustomers}
        />
      )}

      {/* =====================================================
          CUSTOMER MODAL
      ===================================================== */}

      {tripId && customerModal && (
        <CustomerModal
          tripId={customerModal.tripId || tripId}
          room={customerModal.room || null}
          customer={customerModal.customer || null}
          close={() => setCustomerModal(null)}
        />
      )}

      {/* =====================================================
          CUSTOMER INFO MODAL
      ===================================================== */}

      {infoCustomer && (
        <CustomerInfoModal
          customer={infoCustomer}
          close={() => setInfoCustomer(null)}
        />
      )}

      {/* =====================================================
          CHANGE TRIP / ROOM MODAL
      ===================================================== */}

      {tripRoomCustomer && (
        <CustomerTripRoomModal
          customer={tripRoomCustomer}
          close={() => setTripRoomCustomer(null)}
        />
      )}

      {/* =====================================================
          RESERVE SEATS MODAL
      ===================================================== */}

      {reserveSeatsModal && tripId && (
        <ReserveSeatsModal
          tripId={tripId}
          onClose={() => setReserveSeatsModal(false)}
          onSaved={handleReservationSaved}
        />
      )}

      {/* =====================================================
          BULK MOVE MODAL
      ===================================================== */}

      {bulkMoveOpen && (
        <div
          dir="rtl"
          className="
            fixed
            inset-0
            z-[9999]
            flex
            items-center
            justify-center
            bg-slate-950/50
            p-4
            backdrop-blur-sm
          "
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !bulkMoveLoading) {
              setBulkMoveOpen(false);
            }
          }}
        >
          <div
            className="
              relative
              max-h-[90vh]
              w-full
              max-w-xl
              overflow-hidden
              rounded-[28px]
              border
              border-slate-200
              bg-white
              shadow-[0_25px_80px_rgba(15,23,42,0.25)]
            "
          >
            {/* HEADER */}

            <div
              className="
                relative
                border-b
                border-slate-100
                bg-gradient-to-l
                from-blue-50
                via-white
                to-orange-50
                p-5
              "
            >
              <div
                className="
                  absolute
                  inset-x-0
                  top-0
                  h-1
                  bg-gradient-to-l
                  from-blue-600
                  via-indigo-500
                  to-orange-400
                "
              />

              <button
                type="button"
                onClick={() => {
                  if (!bulkMoveLoading) {
                    setBulkMoveOpen(false);
                  }
                }}
                disabled={bulkMoveLoading}
                className="
                  absolute
                  left-4
                  top-4
                  flex
                  h-9
                  w-9
                  items-center
                  justify-center
                  rounded-xl
                  border
                  border-slate-200
                  bg-white
                  text-slate-500
                  transition-all
                  hover:bg-slate-50
                  disabled:cursor-not-allowed
                  disabled:opacity-50
                "
              >
                <X className="h-4 w-4" />
              </button>

              <div className="flex items-center gap-3">
                <div
                  className="
                    flex
                    h-12
                    w-12
                    shrink-0
                    items-center
                    justify-center
                    rounded-2xl
                    bg-blue-600
                    text-white
                    shadow-lg
                    shadow-blue-200
                  "
                >
                  <MoveRight className="h-6 w-6" />
                </div>

                <div>
                  <h2 className="text-base font-black text-slate-900">
                    نقل المعتمرين المحددين
                  </h2>

                  <p className="mt-1 text-[10px] leading-5 text-slate-400">
                    تم تحديد {selectedCount}{" "}
                    {selectedCount === 1 ? "معتمر" : "معتمرين"}
                  </p>
                </div>
              </div>
            </div>

            {/* BODY */}

            <div className="max-h-[calc(90vh-170px)] overflow-y-auto p-5">
              <div className="space-y-5">
                {/* MOVE MODE */}

                <div>
                  <label className="mb-2 block text-[10px] font-black text-slate-700">
                    طريقة النقل
                  </label>

                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => setBulkMoveMode("selected")}
                      disabled={bulkMoveLoading}
                      className={`
                        rounded-2xl
                        border
                        p-3
                        text-right
                        transition-all
                        ${
                          bulkMoveMode === "selected"
                            ? "border-blue-500 bg-blue-50 ring-2 ring-blue-100"
                            : "border-slate-200 bg-white hover:border-blue-200"
                        }
                      `}
                    >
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
                              bulkMoveMode === "selected"
                                ? "bg-blue-600 text-white"
                                : "bg-slate-100 text-slate-500"
                            }
                          `}
                        >
                          <Users className="h-4 w-4" />
                        </div>

                        <div>
                          <p className="text-[10px] font-black text-slate-800">
                            المحددين فقط
                          </p>

                          <p className="mt-0.5 text-[8px] text-slate-400">
                            نقل المعتمرين الذين اخترتهم فقط
                          </p>
                        </div>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setBulkMoveMode("accounts")}
                      disabled={bulkMoveLoading}
                      className={`
                        rounded-2xl
                        border
                        p-3
                        text-right
                        transition-all
                        ${
                          bulkMoveMode === "accounts"
                            ? "border-blue-500 bg-blue-50 ring-2 ring-blue-100"
                            : "border-slate-200 bg-white hover:border-blue-200"
                        }
                      `}
                    >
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
                              bulkMoveMode === "accounts"
                                ? "bg-blue-600 text-white"
                                : "bg-slate-100 text-slate-500"
                            }
                          `}
                        >
                          <Building2 className="h-4 w-4" />
                        </div>

                        <div>
                          <p className="text-[10px] font-black text-slate-800">
                            الحسابات بالكامل
                          </p>

                          <p className="mt-0.5 text-[8px] text-slate-400">
                            نقل حسابات المعتمرين كاملة
                          </p>
                        </div>
                      </div>
                    </button>
                  </div>
                </div>

                {/* DESTINATION TRIP */}

                <div>
                  <label className="mb-2 block text-[10px] font-black text-slate-700">
                    الرحلة الجديدة
                  </label>

                  <div className="relative">
                    <select
                      value={bulkDestinationTripId}
                      onChange={(event) =>
                        handleBulkDestinationTripChange(event.target.value)
                      }
                      disabled={bulkTripsLoading || bulkMoveLoading}
                      className="
                        h-11
                        w-full
                        appearance-none
                        rounded-xl
                        border
                        border-slate-200
                        bg-white
                        px-4
                        pl-10
                        text-[11px]
                        font-semibold
                        text-slate-700
                        outline-none
                        transition-all
                        focus:border-blue-400
                        focus:ring-4
                        focus:ring-blue-50
                        disabled:cursor-not-allowed
                        disabled:bg-slate-50
                      "
                    >
                      <option value="">
                        {bulkTripsLoading
                          ? "جاري تحميل الرحلات..."
                          : "اختر الرحلة"}
                      </option>

                      {bulkTrips
                        .filter(
                          (trip) =>
                            String(trip?._id || trip?.id) !== String(tripId),
                        )
                        .map((trip) => (
                          <option
                            key={String(trip?._id || trip?.id)}
                            value={trip?._id || trip?.id}
                          >
                            {trip?.name ||
                              trip?.title ||
                              trip?.label ||
                              `رحلة ${trip?._id || trip?.id}`}
                          </option>
                        ))}
                    </select>

                    <ChevronDown
                      className="
                        pointer-events-none
                        absolute
                        left-3
                        top-1/2
                        h-4
                        w-4
                        -translate-y-1/2
                        text-slate-400
                      "
                    />
                  </div>
                </div>

                {/* HOTEL */}

                <div>
                  <label className="mb-2 block text-[10px] font-black text-slate-700">
                    الفندق
                  </label>

                  <div className="relative">
                    <select
                      value={bulkDestinationHotelId}
                      onChange={(event) =>
                        handleBulkDestinationHotelChange(event.target.value)
                      }
                      disabled={
                        !bulkDestinationTripId ||
                        bulkHotelsLoading ||
                        bulkMoveLoading
                      }
                      className="
                        h-11
                        w-full
                        appearance-none
                        rounded-xl
                        border
                        border-slate-200
                        bg-white
                        px-4
                        pl-10
                        text-[11px]
                        font-semibold
                        text-slate-700
                        outline-none
                        transition-all
                        focus:border-blue-400
                        focus:ring-4
                        focus:ring-blue-50
                        disabled:cursor-not-allowed
                        disabled:bg-slate-50
                      "
                    >
                      <option value="">
                        {bulkHotelsLoading
                          ? "جاري تحميل الفنادق..."
                          : !bulkDestinationTripId
                            ? "اختر الرحلة أولاً"
                            : "اختر الفندق"}
                      </option>

                      {normalizedBulkHotels.map(({ hotel }) => (
                        <option key={String(hotel._id)} value={hotel._id}>
                          {hotel?.name ||
                            hotel?.title ||
                            hotel?.hotelName ||
                            `فندق ${hotel._id}`}
                        </option>
                      ))}
                    </select>

                    <ChevronDown
                      className="
                        pointer-events-none
                        absolute
                        left-3
                        top-1/2
                        h-4
                        w-4
                        -translate-y-1/2
                        text-slate-400
                      "
                    />
                  </div>
                </div>

                {/* ROOM */}

                <div>
                  <label className="mb-2 block text-[10px] font-black text-slate-700">
                    الغرفة
                    <span className="mr-1 font-normal text-slate-400">
                      اختياري
                    </span>
                  </label>

                  <div className="relative">
                    <select
                      value={bulkDestinationRoomId}
                      onChange={(event) =>
                        setBulkDestinationRoomId(event.target.value)
                      }
                      disabled={
                        !bulkDestinationTripId ||
                        bulkRoomsLoading ||
                        bulkMoveLoading
                      }
                      className="
                        h-11
                        w-full
                        appearance-none
                        rounded-xl
                        border
                        border-slate-200
                        bg-white
                        px-4
                        pl-10
                        text-[11px]
                        font-semibold
                        text-slate-700
                        outline-none
                        transition-all
                        focus:border-blue-400
                        focus:ring-4
                        focus:ring-blue-50
                        disabled:cursor-not-allowed
                        disabled:bg-slate-50
                      "
                    >
                      <option value="">
                        {bulkRoomsLoading
                          ? "جاري تحميل الغرف..."
                          : !bulkDestinationTripId
                            ? "اختر الرحلة أولاً"
                            : "بدون تحديد غرفة"}
                      </option>

                      {normalizedBulkRooms.map((room) => (
                        <option key={String(room._id)} value={room._id}>
                          {room?.number
                            ? `غرفة ${room.number}`
                            : room?.name || `غرفة ${room._id}`}
                          {room?.category ? ` — ${room.category}` : ""}
                        </option>
                      ))}
                    </select>

                    <ChevronDown
                      className="
                        pointer-events-none
                        absolute
                        left-3
                        top-1/2
                        h-4
                        w-4
                        -translate-y-1/2
                        text-slate-400
                      "
                    />
                  </div>
                </div>

                {/* INFO */}

                <div
                  className="
                    rounded-2xl
                    border
                    border-blue-100
                    bg-blue-50
                    p-3
                  "
                >
                  <div className="flex gap-2">
                    <div className="mt-0.5 shrink-0 text-blue-600">
                      <Users className="h-4 w-4" />
                    </div>

                    <div>
                      <p className="text-[10px] font-black text-blue-800">
                        ملاحظة
                      </p>

                      <p className="mt-1 text-[9px] leading-5 text-blue-600">
                        {bulkMoveMode === "accounts"
                          ? "سيتم نقل الحسابات المرتبطة بالمعتمرين المحددين بالكامل إلى الرحلة الجديدة."
                          : "سيتم نقل المعتمرين المحددين فقط. إذا كان الحساب يحتوي على معتمرين غير محددين، سيتم إنشاء حساب جديد للمعتمرين المنقولين."}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* FOOTER */}

            <div
              className="
                flex
                items-center
                gap-2
                border-t
                border-slate-100
                bg-slate-50/70
                p-4
              "
            >
              <button
                type="button"
                onClick={() => setBulkMoveOpen(false)}
                disabled={bulkMoveLoading}
                className="
                  flex
                  h-11
                  flex-1
                  items-center
                  justify-center
                  rounded-xl
                  border
                  border-slate-200
                  bg-white
                  text-[11px]
                  font-bold
                  text-slate-600
                  transition-all
                  hover:bg-slate-50
                  disabled:cursor-not-allowed
                  disabled:opacity-50
                "
              >
                إلغاء
              </button>

              <button
                type="button"
                onClick={handleBulkMove}
                disabled={bulkMoveLoading || !bulkDestinationTripId}
                className="
                  flex
                  h-11
                  flex-[1.5]
                  items-center
                  justify-center
                  gap-2
                  rounded-xl
                  bg-blue-600
                  text-[11px]
                  font-black
                  text-white
                  shadow-lg
                  shadow-blue-200
                  transition-all
                  hover:bg-blue-700
                  disabled:cursor-not-allowed
                  disabled:opacity-50
                "
              >
                {bulkMoveLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    جاري النقل...
                  </>
                ) : (
                  <>
                    <MoveRight className="h-4 w-4" />
                    نقل {selectedCount}{" "}
                    {selectedCount === 1 ? "معتمر" : "معتمرين"}
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
