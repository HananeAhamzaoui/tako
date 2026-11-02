
import { useState } from "react";

import {
  Building2,
  Hotel,
  Plus,
  RefreshCw,
  Sparkles,
  Check,
  Trash2,
  X,
  Loader2,
  UserCheck,
  Download,
} from "lucide-react";

import {
  swalSuccess,
  swalError,
  swalInfo,
} from "../utils/swal";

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

import NotFound from "./NotFound";

// =====================================================
// SECTION TITLE
// =====================================================

function SectionTitle({
  icon: Icon,
  eyebrow,
  title,
  description,
  className = "",
}) {
  return (
    <div className={`flex min-w-0 items-center gap-3 ${className}`}>
      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#2E72A8]/10 text-[#2E72A8]">
        <Icon size={21} strokeWidth={1.9} />
      </div>

      <div className="min-w-0">
        {eyebrow && (
          <p className="mb-1 text-[10px] font-bold tracking-wide text-gray-400">
            {eyebrow}
          </p>
        )}

        <h2 className="text-sm font-extrabold text-gray-900 sm:text-base">
          {title}
        </h2>

        {description && (
          <p className="mt-1 text-xs leading-5 text-gray-500">
            {description}
          </p>
        )}
      </div>
    </div>
  );
}

// =====================================================
// CUSTOMERS PAGE
// =====================================================

export default function Customers() {
  // =====================================================
  // UI MODALS
  // =====================================================

  const [customerModal, setCustomerModal] = useState(null);
  const [infoCustomer, setInfoCustomer] = useState(null);
  const [tripRoomCustomer, setTripRoomCustomer] = useState(null);
  const [roomModal, setRoomModal] = useState(null);

  // HOTEL MODAL — ADD / EDIT
  const [hotelModal, setHotelModal] = useState(false);
  const [editingHotel, setEditingHotel] = useState(null);

  const [reserveSeatsModal, setReserveSeatsModal] = useState(false);

  // =====================================================
  // CUSTOMERS HOOK
  // =====================================================

  const {
    tripId,
    trip,
    isTripLoading,
    isTripError,
    tripError,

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
  // INVALID TRIP
  // =====================================================

  if (tripId && isTripLoading) {
    return (
      <div
        dir="rtl"
        className="flex min-h-[60vh] items-center justify-center bg-[#F5F7FA] px-4"
      >
        <div className="flex flex-col items-center gap-4 text-center">
          <Loader2
            size={38}
            className="animate-spin text-[#2E72A8]"
          />

          <p className="text-sm font-bold text-gray-600">
            جاري التحقق من بيانات الرحلة...
          </p>
        </div>
      </div>
    );
  }

  // =====================================================
  // TRIP NOT FOUND
  // =====================================================

  if (
    tripId &&
    isTripError &&
    tripError?.response?.status === 404
  ) {
    return <NotFound />;
  }

  // =====================================================
  // TRIP SERVER ERROR
  // =====================================================

  if (tripId && isTripError) {
    return (
      <div
        dir="rtl"
        className="flex min-h-[60vh] flex-col items-center justify-center bg-[#F5F7FA] px-4 text-center"
      >
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-red-50 text-red-500">
          <RefreshCw size={28} />
        </div>

        <h2 className="mt-5 text-lg font-extrabold text-gray-900">
          تعذر تحميل بيانات الرحلة
        </h2>

        <p className="mt-2 max-w-md text-sm leading-6 text-gray-500">
          حدث خطأ أثناء الاتصال بالخادم. تحقق من اتصالك بالإنترنت
          ثم حاول مرة أخرى.
        </p>

        <button
          type="button"
          onClick={() => window.location.reload()}
          className="mt-6 inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#2E72A8] px-5 text-sm font-bold text-white transition hover:opacity-90"
        >
          <RefreshCw size={16} />
          إعادة المحاولة
        </button>
      </div>
    );
  }

  if (tripId && !isTripLoading && !isTripError && !trip) {
    return <NotFound />;
  }

  // =====================================================
  // ADD HOTEL
  // =====================================================

  const openHotelModal = async () => {
    if (!tripId) {
      await swalInfo(
        "اختر رحلة أولاً",
        "يجب تحديد الرحلة قبل إضافة فندق."
      );

      return;
    }

    // Reset editing state to open ADD mode.
    setEditingHotel(null);
    setHotelModal(true);
  };

  // =====================================================
  // EDIT HOTEL
  // =====================================================

  const handleOpenHotelEdit = async (hotel) => {
    if (!hasPermission("hotels.update")) {
      return;
    }

    if (!tripId) {
      await swalInfo(
        "اختر رحلة أولاً",
        "يجب تحديد الرحلة قبل تعديل الفندق."
      );

      return;
    }

    const hotelInfo = hotel?.hotel || hotel;

    if (!hotelInfo?._id) {
      await swalError(
        "الفندق غير موجود",
        "تعذر تحديد الفندق المطلوب تعديله."
      );

      return;
    }

    setEditingHotel(hotelInfo);
    setHotelModal(true);
  };

  // =====================================================
  // CLOSE HOTEL MODAL
  // =====================================================

  const handleCloseHotelModal = () => {
    setHotelModal(false);
    setEditingHotel(null);
  };

  // =====================================================
  // HOTEL SAVED — ADD / EDIT
  // =====================================================

  const handleHotelSaved = async () => {
    if (editingHotel) {
      await refreshCustomers();
    } else {
      await handleHotelAdded();
    }
  };

  // =====================================================
  // RESERVE SEATS
  // =====================================================

  const openReserveSeatsModal = async () => {
    if (!tripId) {
      await swalInfo(
        "اختر رحلة أولاً",
        "يجب تحديد الرحلة قبل حجز المقاعد."
      );

      return;
    }

    setReserveSeatsModal(true);
  };

  const handleReservationSaved = async () => {
    setReserveSeatsModal(false);

    try {
      await refreshCustomers();

      await swalSuccess("تم حجز المقاعد بنجاح");
    } catch (error) {
      await swalError(
        "تم الحجز ولكن تعذر التحديث",
        "تم حفظ الحجز، لكن تعذر تحديث بيانات الرحلة."
      );
    }
  };

  // =====================================================
  // OPEN ROOM
  // =====================================================

  const openRoomModal = async (hotel) => {
    if (!tripId) {
      await swalInfo(
        "الرحلة غير موجودة",
        "اختر رحلة أولاً قبل إضافة غرفة."
      );

      return;
    }

    const result = handleOpenRoom(hotel);

    if (!result) {
      await swalError(
        "الفندق غير موجود",
        "تعذر تحديد الفندق الذي ستضاف إليه الغرفة."
      );

      return;
    }

    setRoomModal(result);
  };

  // =====================================================
  // OPEN EDIT ROOM
  // =====================================================

  const openRoomEditModal = async (payload) => {
    const result = handleOpenRoomEdit(payload);

    if (!result) {
      await swalError(
        "تعذر فتح الغرفة",
        "تعذر تحديد الغرفة أو الفندق المرتبط بها."
      );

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
      await swalError(
        "تعذر تحميل بيانات المعتمر",
        "حدث خطأ أثناء تحميل بيانات المعتمر."
      );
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

      await swalSuccess("تم تحديث البيانات");
    } catch (error) {
      await swalError(
        "تعذر تحديث البيانات",
        "حدث خطأ أثناء تحديث المعلومات."
      );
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

    // Close hotel modal and reset edit mode.
    setHotelModal(false);
    setEditingHotel(null);

    setReserveSeatsModal(false);

    handleTripChange(id);
  };

  // =====================================================
  // MAIN UI
  // =====================================================

  return (
    <div
      dir="rtl"
      className="min-h-full bg-[#F5F7FA] px-3 py-4 sm:px-5 sm:py-6 lg:px-8"
    >
      <div className="mx-auto w-full max-w-[1600px]">
        {/* =====================================================
            PAGE HEADER
        ===================================================== */}

        <header className="relative z-20 mb-6 overflow-hidden rounded-[28px] bg-gradient-to-l from-[#245D87] via-[#2E72A8] to-[#4389B8] text-white shadow-lg shadow-[#245D87]/10">
          <div className="pointer-events-none absolute -left-16 -top-24 h-64 w-64 rounded-full bg-white/[0.06]" />

          <div className="pointer-events-none absolute -bottom-32 left-[35%] h-72 w-72 rounded-full border-[35px] border-white/[0.05]" />

          <div className="pointer-events-none absolute -right-12 -top-10 h-44 w-44 rounded-full bg-white/[0.05]" />

          <div className="relative p-5 sm:p-7 lg:p-8">
            <div className="flex flex-col gap-6 xl:flex-row xl:items-center xl:justify-between">
              <div className="flex min-w-0 items-center gap-4">
                <div className="relative flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-white/15 bg-white/10 shadow-inner backdrop-blur-sm">
                  <Building2 size={27} strokeWidth={1.8} />

                  <span className="absolute -bottom-1.5 -left-1.5 flex h-6 w-6 items-center justify-center rounded-full border-[3px] border-[#2E72A8] bg-[#D17146] text-white">
                    <Sparkles size={11} />
                  </span>
                </div>

                <div className="min-w-0">
                  <div className="mb-2 flex items-center gap-2 text-[10px] font-bold tracking-[0.15em] text-white/70">
                    <Sparkles size={13} />
                    إدارة الرحلات والإقامة
                  </div>

                  <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
                    إدارة المعتمرين
                  </h1>

                  <p className="mt-2 max-w-2xl text-xs leading-6 text-white/75 sm:text-sm">
                    إدارة المعتمرين والفنادق والغرف والحجوزات والوثائق
                    المرتبطة بكل رحلة من مكان واحد.
                  </p>
                </div>
              </div>

              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                {tripId && (
                  <button
                    type="button"
                    onClick={handleRefresh}
                    disabled={isFetching}
                    className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 text-xs font-bold text-white transition hover:bg-white/20 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <RefreshCw
                      size={16}
                      className={isFetching ? "animate-spin" : ""}
                    />

                    {isFetching
                      ? "جاري التحديث..."
                      : "تحديث البيانات"}
                  </button>
                )}

                {hasPermission("hotels.create") && (
                  <button
                    type="button"
                    onClick={openHotelModal}
                    className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-white px-5 text-xs font-extrabold text-[#245D87] shadow-sm transition hover:bg-orange-50 active:scale-[0.98]"
                  >
                    <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#D17146]/10 text-[#D17146]">
                      <Plus size={16} />
                    </span>

                    إضافة فندق
                  </button>
                )}
              </div>
            </div>

            {/* TRIP CONTROLS */}

            <div className="relative z-50 mt-6 border-t border-white/15 pt-5">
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
        </header>

        {/* =====================================================
            NO TRIP SELECTED
        ===================================================== */}

        {!tripId && (
          <section className="relative overflow-hidden rounded-[26px] border border-gray-200/80 bg-white px-5 py-14 text-center shadow-sm sm:px-8 sm:py-16">
            <div className="pointer-events-none absolute -right-16 -top-16 h-40 w-40 rounded-full bg-[#2E72A8]/[0.05]" />

            <div className="pointer-events-none absolute -bottom-20 -left-16 h-44 w-44 rounded-full bg-[#D17146]/[0.06]" />

            <div className="relative mx-auto flex h-16 w-16 items-center justify-center rounded-[22px] bg-[#2E72A8]/10 text-[#2E72A8]">
              <Hotel size={29} strokeWidth={1.7} />
            </div>

            <h2 className="relative mt-5 text-lg font-extrabold text-gray-900">
              اختر رحلة للبدء
            </h2>

            <p className="relative mx-auto mt-2 max-w-md text-xs leading-6 text-gray-500">
              اختر رحلة من القائمة أعلاه لعرض الفنادق والغرف والمعتمرين
              والوثائق المرتبطة بها.
            </p>
          </section>
        )}

        {/* =====================================================
            TRIP CONTENT
        ===================================================== */}

        {tripId && (
          <div className="relative z-10 space-y-5">
            {/* =====================================================
                STATISTICS
            ===================================================== */}

            {!isLoading && (
              <section className="rounded-[26px] border border-gray-200/80 bg-white p-4 shadow-sm sm:p-5">
                <SectionTitle
                  icon={Sparkles}
                  eyebrow="نظرة عامة"
                  title="إحصائيات الرحلة"
                  description="ملخص المعتمرين والحجوزات وحالة الإقامة."
                  className="mb-5"
                />

                <CustomersStatistics
                  statistics={statistics}
                  seatStatistics={seatStatistics}
                />
              </section>
            )}

            {/* =====================================================
                BULK CUSTOMER SELECTION
            ===================================================== */}

            {!isLoading && selectableCustomerIds.length > 0 && (
              <section className="relative overflow-hidden rounded-[26px] border border-gray-200/80 bg-white shadow-sm">
                <div className="pointer-events-none absolute -left-20 -top-24 h-56 w-56 rounded-full bg-[#2E72A8]/[0.04] blur-3xl" />

                <div className="pointer-events-none absolute -bottom-28 -right-20 h-64 w-64 rounded-full bg-[#D17146]/[0.05] blur-3xl" />

                <div className="relative flex flex-col gap-4 p-4 sm:p-5 lg:flex-row lg:items-center lg:justify-between">
                  <div className="flex min-w-0 items-center gap-3.5">
                    <div
                      className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-white shadow-sm ${selectedCount > 0
                          ? "bg-[#2E72A8]"
                          : "bg-gray-700"
                        }`}
                    >
                      {selectedCount > 0 ? (
                        <Check size={21} strokeWidth={3} />
                      ) : (
                        <UserCheck size={21} />
                      )}
                    </div>

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-sm font-extrabold text-gray-900">
                          {selectedCount > 0
                            ? `${selectedCount} معتمر محدد`
                            : "تحديد المعتمرين"}
                        </h2>

                        {selectedCount > 0 && (
                          <span className="rounded-full border border-[#2E72A8]/15 bg-[#2E72A8]/[0.07] px-2.5 py-1 text-[9px] font-bold text-[#2E72A8]">
                            تحديد جماعي
                          </span>
                        )}
                      </div>

                      <p className="mt-1 text-[10px] leading-5 text-gray-500">
                        {selectedCount > 0
                          ? "يمكنك تنفيذ الإجراءات على المعتمرين المحددين."
                          : "حدد المعتمرين لتنفيذ الإجراءات الجماعية."}
                      </p>
                    </div>
                  </div>

                  {/* SELECTION ACTIONS ONLY */}

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleSelectAllCustomers}
                      className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-[#2E72A8]/20 bg-[#2E72A8]/[0.06] px-3.5 text-[10px] font-bold text-[#2E72A8] transition hover:bg-[#2E72A8]/10"
                    >
                      <Check size={14} />

                      {allVisibleSelected
                        ? "إلغاء تحديد الكل"
                        : "تحديد الكل"}
                    </button>

                    {selectedCount > 0 && (
                      <>
                        <button
                          type="button"
                          onClick={handleBulkDelete}
                          disabled={bulkDeleteLoading}
                          className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-red-500 px-4 text-[10px] font-extrabold text-white shadow-sm transition hover:bg-red-600 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {bulkDeleteLoading ? (
                            <Loader2
                              size={14}
                              className="animate-spin"
                            />
                          ) : (
                            <Trash2 size={14} />
                          )}

                          {bulkDeleteLoading
                            ? "جاري الحذف..."
                            : "حذف المحددين"}
                        </button>

                        <button
                          type="button"
                          onClick={handleClearSelection}
                          disabled={bulkDeleteLoading}
                          className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-gray-200 bg-white text-gray-500 transition hover:border-red-200 hover:bg-red-50 hover:text-red-500 disabled:cursor-not-allowed disabled:opacity-50"
                          title="إلغاء التحديد"
                          aria-label="إلغاء التحديد"
                        >
                          <X size={16} />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </section>
            )}

            {/* =====================================================
                LOADING
            ===================================================== */}

            {isLoading && (
              <div className="overflow-hidden rounded-[26px] border border-gray-200/80 bg-white shadow-sm">
                <CustomersLoading />
              </div>
            )}

            {/* =====================================================
                FETCHING
            ===================================================== */}

            {isFetching && !isLoading && (
              <div className="flex items-center justify-center gap-2 rounded-2xl border border-[#2E72A8]/15 bg-[#2E72A8]/[0.05] px-4 py-3 text-[10px] font-bold text-[#2E72A8]">
                <RefreshCw
                  size={14}
                  className="animate-spin"
                />

                جاري تحديث بيانات الرحلة...
              </div>
            )}

            {/* =====================================================
                HOTELS / CUSTOMERS TABLE
            ===================================================== */}

            {!isLoading && filteredHotels.length > 0 && (
              <section className="rounded-[26px] border border-gray-200/80 bg-white p-3 shadow-sm sm:p-5">
                {/* SECTION HEADER + EXCEL EXPORT */}

                <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <SectionTitle
                    icon={Hotel}
                    eyebrow="بيانات الإقامة"
                    title={
                      viewMode === "cards"
                        ? "الفنادق والغرف"
                        : "قائمة المعتمرين"
                    }
                    description={
                      viewMode === "cards"
                        ? "استعرض الفنادق والغرف والمعتمرين المرتبطين بها."
                        : "عرض بيانات المعتمرين وإدارتها في جدول."
                    }
                  />

                  {/* EXCEL BUTTON - TABLE VIEW ONLY */}

                  {viewMode === "table" && (
                    <button
                      type="button"
                      onClick={handleExportExcel}
                      disabled={!tableCustomers?.length}
                      className="inline-flex h-10 shrink-0 items-center justify-center gap-2 self-start rounded-xl border border-emerald-200 bg-emerald-50 px-4 text-xs font-extrabold text-emerald-700 transition-all duration-200 hover:border-emerald-300 hover:bg-emerald-100 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 sm:self-auto"
                    >
                      <Download size={16} strokeWidth={2} />

                      تصدير Excel
                    </button>
                  )}
                </div>

                {/* HOTELS CARDS OR CUSTOMERS TABLE */}

                {viewMode === "cards" ? (
                  <CustomersHotels
                    hotels={filteredHotels}
                    tripId={tripId}

                    // =================================================
                    // HOTEL ACTIONS
                    // =================================================

                    onOpenHotelEdit={handleOpenHotelEdit}

                    // =================================================
                    // ROOM / CUSTOMER ACTIONS
                    // =================================================

                    onOpenRoom={openRoomModal}
                    onOpenRoomEdit={openRoomEditModal}
                    onOpenCustomer={openCustomerModal}
                    onDeleteRoom={handleDeleteRoom}

                    // =================================================
                    // PERMISSIONS
                    // =================================================

                    canUpdateHotel={hasPermission("hotels.update")}
                    canCreateRoom={hasPermission("rooms.create")}
                    canCreateCustomer={hasPermission("customers.create")}
                    canUpdateRoom={hasPermission("rooms.update")}
                    canDeleteRoom={hasPermission("rooms.delete")}

                    // =================================================
                    // BULK CUSTOMER SELECTION
                    // =================================================

                    selectedCustomerIds={selectedCustomerIds}
                    isCustomerSelected={(customer) =>
                      selectedCustomerIds.includes(
                        String(customer?._id)
                      )
                    }
                    onToggleCustomer={
                      handleToggleCustomerSelection
                    }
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
                    onToggleSelect={
                      handleToggleCustomerSelection
                    }
                    onSelectAll={handleSelectAllCustomers}
                    onClearSelection={handleClearSelection}
                    hasPermission={hasPermission}
                  />
                )}
              </section>
            )}

            {/* =====================================================
                FILTER EMPTY
            ===================================================== */}

            {!isLoading &&
              data.length > 0 &&
              filteredHotels.length === 0 && (
                <div className="overflow-hidden rounded-[26px] border border-gray-200/80 bg-white shadow-sm">
                  <CustomersEmpty
                    type="filters"
                    onResetFilters={resetFilters}
                  />
                </div>
              )}

            {/* =====================================================
                NO HOTELS
            ===================================================== */}

            {!isLoading && data.length === 0 && (
              <div className="overflow-hidden rounded-[26px] border border-gray-200/80 bg-white shadow-sm">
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
          HOTEL MODAL — ADD / EDIT
      ===================================================== */}

      {hotelModal && tripId && (
        <HotelModal
          key={editingHotel?._id || "add-hotel"}
          tripId={tripId}
          editingHotel={editingHotel}
          close={handleCloseHotelModal}
          refresh={handleHotelSaved}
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
