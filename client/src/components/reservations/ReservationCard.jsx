import { useEffect, useMemo, useState } from "react";

import {
  BedDouble,
  Users,
  UserRound,
  Pencil,
  Trash2,
  X,
  Search,
  UserPlus,
  Loader2,
  UserMinus,
  Check,
} from "lucide-react";

import Swal from "sweetalert2";

import api from "../../api";

export default function ReservationCard({
  reservation,
  onEdit,
  onDelete,
  refresh,
}) {
  // =====================================================
  // RESERVATION DATA
  // =====================================================

  const room = reservation?.room || {};

  const reservationCustomers = reservation?.customers || [];

  const capacity = Number(room.capacity) || 0;

  const occupancy =
    reservation?.occupancy ?? reservationCustomers.length;

  const remaining =
    reservation?.remaining ??
    Math.max(capacity - occupancy, 0);

  const isFull = occupancy >= capacity;

  // =====================================================
  // IDS
  // =====================================================

  const tripId =
    typeof reservation?.tripId === "object"
      ? reservation?.tripId?._id
      : reservation?.tripId;

  const reservationId = reservation?._id;

  // =====================================================
  // CUSTOMER MODAL
  // =====================================================

  const [showCustomers, setShowCustomers] = useState(false);

  const [tripCustomers, setTripCustomers] = useState([]);

  const [loadingCustomers, setLoadingCustomers] = useState(false);

  const [search, setSearch] = useState("");

  const [addingCustomerId, setAddingCustomerId] = useState(null);

  const [removingCustomerId, setRemovingCustomerId] = useState(null);

  // =====================================================
  // GET ALL CUSTOMERS OF SELECTED TRIP
  // =====================================================

  const loadTripCustomers = async () => {
    if (!tripId) {
      setTripCustomers([]);
      return;
    }

    try {
      setLoadingCustomers(true);

      const response = await api.get(
        `/reservations/trip/${tripId}/customers`
      );

      const data = Array.isArray(response.data)
        ? response.data
        : [];

      setTripCustomers(data);
    } catch (error) {
      console.error(
        "GET TRIP CUSTOMERS ERROR:",
        error.response?.data || error.message
      );

      setTripCustomers([]);

      Swal.fire({
        icon: "error",
        title: "Error",
        text:
          error.response?.data?.message ||
          "Could not load trip customers",
        confirmButtonText: "OK",
      });
    } finally {
      setLoadingCustomers(false);
    }
  };

  // =====================================================
  // LOAD CUSTOMERS WHEN MODAL OPENS
  // =====================================================

  useEffect(() => {
    if (!showCustomers) {
      return;
    }

    loadTripCustomers();
  }, [showCustomers, tripId]);

  // =====================================================
  // SEARCH CUSTOMERS
  // =====================================================

  const filteredCustomers = useMemo(() => {
    const value = search.trim().toLowerCase();

    if (!value) {
      return tripCustomers;
    }

    return tripCustomers.filter((customer) => {
      const searchableText = [
        customer?.arFirstName,
        customer?.arLastName,
        customer?.frFirstName,
        customer?.frLastName,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return searchableText.includes(value);
    });
  }, [tripCustomers, search]);

  // =====================================================
  // CUSTOMER NAME
  // =====================================================

  const getCustomerName = (customer) => {
    const arFirstName =
      customer?.arFirstName?.trim() || "";

    const arLastName =
      customer?.arLastName?.trim() || "";

    const frFirstName =
      customer?.frFirstName?.trim() || "";

    const frLastName =
      customer?.frLastName?.trim() || "";

    const arabicName = [
      arFirstName,
      arLastName,
    ]
      .filter(Boolean)
      .join(" ");

    if (arabicName) {
      return arabicName;
    }

    const frenchName = [
      frFirstName,
      frLastName,
    ]
      .filter(Boolean)
      .join(" ");

    if (frenchName) {
      return frenchName;
    }

    return "مسافر بدون اسم";
  };

  // =====================================================
  // GET RESERVATION ID
  // =====================================================

  const getReservationId = (customer) => {
    const value = customer?.reservationId;

    if (!value) {
      return null;
    }

    if (typeof value === "object") {
      return value?._id || null;
    }

    return value;
  };

  // =====================================================
  // CHECK IF CUSTOMER IS IN THIS RESERVATION
  // =====================================================

  const isCustomerInThisReservation = (customer) => {
    const customerReservationId =
      getReservationId(customer);

    return (
      String(customerReservationId || "") ===
      String(reservationId || "")
    );
  };

  // =====================================================
  // ADD CUSTOMER
  // =====================================================

  const addCustomer = async (customer) => {
    // No update permission
    if (!onEdit) {
      return;
    }

    if (!reservationId) {
      return;
    }

    // ---------------------------------------------------
    // CHECK CAPACITY
    // ---------------------------------------------------

    if (isFull) {
      Swal.fire({
        icon: "warning",
        title: "الحجز ممتلئ",
        text: `لا يمكن إضافة أكثر من ${capacity} مسافرين`,
        confirmButtonText: "حسنًا",
      });

      return;
    }

    // ---------------------------------------------------
    // ALREADY IN THIS RESERVATION
    // ---------------------------------------------------

    if (isCustomerInThisReservation(customer)) {
      return;
    }

    // ---------------------------------------------------
    // ALREADY ASSIGNED TO ANOTHER RESERVATION
    // ---------------------------------------------------

    const customerReservationId =
      getReservationId(customer);

    if (
      customerReservationId &&
      String(customerReservationId) !==
        String(reservationId)
    ) {
      Swal.fire({
        icon: "warning",
        title: "المسافر محجوز",
        text: "هذا المسافر مرتبط بحجز آخر بالفعل",
        confirmButtonText: "حسنًا",
      });

      return;
    }

    // ---------------------------------------------------
    // ADD
    // ---------------------------------------------------

    try {
      setAddingCustomerId(customer._id);

      await api.post(
        `/reservations/${reservationId}/customers`,
        {
          customerId: customer._id,
        }
      );

      await Swal.fire({
        icon: "success",
        title: "تمت الإضافة",
        text: `تمت إضافة ${getCustomerName(
          customer
        )} إلى الحجز`,
        timer: 1200,
        showConfirmButton: false,
      });

      // Refresh reservations in parent
      if (refresh) {
        await refresh();
      }

      // Reload all customers of the trip
      await loadTripCustomers();
    } catch (error) {
      console.error(
        "ADD CUSTOMER ERROR:",
        error.response?.data || error.message
      );

      Swal.fire({
        icon: "error",
        title: "تعذر إضافة المسافر",
        text:
          error.response?.data?.message ||
          "حدث خطأ أثناء إضافة المسافر",
        confirmButtonText: "حسنًا",
      });
    } finally {
      setAddingCustomerId(null);
    }
  };

  // =====================================================
  // REMOVE CUSTOMER
  // =====================================================

  const removeCustomer = async (customer) => {
    // No update permission
    if (!onEdit) {
      return;
    }

    const result = await Swal.fire({
      icon: "warning",
      title: "إزالة المسافر؟",
      text: `هل تريد إزالة ${getCustomerName(
        customer
      )} من هذا الحجز؟`,
      showCancelButton: true,
      confirmButtonText: "نعم، إزالة",
      cancelButtonText: "إلغاء",
      reverseButtons: true,
    });

    if (!result.isConfirmed) {
      return;
    }

    try {
      setRemovingCustomerId(customer._id);

      await api.delete(
        `/reservations/${reservationId}/customers/${customer._id}`
      );

      await Swal.fire({
        icon: "success",
        title: "تمت الإزالة",
        timer: 1000,
        showConfirmButton: false,
      });

      // Refresh parent reservations
      if (refresh) {
        await refresh();
      }

      // Reload all trip customers
      await loadTripCustomers();
    } catch (error) {
      console.error(
        "REMOVE CUSTOMER ERROR:",
        error.response?.data || error.message
      );

      Swal.fire({
        icon: "error",
        title: "تعذر إزالة المسافر",
        text:
          error.response?.data?.message ||
          "حدث خطأ أثناء إزالة المسافر",
        confirmButtonText: "حسنًا",
      });
    } finally {
      setRemovingCustomerId(null);
    }
  };

  // =====================================================
  // CLOSE CUSTOMER MODAL
  // =====================================================

  const closeCustomers = () => {
    if (
      addingCustomerId ||
      removingCustomerId
    ) {
      return;
    }

    setShowCustomers(false);
    setSearch("");
  };

  // =====================================================
  // RENDER
  // =====================================================

  return (
    <>
      {/* ================================================= */}
      {/* RESERVATION CARD */}
      {/* ================================================= */}

      <div
        dir="rtl"
        className="
          group
          rounded-2xl
          border border-gray-200
          bg-white
          p-4
          transition
          hover:border-gray-300
          hover:shadow-md
        "
      >
        {/* ================================================= */}
        {/* HEADER */}
        {/* ================================================= */}

        <div className="mb-4 flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <div
              className="
                flex h-11 w-11
                shrink-0
                items-center justify-center
                rounded-xl
                bg-gray-100
              "
            >
              <BedDouble
                size={22}
                className="text-gray-700"
              />
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="truncate text-base font-bold text-gray-900">
                  غرفة {room.number || "-"}
                </h3>

                {isFull && (
                  <span
                    className="
                      rounded-full
                      bg-red-50
                      px-2 py-1
                      text-[11px]
                      font-bold
                      text-red-600
                    "
                  >
                    ممتلئة
                  </span>
                )}
              </div>

              <p className="mt-1 text-xs text-gray-500">
                {reservation?.hotel?.name ||
                  "الفندق غير محدد"}
              </p>
            </div>
          </div>

          {/* ================================================= */}
          {/* ACTIONS */}
          {/* ================================================= */}

          <div className="flex shrink-0 items-center gap-1">
            {onEdit && (
              <button
                type="button"
                onClick={() =>
                  onEdit(reservation)
                }
                className="
                  flex h-9 w-9
                  items-center justify-center
                  rounded-lg
                  text-gray-500
                  transition
                  hover:bg-gray-100
                  hover:text-gray-900
                "
                title="تعديل"
              >
                <Pencil size={17} />
              </button>
            )}

            {onDelete && (
              <button
                type="button"
                onClick={() =>
                  onDelete(reservation)
                }
                className="
                  flex h-9 w-9
                  items-center justify-center
                  rounded-lg
                  text-gray-500
                  transition
                  hover:bg-red-50
                  hover:text-red-600
                "
                title="حذف"
              >
                <Trash2 size={17} />
              </button>
            )}
          </div>
        </div>

        {/* ================================================= */}
        {/* INFO */}
        {/* ================================================= */}

        <div className="mb-4 grid grid-cols-2 gap-2">
          <InfoItem
            label="النوع"
            value={room.type || "-"}
          />

          <InfoItem
            label="السعة"
            value={`${capacity} مسافرين`}
          />
        </div>

        {/* ================================================= */}
        {/* OCCUPANCY */}
        {/* ================================================= */}

        <div
          className="
            mb-4
            rounded-xl
            border border-gray-100
            bg-gray-50
            p-3
          "
        >
          <div className="mb-2 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Users
                size={17}
                className="text-gray-600"
              />

              <span className="text-sm font-semibold text-gray-700">
                الإشغال
              </span>
            </div>

            <span className="text-sm font-bold text-gray-900">
              {occupancy} / {capacity}
            </span>
          </div>

          <div className="h-2 overflow-hidden rounded-full bg-gray-200">
            <div
              className="
                h-full
                rounded-full
                bg-gray-800
                transition-all
              "
              style={{
                width: `${
                  capacity > 0
                    ? Math.min(
                        (occupancy / capacity) *
                          100,
                        100
                      )
                    : 0
                }%`,
              }}
            />
          </div>

          <div className="mt-2 text-xs text-gray-500">
            {remaining > 0
              ? `متبقي ${remaining} مقعد`
              : "لا توجد أماكن متبقية"}
          </div>
        </div>

        {/* ================================================= */}
        {/* CURRENT CUSTOMERS */}
        {/* ================================================= */}

        <div className="mb-4">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-sm font-bold text-gray-800">
              المسافرون
            </span>

            <span
              className="
                rounded-full
                bg-gray-100
                px-2.5 py-1
                text-xs
                font-bold
                text-gray-600
              "
            >
              {reservationCustomers.length}
            </span>
          </div>

          {reservationCustomers.length > 0 ? (
            <div className="space-y-2">
              {reservationCustomers.map(
                (customer) => (
                  <div
                    key={customer._id}
                    className="
                      flex
                      items-center
                      justify-between
                      gap-2
                      rounded-xl
                      border border-gray-100
                      bg-white
                      p-2.5
                    "
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <div
                        className="
                          flex h-8 w-8
                          shrink-0
                          items-center justify-center
                          rounded-lg
                          bg-gray-100
                        "
                      >
                        <UserRound
                          size={15}
                          className="text-gray-600"
                        />
                      </div>

                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-gray-800">
                          {getCustomerName(
                            customer
                          )}
                        </p>

                        {customer.confirmed && (
                          <p className="text-[10px] font-semibold text-green-600">
                            مؤكد
                          </p>
                        )}
                      </div>
                    </div>

                    {/* REMOVE CUSTOMER */}
                    {onEdit && (
                      <button
                        type="button"
                        onClick={() =>
                          removeCustomer(
                            customer
                          )
                        }
                        disabled={
                          removingCustomerId ===
                          customer._id
                        }
                        className="
                          flex h-8 w-8
                          shrink-0
                          items-center justify-center
                          rounded-lg
                          text-gray-400
                          transition
                          hover:bg-red-50
                          hover:text-red-600
                          disabled:opacity-50
                        "
                        title="إزالة من الحجز"
                      >
                        {removingCustomerId ===
                        customer._id ? (
                          <Loader2
                            size={15}
                            className="animate-spin"
                          />
                        ) : (
                          <UserMinus
                            size={15}
                          />
                        )}
                      </button>
                    )}
                  </div>
                )
              )}
            </div>
          ) : (
            <div
              className="
                rounded-xl
                border border-dashed
                border-gray-200
                bg-gray-50
                px-3 py-4
                text-center
              "
            >
              <UserRound
                size={20}
                className="
                  mx-auto
                  mb-1
                  text-gray-300
                "
              />

              <p className="text-xs text-gray-400">
                لا يوجد مسافرون في هذا الحجز
              </p>
            </div>
          )}
        </div>

        {/* ================================================= */}
        {/* ADD CUSTOMER */}
        {/* ================================================= */}

        {onEdit && (
          <button
            type="button"
            onClick={() =>
              setShowCustomers(true)
            }
            disabled={isFull}
            className="
              mb-3
              flex w-full
              items-center justify-center
              gap-2
              rounded-xl
              border border-gray-200
              bg-white
              px-4 py-2.5
              text-sm
              font-bold
              text-gray-700
              transition
              hover:border-gray-300
              hover:bg-gray-50
              disabled:cursor-not-allowed
              disabled:opacity-50
            "
          >
            <UserPlus size={17} />

            {isFull
              ? "الحجز ممتلئ"
              : "إضافة مسافر"}
          </button>
        )}

        {/* ================================================= */}
        {/* NOTE */}
        {/* ================================================= */}

        {room.note && (
          <div
            className="
              rounded-xl
              bg-gray-50
              px-3 py-2.5
              text-xs
              leading-5
              text-gray-500
            "
          >
            <span className="font-bold text-gray-700">
              ملاحظة:
            </span>{" "}
            {room.note}
          </div>
        )}
      </div>

      {/* =================================================== */}
      {/* CUSTOMER SELECT MODAL */}
      {/* =================================================== */}

      {showCustomers && onEdit && (
        <div
          dir="rtl"
          className="
            fixed inset-0
            z-[100]
            flex items-center justify-center
            bg-black/40
            p-4
          "
          onMouseDown={(event) => {
            if (
              event.target ===
              event.currentTarget
            ) {
              closeCustomers();
            }
          }}
        >
          <div
            className="
              flex
              max-h-[85vh]
              w-full
              max-w-xl
              flex-col
              overflow-hidden
              rounded-2xl
              bg-white
              shadow-2xl
            "
          >
            {/* ================================================= */}
            {/* HEADER */}
            {/* ================================================= */}

            <div
              className="
                flex items-center
                justify-between
                border-b border-gray-100
                px-5 py-4
              "
            >
              <div>
                <h2 className="text-lg font-bold text-gray-900">
                  إضافة مسافر
                </h2>

                <p className="mt-1 text-xs text-gray-500">
                  مسافرو الرحلة الحالية
                </p>
              </div>

              <button
                type="button"
                onClick={closeCustomers}
                disabled={
                  !!addingCustomerId ||
                  !!removingCustomerId
                }
                className="
                  flex h-9 w-9
                  items-center
                  justify-center
                  rounded-lg
                  text-gray-400
                  transition
                  hover:bg-gray-100
                  hover:text-gray-700
                  disabled:opacity-50
                "
              >
                <X size={19} />
              </button>
            </div>

            {/* ================================================= */}
            {/* SEARCH */}
            {/* ================================================= */}

            <div className="border-b border-gray-100 p-4">
              <div className="relative">
                <Search
                  size={17}
                  className="
                    absolute
                    right-3
                    top-1/2
                    -translate-y-1/2
                    text-gray-400
                  "
                />

                <input
                  type="text"
                  value={search}
                  onChange={(event) =>
                    setSearch(
                      event.target.value
                    )
                  }
                  placeholder="ابحث عن اسم المسافر..."
                  className="
                    w-full
                    rounded-xl
                    border border-gray-200
                    bg-gray-50
                    py-3
                    pl-4 pr-10
                    text-sm
                    outline-none
                    transition
                    focus:border-gray-400
                    focus:bg-white
                  "
                />
              </div>
            </div>

            {/* ================================================= */}
            {/* LIST */}
            {/* ================================================= */}

            <div
              className="
                min-h-0
                flex-1
                overflow-y-auto
                p-4
              "
            >
              {loadingCustomers ? (
                <div
                  className="
                    flex
                    flex-col
                    items-center
                    justify-center
                    py-12
                  "
                >
                  <Loader2
                    size={28}
                    className="
                      animate-spin
                      text-gray-400
                    "
                  />

                  <p className="mt-3 text-sm text-gray-500">
                    جاري تحميل المسافرين...
                  </p>
                </div>
              ) : filteredCustomers.length ===
                0 ? (
                <div className="py-12 text-center">
                  <UserRound
                    size={32}
                    className="
                      mx-auto
                      text-gray-300
                    "
                  />

                  <p
                    className="
                      mt-3
                      text-sm
                      font-semibold
                      text-gray-600
                    "
                  >
                    لا يوجد مسافرون
                  </p>

                  <p className="mt-1 text-xs text-gray-400">
                    لا توجد نتائج مطابقة للبحث
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  {filteredCustomers.map(
                    (customer) => {
                      const assignedReservationId =
                        getReservationId(
                          customer
                        );

                      const isAssignedToThis =
                        String(
                          assignedReservationId ||
                            ""
                        ) ===
                        String(
                          reservationId || ""
                        );

                      const isAssignedElsewhere =
                        !!assignedReservationId &&
                        !isAssignedToThis;

                      const isAdding =
                        addingCustomerId ===
                        customer._id;

                      const isRemoving =
                        removingCustomerId ===
                        customer._id;

                      const fullName =
                        getCustomerName(
                          customer
                        );

                      return (
                        <div
                          key={customer._id}
                          className={`
                            rounded-xl
                            border
                            p-3
                            transition

                            ${
                              isAssignedElsewhere
                                ? "border-gray-100 bg-gray-50 opacity-70"
                                : isAssignedToThis
                                  ? "border-green-200 bg-green-50/50"
                                  : "border-gray-200 bg-white hover:border-gray-300 hover:shadow-sm"
                            }
                          `}
                        >
                          <div
                            className="
                              flex
                              items-center
                              justify-between
                              gap-3
                            "
                          >
                            {/* ================================================= */}
                            {/* CUSTOMER */}
                            {/* ================================================= */}

                            <div
                              className="
                                flex
                                min-w-0
                                items-center
                                gap-3
                              "
                            >
                              <div
                                className={`
                                  flex
                                  h-10 w-10
                                  shrink-0
                                  items-center
                                  justify-center
                                  rounded-xl

                                  ${
                                    isAssignedToThis
                                      ? "bg-green-100 text-green-600"
                                      : "bg-gray-100 text-gray-600"
                                  }
                                `}
                              >
                                {isAssignedToThis ? (
                                  <Check
                                    size={18}
                                  />
                                ) : (
                                  <UserRound
                                    size={18}
                                  />
                                )}
                              </div>

                              <div className="min-w-0">
                                <p
                                  className="
                                    truncate
                                    text-sm
                                    font-bold
                                    text-gray-800
                                  "
                                >
                                  {fullName}
                                </p>

                                {/* FRENCH NAME */}

                                {customer.frFirstName ||
                                customer.frLastName ? (
                                  <p
                                    className="
                                      mt-1
                                      truncate
                                      text-[10px]
                                      text-gray-400
                                    "
                                  >
                                    {[
                                      customer.frFirstName,
                                      customer.frLastName,
                                    ]
                                      .filter(
                                        Boolean
                                      )
                                      .join(" ")}
                                  </p>
                                ) : null}

                                {/* ORIGINAL ROOM */}

                                {customer.roomId && (
                                  <p
                                    className="
                                      mt-1
                                      text-[10px]
                                      text-gray-400
                                    "
                                  >
                                    مسجل في غرفة
                                  </p>
                                )}
                              </div>
                            </div>

                            {/* ================================================= */}
                            {/* STATUS */}
                            {/* ================================================= */}

                            {isAssignedToThis ? (
                              <div
                                className="
                                  flex
                                  shrink-0
                                  items-center
                                  gap-2
                                "
                              >
                                <span
                                  className="
                                    rounded-lg
                                    bg-green-100
                                    px-3 py-2
                                    text-[11px]
                                    font-bold
                                    text-green-700
                                  "
                                >
                                  في هذا الحجز
                                </span>

                                {/* REMOVE FROM MODAL */}
                                {onEdit && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      removeCustomer(
                                        customer
                                      )
                                    }
                                    disabled={
                                      isRemoving
                                    }
                                    className="
                                      flex h-8 w-8
                                      items-center
                                      justify-center
                                      rounded-lg
                                      text-gray-400
                                      transition
                                      hover:bg-red-50
                                      hover:text-red-600
                                      disabled:opacity-50
                                    "
                                    title="إزالة"
                                  >
                                    {isRemoving ? (
                                      <Loader2
                                        size={14}
                                        className="animate-spin"
                                      />
                                    ) : (
                                      <UserMinus
                                        size={14}
                                      />
                                    )}
                                  </button>
                                )}
                              </div>
                            ) : isAssignedElsewhere ? (
                              <span
                                className="
                                  shrink-0
                                  rounded-lg
                                  bg-gray-100
                                  px-3 py-2
                                  text-[11px]
                                  font-bold
                                  text-gray-500
                                "
                              >
                                مرتبط بحجز آخر
                              </span>
                            ) : (
                              /* ADD CUSTOMER */
                              onEdit && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    addCustomer(
                                      customer
                                    )
                                  }
                                  disabled={
                                    isAdding ||
                                    isFull
                                  }
                                  className="
                                    flex
                                    shrink-0
                                    items-center
                                    gap-1.5
                                    rounded-lg
                                    bg-gray-900
                                    px-3 py-2
                                    text-xs
                                    font-bold
                                    text-white
                                    transition
                                    hover:bg-gray-800
                                    disabled:cursor-not-allowed
                                    disabled:opacity-50
                                  "
                                >
                                  {isAdding ? (
                                    <Loader2
                                      size={14}
                                      className="animate-spin"
                                    />
                                  ) : (
                                    <UserPlus
                                      size={14}
                                    />
                                  )}

                                  إضافة
                                </button>
                              )
                            )}
                          </div>
                        </div>
                      );
                    }
                  )}
                </div>
              )}
            </div>

            {/* ================================================= */}
            {/* FOOTER */}
            {/* ================================================= */}

            <div
              className="
                border-t border-gray-100
                bg-gray-50
                px-5 py-3
              "
            >
              <div
                className="
                  flex
                  items-center
                  justify-between
                  text-xs
                "
              >
                <span className="text-gray-500">
                  إشغال الغرفة
                </span>

                <span className="font-bold text-gray-800">
                  {occupancy} / {capacity}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

// =====================================================
// INFO ITEM
// =====================================================

function InfoItem({ label, value }) {
  return (
    <div
      className="
        rounded-xl
        border border-gray-100
        bg-gray-50
        px-3 py-2.5
      "
    >
      <p
        className="
          text-[11px]
          font-medium
          text-gray-400
        "
      >
        {label}
      </p>

      <p
        className="
          mt-1
          text-sm
          font-bold
          text-gray-800
        "
      >
        {value}
      </p>
    </div>
  );
}