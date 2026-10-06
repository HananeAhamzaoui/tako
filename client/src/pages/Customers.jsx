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
  Loader2,
  UserCheck,
  Download,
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
import CustomersHotels from "../components/customers/CustomersHotels";
import CustomersLoading from "../components/customers/CustomersLoading";
import CustomersEmpty from "../components/customers/CustomersEmpty";
import CustomersTable from "../components/customers/CustomersTable";

import useCustomers from "../components/customers/hooks/useCustomers";

import { exportCustomersToExcel } from "../components/customers/utils/customerTableExport";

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

      Swal.fire({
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
  // EXPORT EXCEL
  // =====================================================

  const handleExportExcel = () => {
    if (viewMode !== "table" || !tableCustomers?.length) {
      return;
    }

    exportCustomersToExcel(tableCustomers);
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
            {/* =================================================
                TITLE + ACTIONS
            ================================================= */}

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
                      className={`h-4 w-4 ${isFetching
                          ? "animate-spin"
                          : "transition-transform group-hover:rotate-180"
                        }`}
                    />

                    <span>
                      {isFetching ? "جاري التحديث..." : "تحديث"}
                    </span>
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

            {/* =================================================
                TRIP + FILTERS + VIEW
            ================================================= */}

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
                search={search}
                setSearch={setSearch}
                hotelFilter={hotelFilter}
                setHotelFilter={setHotelFilter}
                statusFilter={statusFilter}
                setStatusFilter={setStatusFilter}
                filterHotels={filterHotels}
                resetFilters={resetFilters}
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
              اختر رحلة من القائمة أعلاه لعرض الفنادق والغرف والمعتمرين
              والوثائق المرتبطة بها.
            </p>
          </div>
        )}

        {/* =================================================
            TRIP CONTENT
        ================================================= */}

        {tripId && (
          <div className="relative z-10 space-y-5">
            {/* =================================================
                STATISTICS
            ================================================= */}

            {!isLoading && (
              <CustomersStatistics
                statistics={statistics}
                seatStatistics={seatStatistics}
              />
            )}

            {/* =================================================
                BULK SELECTION + TABLE EXPORT
            ================================================= */}

            {!isLoading && selectableCustomerIds.length > 0 && (
              <section
                className="
                  relative
                  overflow-hidden
                  rounded-[28px]
                  border
                  border-slate-200/80
                  bg-white
                  shadow-[0_8px_35px_rgba(15,23,42,0.06)]
                "
              >
                {/* Top accent */}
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

                {/* Decorative background */}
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

                <div
                  className="
                    relative
                    z-10
                    flex
                    flex-col
                    gap-4
                    p-4
                    pt-5
                    sm:p-5
                    sm:pt-6
                    lg:flex-row
                    lg:items-center
                    lg:justify-between
                  "
                >
                  {/* =================================================
                      SELECTION INFO
                  ================================================= */}

                  <div className="flex min-w-0 items-center gap-3.5">
                    <div
                      className={`
                        relative
                        flex
                        h-12
                        w-12
                        shrink-0
                        items-center
                        justify-center
                        rounded-[15px]
                        text-white
                        shadow-md
                        ${selectedCount > 0
                          ? "bg-gradient-to-br from-blue-600 to-indigo-700 shadow-blue-200/60"
                          : "bg-slate-700 shadow-slate-200/60"
                        }
                      `}
                    >
                      {selectedCount > 0 ? (
                        <Check
                          className="h-5 w-5"
                          strokeWidth={3}
                        />
                      ) : (
                        <UserCheck className="h-5 w-5" />
                      )}
                    </div>

                    <div className="min-w-0">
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
                            حذف جماعي
                          </span>
                        )}
                      </div>

                      <p className="mt-1 text-[10px] leading-5 text-slate-400">
                        {selectedCount > 0
                          ? "يمكنك حذف المعتمرين المحددين"
                          : "حدد المعتمرين لتنفيذ الإجراءات الجماعية"}
                      </p>
                    </div>
                  </div>

                  {/* =================================================
                      ACTIONS
                  ================================================= */}

                  <div className="flex flex-wrap items-center gap-2">
                    {/* SELECT ALL */}

                    <button
                      type="button"
                      onClick={handleSelectAllCustomers}
                      className="
                        inline-flex
                        h-10
                        items-center
                        justify-center
                        gap-2
                        rounded-xl
                        border
                        border-blue-200
                        bg-blue-50
                        px-3.5
                        text-[10px]
                        font-bold
                        text-blue-700
                        transition-all
                        hover:border-blue-300
                        hover:bg-blue-100
                      "
                    >
                      <Check className="h-3.5 w-3.5" />

                      {allVisibleSelected
                        ? "إلغاء تحديد الكل"
                        : "تحديد الكل"}
                    </button>

                    {/* EXCEL */}

                    {viewMode === "table" && (
                      <button
                        type="button"
                        onClick={handleExportExcel}
                        disabled={!tableCustomers?.length}
                        className="
                          inline-flex
                          h-10
                          items-center
                          justify-center
                          gap-2
                          rounded-xl
                          border
                          border-emerald-200
                          bg-emerald-50
                          px-3.5
                          text-[10px]
                          font-black
                          text-emerald-700
                          transition-all
                          hover:border-emerald-300
                          hover:bg-emerald-100
                          disabled:cursor-not-allowed
                          disabled:opacity-50
                        "
                      >
                        <Download className="h-3.5 w-3.5" />
                        تصدير Excel
                      </button>
                    )}

                    {/* BULK DELETE */}

                    {selectedCount > 0 && (
                      <>
                        <button
                          type="button"
                          onClick={handleBulkDelete}
                          disabled={bulkDeleteLoading}
                          className="
                            inline-flex
                            h-10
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
                            hover:-translate-y-0.5
                            hover:bg-red-600
                            hover:shadow-md
                            hover:shadow-red-100
                            active:translate-y-0
                            disabled:cursor-not-allowed
                            disabled:opacity-50
                          "
                        >
                          {bulkDeleteLoading ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Trash2 className="h-3.5 w-3.5" />
                          )}

                          {bulkDeleteLoading
                            ? "جاري الحذف..."
                            : "حذف المحددين"}
                        </button>

                        <button
                          type="button"
                          onClick={handleClearSelection}
                          disabled={bulkDeleteLoading}
                          className="
                            inline-flex
                            h-10
                            w-10
                            items-center
                            justify-center
                            rounded-xl
                            border
                            border-slate-200
                            bg-white
                            text-slate-500
                            shadow-sm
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
                      selectedCustomerIds.includes(
                        String(customer?._id)
                      )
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

            {!isLoading &&
              data.length > 0 &&
              filteredHotels.length === 0 && (
                <div className="overflow-hidden rounded-3xl">
                  <CustomersEmpty
                    type="filters"
                    onResetFilters={resetFilters}
                  />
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
                    hasPermission("hotels.create")
                      ? openHotelModal
                      : undefined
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
    </div>
  );
}