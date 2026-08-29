import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";

import {
  Building2,
  Hotel,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
} from "lucide-react";

import Swal from "sweetalert2";

import api from "../api";

import HotelModal from "../components/customers/HotelModal";
import RoomModal from "../components/customers/RoomModal";
import CustomerModal from "../components/customers/CustomerModal";
import CustomerInfoModal from "../components/customers/CustomerInfoModal";
import CustomerTripRoomModal from "../components/customers/CustomerTripRoomModal";

import CustomersHeader from "../components/customers/CustomersHeader";
import CustomersStatistics from "../components/customers/CustomersStatistics";
import CustomersFilters from "../components/customers/CustomersFilters";
import CustomersHotels from "../components/customers/CustomersHotels";
import CustomersLoading from "../components/customers/CustomersLoading";
import CustomersEmpty from "../components/customers/CustomersEmpty";
import CustomersTable from "../components/customers/CustomersTable";

import useCustomers from "../components/customers/hooks/useCustomers";

export default function Customers() {
  const queryClient = useQueryClient();

  // =====================================================
  // URL
  // =====================================================
  //
  // Supports:
  //
  // /customers/:tripId
  // /customers/:id
  //
  // Example:
  // /customers/6a7f2efd947cf8893302de18
  //
  // =====================================================

  const params = useParams();

  const urlTripId = params?.tripId || params?.id || null;

  // =====================================================
  // CUSTOMERS DATA
  // =====================================================

  const {
    tripId: hookTripId,

    data,
    filteredHotels,
    filterHotels,

    isLoading,
    isFetching,

    statistics,

    search,
    setSearch,

    statusFilter,
    setStatusFilter,

    hotelFilter,
    setHotelFilter,

    handleTripChange,
    refreshCustomers,
    resetFilters,
  } = useCustomers();

  // =====================================================
  // IMPORTANT
  // =====================================================
  //
  // useCustomers currently reads tripId from the query
  // parameter.
  //
  // But this page can also be opened as:
  //
  // /customers/:tripId
  //
  // Therefore we automatically synchronize the URL trip
  // parameter with useCustomers().
  //
  // =====================================================

  useEffect(() => {
    if (!urlTripId) {
      return;
    }

    if (String(hookTripId || "") === String(urlTripId)) {
      return;
    }

    handleTripChange(urlTripId);
  }, [urlTripId, hookTripId, handleTripChange]);

  // =====================================================
  // FINAL TRIP ID
  // =====================================================

  const tripId = hookTripId || urlTripId || null;

  // =====================================================
  // VIEW
  // =====================================================

  const [viewMode, setViewMode] = useState("cards");

  // =====================================================
  // MODALS
  // =====================================================

  const [customerModal, setCustomerModal] = useState(null);

  const [infoCustomer, setInfoCustomer] = useState(null);

  const [tripRoomCustomer, setTripRoomCustomer] = useState(null);

  const [roomModal, setRoomModal] = useState(null);

  const [hotelModal, setHotelModal] = useState(false);

  // =====================================================
  // TRIP CHANGE
  // =====================================================

  const handleChangeTrip = (id) => {
    setCustomerModal(null);
    setInfoCustomer(null);
    setTripRoomCustomer(null);
    setRoomModal(null);
    setHotelModal(false);

    handleTripChange(id);
  };

  // =====================================================
  // ADD HOTEL
  // =====================================================

  const handleAddHotel = () => {
    // ---------------------------------------------------
    // VERY IMPORTANT:
    // Don't open HotelModal without a trip.
    // ---------------------------------------------------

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
  // HOTEL ADDED
  // =====================================================

  const handleHotelAdded = async () => {
    if (!tripId) {
      return;
    }

    try {
      await refreshCustomers();

      await queryClient.invalidateQueries({
        queryKey: ["customers", tripId],
      });

      await queryClient.invalidateQueries({
        queryKey: ["hotels"],
      });
    } catch (error) {
      console.error("REFRESH AFTER HOTEL ERROR:", error);
    }
  };

  // =====================================================
  // OPEN ROOM MODAL
  // =====================================================

  const handleOpenRoom = (hotel) => {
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

    // ---------------------------------------------------
    // CustomersHotels passes the wrapper item:
    //
    // {
    //   hotel: {...},
    //   rooms: [...]
    // }
    //
    // So support both structures.
    // ---------------------------------------------------

    const hotelInfo = hotel?.hotel || hotel;

    if (!hotelInfo?._id) {
      console.error("OPEN ROOM MODAL: HOTEL ID MISSING", hotel);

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

    setRoomModal({
      hotel: hotelInfo,
      tripId,
    });
  };

  // =====================================================
  // OPEN CUSTOMER MODAL
  // =====================================================

  const handleOpenCustomer = (room) => {
    if (!tripId) {
      return;
    }

    if (!room?._id) {
      console.error("OPEN CUSTOMER MODAL: ROOM MISSING", room);
      return;
    }

    setCustomerModal({
      tripId,
      room,
    });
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
  // TABLE CUSTOMERS
  // =====================================================

  const tableCustomers = filteredHotels.flatMap((hotelItem) => {
    const hotel = hotelItem?.hotel || hotelItem || null;

    const rooms = Array.isArray(hotelItem?.rooms) ? hotelItem.rooms : [];

    return rooms.flatMap((room) => {
      const customers = Array.isArray(room?.customers) ? room.customers : [];

      return customers.map((customer) => ({
        customer,
        hotel,
        room,
      }));
    });
  });

  // =====================================================
  // DELETE CUSTOMER
  // =====================================================

  const handleDeleteCustomer = async (customer) => {
    if (!customer?._id) {
      return;
    }

    const result = await Swal.fire({
      icon: "warning",
      title: "حذف المعتمر؟",
      text: "سيتم حذف هذا المعتمر نهائياً. هذا الإجراء لا يمكن التراجع عنه.",
      showCancelButton: true,
      confirmButtonText: "نعم، حذف",
      cancelButtonText: "إلغاء",
      confirmButtonColor: "#ef4444",
      cancelButtonColor: "#64748b",
      reverseButtons: true,
      customClass: {
        popup: "rounded-3xl",
        confirmButton: "rounded-xl px-6 py-2.5",
        cancelButton: "rounded-xl px-6 py-2.5",
      },
    });

    if (!result.isConfirmed) {
      return;
    }

    try {
      await api.delete(`/customers/${customer._id}`);

      await queryClient.invalidateQueries({
        queryKey: ["customers"],
      });

      await queryClient.invalidateQueries({
        queryKey: ["accounts"],
      });

      await queryClient.invalidateQueries({
        queryKey: ["rooms"],
      });

      await refreshCustomers();

      await Swal.fire({
        icon: "success",
        title: "تم حذف المعتمر",
        text: "تم حذف المعتمر بنجاح.",
        confirmButtonText: "حسناً",
        confirmButtonColor: "#2563eb",
        customClass: {
          popup: "rounded-3xl",
          confirmButton: "rounded-xl px-6 py-2.5",
        },
      });
    } catch (error) {
      console.error("DELETE CUSTOMER ERROR:", error);

      const responseData = error?.response?.data;

      await Swal.fire({
        icon: "error",
        title: "تعذر حذف المعتمر",
        text:
          responseData?.message ||
          responseData?.error ||
          error?.message ||
          "حدث خطأ أثناء حذف المعتمر.",
        confirmButtonText: "حسناً",
        confirmButtonColor: "#ef4444",
        customClass: {
          popup: "rounded-3xl",
          confirmButton: "rounded-xl px-6 py-2.5",
        },
      });
    }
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
  // RETURN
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
            HEADER
        ================================================= */}

        <div
          className="
            relative
            z-40
            mb-5
            rounded-3xl
            border
            border-slate-200
            bg-white
            shadow-[0_8px_30px_rgba(15,23,42,0.06)]
          "
        >
          <div
            className="
              pointer-events-none
              absolute
              inset-x-0
              top-0
              h-1
              overflow-hidden
              rounded-t-3xl
            "
          >
            <div className="h-full w-full bg-gradient-to-l from-[#2563EB] via-[#3B82F6] to-[#F28C28]" />
          </div>

          <div className="relative z-10 p-4 sm:p-5 lg:p-6">
            {/* HEADER TOP */}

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

              <div className="flex min-w-0 items-center gap-3">
                <div
                  className="
                    relative
                    flex
                    h-12
                    w-12
                    shrink-0
                    items-center
                    justify-center
                    rounded-2xl
                    bg-gradient-to-br
                    from-[#2563EB]
                    to-[#1D4ED8]
                    text-white
                    shadow-lg
                    shadow-blue-200
                  "
                >
                  <Building2 className="h-6 w-6" />

                  <span
                    className="
                      absolute
                      -bottom-1
                      -left-1
                      flex
                      h-5
                      w-5
                      items-center
                      justify-center
                      rounded-full
                      border-2
                      border-white
                      bg-[#F28C28]
                    "
                  >
                    <Sparkles className="h-2.5 w-2.5 text-white" />
                  </span>
                </div>

                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h1
                      className="
                        text-lg
                        font-black
                        tracking-tight
                        text-[#172033]
                        sm:text-xl
                      "
                    >
                      إدارة المعتمرين
                    </h1>

                    <span
                      className="
                        rounded-full
                        bg-blue-50
                        px-2.5
                        py-1
                        text-[9px]
                        font-bold
                        text-blue-600
                      "
                    >
                      العملاء
                    </span>
                  </div>

                  <p
                    className="
                      mt-1
                      text-[11px]
                      leading-5
                      text-slate-400
                      sm:text-xs
                    "
                  >
                    إدارة المعتمرين، الفنادق، الغرف والوثائق الخاصة بالرحلة
                  </p>
                </div>
              </div>

              {/* ACTION AREA */}

              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                {/* REFRESH */}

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
                      className={`h-4 w-4 transition-transform ${
                        isFetching ? "animate-spin" : "group-hover:rotate-180"
                      }`}
                    />

                    <span>{isFetching ? "جاري التحديث..." : "تحديث"}</span>
                  </button>
                )}

                {/* ADD HOTEL */}

                <button
                  type="button"
                  onClick={handleAddHotel}
                  className="
                    group
                    flex
                    h-10
                    items-center
                    justify-center
                    gap-2
                    rounded-xl
                    bg-gradient-to-l
                    from-[#2563EB]
                    to-[#1D4ED8]
                    px-5
                    text-[11px]
                    font-bold
                    text-white
                    shadow-md
                    shadow-blue-200
                    transition-all
                    hover:-translate-y-0.5
                    hover:shadow-lg
                    hover:shadow-blue-200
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
              </div>
            </div>

            {/* TRIP SELECTOR */}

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
              />
            </div>
          </div>
        </div>

        {/* =================================================
            NO TRIP
        ================================================= */}

        {!tripId && (
          <div
            className="
              relative
              overflow-hidden
              rounded-3xl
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
                  bg-[#F28C28]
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
                text-[#172033]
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
          <div className="relative z-10 space-y-4">
            {!isLoading && (
              <div className="overflow-hidden rounded-3xl">
                <CustomersStatistics statistics={statistics} />
              </div>
            )}

            {!isLoading && data.length > 0 && (
              <div
                className="
                  relative
                  overflow-hidden
                  rounded-3xl
                  border
                  border-slate-200
                  bg-white
                  shadow-[0_6px_24px_rgba(15,23,42,0.04)]
                "
              >
                <div
                  className="
                    absolute
                    right-0
                    top-0
                    h-full
                    w-1
                    bg-gradient-to-b
                    from-[#2563EB]
                    to-[#F28C28]
                  "
                />

                <div className="p-3 sm:p-4">
                  <div className="mb-3 flex items-center gap-2 px-1">
                    <div
                      className="
                        flex
                        h-7
                        w-7
                        items-center
                        justify-center
                        rounded-lg
                        bg-blue-50
                        text-blue-600
                      "
                    >
                      <Search className="h-3.5 w-3.5" />
                    </div>

                    <div>
                      <h2 className="text-xs font-black text-[#172033]">
                        البحث والتصفية
                      </h2>

                      <p className="text-[9px] text-slate-400">
                        ابحث عن معتمر أو قم بتصفية النتائج
                      </p>
                    </div>
                  </div>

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
              </div>
            )}

            {isLoading && (
              <div className="overflow-hidden rounded-3xl">
                <CustomersLoading />
              </div>
            )}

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

            {!isLoading && filteredHotels.length > 0 && (
              <div className="space-y-4">
                <div className="flex items-center justify-between px-1">
                  <div className="flex items-center gap-2">
                    <div
                      className="
                        flex
                        h-8
                        w-8
                        items-center
                        justify-center
                        rounded-xl
                        bg-orange-50
                        text-[#F28C28]
                      "
                    >
                      <Hotel className="h-4 w-4" />
                    </div>

                    <div>
                      <h2 className="text-sm font-black text-[#172033]">
                        {viewMode === "cards" ? "الفنادق" : "جميع المعتمرين"}
                      </h2>

                      <p className="text-[9px] text-slate-400">
                        {viewMode === "cards"
                          ? "الفنادق والغرف والمعتمرين في الرحلة"
                          : "عرض جميع المعتمرين في جدول واحد"}
                      </p>
                    </div>
                  </div>

                  <div
                    className="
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
                    onOpenRoom={handleOpenRoom}
                    onOpenCustomer={handleOpenCustomer}
                  />
                ) : (
                  <CustomersTable
                    customers={tableCustomers}
                    onEdit={handleEditCustomer}
                    onInfo={(customer) => {
                      setInfoCustomer(customer);
                    }}
                    onChangeTripRoom={(customer) => {
                      setTripRoomCustomer(customer);
                    }}
                    onDelete={handleDeleteCustomer}
                  />
                )}
              </div>
            )}

            {!isLoading && data.length > 0 && filteredHotels.length === 0 && (
              <div className="overflow-hidden rounded-3xl">
                <CustomersEmpty type="filters" onResetFilters={resetFilters} />
              </div>
            )}

            {!isLoading && data.length === 0 && (
              <div className="overflow-hidden rounded-3xl">
                <CustomersEmpty type="hotels" onAddHotel={handleAddHotel} />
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

      {roomModal && tripId && (
        <RoomModal
          hotel={roomModal.hotel}
          tripId={roomModal.tripId}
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
    </div>
  );
}
