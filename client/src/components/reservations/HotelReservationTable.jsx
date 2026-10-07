import { useEffect, useMemo, useState } from "react";

import {
  MapPin,
  Plus,
  ChevronDown,
  ChevronUp,
  BedDouble,
  Users,
  UserRound,
  Pencil,
  Trash2,
  UserPlus,
  UserMinus,
  Loader2,
  Search,
  StickyNote,
  Hotel,
  CircleCheck,
  CircleAlert,
} from "lucide-react";

import { swalConfirm, swalError } from "../../utils/swal";

import api from "../../api";

// =====================================================
// BRAND COLORS
// =====================================================

const ORANGE = "#D17146";
const BLUE = "#2E72A8";

// =====================================================
// PERMISSIONS
// =====================================================

const getCurrentPermissions = () => {
  try {
    const user = JSON.parse(
      localStorage.getItem("user") || "null",
    );

    return Array.isArray(user?.permissions)
      ? user.permissions
      : Array.isArray(user?.role?.permissions)
        ? user.role.permissions
        : [];
  } catch {
    return [];
  }
};

const permissions = getCurrentPermissions();

const hasPermission = (key) =>
  permissions.some((item) =>
    typeof item === "string"
      ? item === key
      : item?.key === key,
  );

const canCreateReservations = hasPermission(
  "reservations.create",
);

const canUpdateReservations = hasPermission(
  "reservations.update",
);

const canDeleteReservations = hasPermission(
  "reservations.delete",
);

// =====================================================
// HELPERS
// =====================================================

const getHotelFromData = (hotelData) =>
  hotelData?.hotel || hotelData || null;

const getHotelId = (hotel) =>
  hotel?._id || hotel?.id || null;

const getReservationHotelId = (reservation) =>
  reservation?.hotel?._id ||
  reservation?.hotelId?._id ||
  reservation?.hotelId ||
  null;

const getCustomerName = (customer) => {
  const arabicName = [
    customer?.arFirstName,
    customer?.arLastName,
  ]
    .filter(Boolean)
    .join(" ")
    .trim();

  if (arabicName) {
    return arabicName;
  }

  const firstArabic = [
    customer?.firstNameAr,
    customer?.lastNameAr,
  ]
    .filter(Boolean)
    .join(" ")
    .trim();

  if (firstArabic) {
    return firstArabic;
  }

  const frenchName = [
    customer?.frFirstName,
    customer?.frLastName,
  ]
    .filter(Boolean)
    .join(" ")
    .trim();

  if (frenchName) {
    return frenchName;
  }

  const normalName = [
    customer?.firstName,
    customer?.lastName,
  ]
    .filter(Boolean)
    .join(" ")
    .trim();

  return normalName || "معتمر بدون اسم";
};

const getReservationId = (customer) => {
  if (!customer?.reservationId) {
    return null;
  }

  if (
    typeof customer.reservationId ===
    "object"
  ) {
    return (
      customer.reservationId._id ||
      null
    );
  }

  return customer.reservationId;
};

// =====================================================
// COMPONENT
// =====================================================

export default function HotelReservationTable({
  hotelData,
  reservations = [],
  isLoading = false,
  isOpen = true,
  onToggle,
  onRefresh,
  onAddReservation,
  onEditReservation,
  onDeleteReservation,
  onReservationCustomersChange,
}) {
  const hotel = getHotelFromData(hotelData);

  const hotelId = getHotelId(hotel);

  const hotelName =
    hotel?.name || "فندق بدون اسم";

  const city =
    hotel?.city || "المدينة غير محددة";

  // =====================================================
  // RESERVATIONS FOR THIS HOTEL
  // =====================================================

  const hotelReservations = useMemo(() => {
    if (!hotelId) {
      return reservations;
    }

    return reservations.filter(
      (reservation) =>
        String(
          getReservationHotelId(
            reservation,
          ),
        ) === String(hotelId),
    );
  }, [reservations, hotelId]);

  // =====================================================
  // STATS
  // =====================================================

  const totalCapacity =
    hotelReservations.reduce(
      (sum, reservation) =>
        sum +
        Number(
          reservation?.room?.capacity ??
          reservation?.capacity ??
          0,
        ),
      0,
    );

  const totalOccupancy =
    hotelReservations.reduce(
      (sum, reservation) =>
        sum +
        Number(
          reservation?.occupancy ??
          reservation?.customers?.length ??
          0,
        ),
      0,
    );

  const totalRemaining = Math.max(
    totalCapacity - totalOccupancy,
    0,
  );

  const occupancyPercentage =
    totalCapacity > 0
      ? Math.min(
        Math.round(
          (totalOccupancy /
            totalCapacity) *
          100,
        ),
        100,
      )
      : 0;

  // =====================================================
  // EMPTY
  // =====================================================

  if (
    !isLoading &&
    hotelReservations.length === 0
  ) {
    return (
      <EmptyHotel
        hotel={hotel}
        onAddReservation={
          onAddReservation
        }
      />
    );
  }

  // =====================================================
  // UI
  // =====================================================

  return (
    <div className="overflow-hidden rounded-3xl border border-gray-200 bg-white shadow-sm">
      {/* HEADER */}

      <div
        className="relative overflow-hidden px-4 py-4 sm:px-5"
        style={{
          background: `linear-gradient(135deg, ${BLUE} 0%, ${BLUE} 70%, ${ORANGE} 100%)`,
        }}
      >
        <div className="absolute -left-10 -top-10 h-32 w-32 rounded-full bg-white/10" />

        <div className="absolute -bottom-16 right-20 h-40 w-40 rounded-full bg-white/5" />

        <div className="relative flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/15 text-white backdrop-blur-sm">
              <Hotel
                size={22}
                strokeWidth={2}
              />
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="truncate text-base font-extrabold text-white sm:text-lg">
                  {hotelName}
                </h2>

                <span className="rounded-full bg-white/15 px-2.5 py-1 text-xs font-bold text-white">
                  {hotelReservations.length} غرفة
                </span>
              </div>

              <div className="mt-1 flex items-center gap-1.5 text-xs text-white/75">
                <MapPin size={13} />

                <span>{city}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <HotelStat
              icon={BedDouble}
              label="الغرف"
              value={
                hotelReservations.length
              }
            />

            <HotelStat
              icon={Users}
              label="الإشغال"
              value={totalOccupancy}
            />

            <HotelStat
              icon={CircleCheck}
              label="المتبقي"
              value={totalRemaining}
            />

            <button
              type="button"
              onClick={onToggle}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/15 text-white transition hover:bg-white/25"
            >
              {isOpen ? (
                <ChevronUp size={18} />
              ) : (
                <ChevronDown size={18} />
              )}
            </button>
          </div>
        </div>

        {/* PROGRESS */}

        <div className="relative mt-4">
          <div className="mb-1.5 flex items-center justify-between text-xs font-bold text-white/75">
            <span>نسبة الإشغال</span>

            <span>
              {occupancyPercentage}%
            </span>
          </div>

          <div className="h-1.5 overflow-hidden rounded-full bg-white/15">
            <div
              className="h-full rounded-full bg-white transition-all"
              style={{
                width: `${occupancyPercentage}%`,
              }}
            />
          </div>
        </div>
      </div>

      {/* BODY */}

      {isOpen && (
        <div className="p-3 sm:p-4">
          {/* TOOLBAR */}

          <div className="mb-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-extrabold text-gray-800">
                الغرف المحجوزة
              </p>

              <p className="mt-0.5 text-xs text-gray-400">
                إدارة الغرف والمعتمرين داخل الفندق
              </p>
            </div>

            {onAddReservation &&
              canCreateReservations && (
                <button
                  type="button"
                  onClick={
                    onAddReservation
                  }
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold text-white transition hover:-translate-y-0.5"
                  style={{
                    backgroundColor: ORANGE,
                  }}
                >
                  <Plus size={14} />
                  إضافة حجز
                </button>
              )}
          </div>

          {/* TABLE */}

          <div className="overflow-x-auto rounded-2xl border border-gray-200">
            <table className="w-full min-w-[1100px] border-collapse">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50">
                  <th className="px-3 py-3 text-right text-xs font-extrabold text-gray-500">
                    #
                  </th>

                  <th className="px-3 py-3 text-right text-xs font-extrabold text-gray-500">
                    الغرفة
                  </th>

                  <th className="px-3 py-3 text-right text-xs font-extrabold text-gray-500">
                    النوع
                  </th>

                  <th className="px-3 py-3 text-center text-xs font-extrabold text-gray-500">
                    السعة
                  </th>

                  <th className="px-3 py-3 text-center text-xs font-extrabold text-gray-500">
                    الإشغال
                  </th>

                  <th className="px-3 py-3 text-right text-xs font-extrabold text-gray-500">
                    المعتمرون
                  </th>

                  <th className="px-3 py-3 text-right text-xs font-extrabold text-gray-500">
                    الملاحظة
                  </th>

                  <th className="px-3 py-3 text-center text-xs font-extrabold text-gray-500">
                    الإجراءات
                  </th>
                </tr>
              </thead>

              <tbody>
                {hotelReservations.map(
                  (
                    reservation,
                    index,
                  ) => (
                    <ReservationTableRow
                      key={
                        reservation?._id ||
                        `${hotelId}-${index}`
                      }
                      reservation={
                        reservation
                      }
                      index={index}
                      onEdit={
                        onEditReservation
                      }
                      onDelete={
                        onDeleteReservation
                      }
                      onRefresh={
                        onRefresh
                      }
                      onReservationCustomersChange={
                        onReservationCustomersChange
                      }
                    />
                  ),
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

// =====================================================
// HOTEL STAT
// =====================================================

function HotelStat({
  icon: Icon,
  label,
  value,
}) {
  return (
    <div className="hidden min-w-[68px] rounded-xl bg-white/10 px-2.5 py-2 text-center sm:block">
      <Icon
        size={14}
        className="mx-auto text-white/70"
      />

      <p className="mt-1 text-xs font-semibold text-white/65">
        {label}
      </p>

      <p className="mt-0.5 text-sm font-extrabold text-white">
        {value}
      </p>
    </div>
  );
}

// =====================================================
// RESERVATION ROW
// =====================================================

function ReservationTableRow({
  reservation,
  index,
  onEdit,
  onDelete,
  onRefresh,
  onReservationCustomersChange,
}) {
  const [expanded, setExpanded] =
    useState(false);

  const reservationId =
    reservation?._id;

  const capacity = Number(
    reservation?.room?.capacity ??
    reservation?.capacity ??
    0,
  );

  const customers = Array.isArray(
    reservation?.customers,
  )
    ? reservation.customers
    : [];

  const occupancy = Number(
    reservation?.occupancy ??
    customers.length ??
    0,
  );

  const remaining = Math.max(
    capacity - occupancy,
    0,
  );

  const percentage =
    capacity > 0
      ? Math.min(
        Math.round(
          (occupancy / capacity) *
          100,
        ),
        100,
      )
      : 0;

  const roomNumber =
    reservation?.room?.number ??
    reservation?.number ??
    "-";

  const roomType =
    reservation?.room?.type ??
    reservation?.type ??
    "غير محدد";

  const note =
    reservation?.room?.note ??
    reservation?.note ??
    "";

  const isFull =
    capacity > 0 &&
    occupancy >= capacity;

  const isAlmostFull =
    capacity > 0 &&
    occupancy < capacity &&
    occupancy >= capacity - 1;

  return (
    <>
      <tr className="border-b border-gray-100 bg-white transition hover:bg-gray-50/70">
        {/* INDEX */}

        <td className="px-3 py-3">
          <div
            className="flex h-8 w-8 items-center justify-center rounded-lg text-xs font-extrabold"
            style={{
              backgroundColor: `${BLUE}10`,
              color: BLUE,
            }}
          >
            {index + 1}
          </div>
        </td>

        {/* ROOM */}

        <td className="px-3 py-3">
          <div className="flex items-center gap-2.5">
            <div
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
              style={{
                backgroundColor: `${ORANGE}12`,
                color: ORANGE,
              }}
            >
              <BedDouble size={16} />
            </div>

            <div>
              <p className="text-sm font-extrabold text-gray-800">
                {roomNumber}
              </p>

              <p className="mt-0.5 text-xs text-gray-400">
                حجز #
                {String(
                  reservationId || "",
                ).slice(-6)}
              </p>
            </div>
          </div>
        </td>

        {/* TYPE */}

        <td className="px-3 py-3">
          <span
            className="inline-flex rounded-full px-2.5 py-1 text-xs font-bold"
            style={{
              backgroundColor: `${BLUE}10`,
              color: BLUE,
            }}
          >
            {roomType}
          </span>
        </td>

        {/* CAPACITY */}

        <td className="px-3 py-3 text-center">
          <div className="inline-flex items-center gap-1.5 text-sm font-bold text-gray-700">
            <Users
              size={14}
              className="text-gray-400"
            />

            {capacity}
          </div>
        </td>

        {/* OCCUPANCY */}

        <td className="px-3 py-3">
          <div className="min-w-[115px]">
            <div className="mb-1 flex items-center justify-between">
              <span className="text-xs font-bold text-gray-500">
                {occupancy}/{capacity}
              </span>

              <span
                className="text-xs font-bold"
                style={{
                  color: isFull
                    ? "#DC2626"
                    : isAlmostFull
                      ? ORANGE
                      : BLUE,
                }}
              >
                {percentage}%
              </span>
            </div>

            <div className="h-1.5 overflow-hidden rounded-full bg-gray-100">
              <div
                className="h-full rounded-full transition-all"
                style={{
                  width: `${percentage}%`,
                  backgroundColor: isFull
                    ? "#DC2626"
                    : isAlmostFull
                      ? ORANGE
                      : BLUE,
                }}
              />
            </div>

            <p className="mt-1 text-xs text-gray-400">
              {remaining} متبقي
            </p>
          </div>
        </td>

        {/* CUSTOMERS */}

        <td className="px-3 py-3">
          <div className="flex items-center gap-2">
            <div className="flex -space-x-2 space-x-reverse">
              {customers
                .slice(0, 4)
                .map(
                  (
                    customer,
                    customerIndex,
                  ) => (
                    <div
                      key={
                        customer?._id ||
                        customerIndex
                      }
                      title={getCustomerName(
                        customer,
                      )}
                      className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-white bg-gray-100 text-gray-500"
                    >
                      <UserRound size={13} />
                    </div>
                  ),
                )}

              {customers.length >
                4 && (
                  <div
                    className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-white text-xs font-extrabold text-white"
                    style={{
                      backgroundColor:
                        BLUE,
                    }}
                  >
                    +
                    {customers.length -
                      4}
                  </div>
                )}
            </div>

            <span className="text-sm font-bold text-gray-500">
              {customers.length} معتمر
            </span>
          </div>
        </td>

        {/* NOTE */}

        <td className="max-w-[180px] px-3 py-3">
          {note ? (
            <div className="flex items-start gap-1.5 text-xs leading-5 text-gray-500">
              <StickyNote
                size={13}
                className="mt-0.5 shrink-0 text-gray-400"
              />

              <span className="line-clamp-2">
                {note}
              </span>
            </div>
          ) : (
            <span className="text-xs text-gray-300">
              —
            </span>
          )}
        </td>

        {/* ACTIONS */}

        <td className="px-3 py-3">
          <div className="flex items-center justify-center gap-1.5">
            {onEdit &&
              canUpdateReservations && (
                <button
                  type="button"
                  onClick={() =>
                    onEdit(
                      reservation,
                    )
                  }
                  title="تعديل"
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-400 transition hover:bg-blue-50 hover:text-[#2E72A8]"
                >
                  <Pencil size={14} />
                </button>
              )}

            {onDelete &&
              canDeleteReservations && (
                <button
                  type="button"
                  onClick={() =>
                    onDelete(
                      reservation,
                    )
                  }
                  title="حذف"
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-400 transition hover:bg-red-50 hover:text-red-600"
                >
                  <Trash2 size={14} />
                </button>
              )}

            <button
              type="button"
              onClick={() =>
                setExpanded(
                  (previous) =>
                    !previous,
                )
              }
              title={
                expanded
                  ? "إخفاء المعتمرين"
                  : "عرض المعتمرين"
              }
              className="flex h-8 w-8 items-center justify-center rounded-lg transition"
              style={{
                backgroundColor: `${BLUE}10`,
                color: BLUE,
              }}
            >
              {expanded ? (
                <ChevronUp size={15} />
              ) : (
                <ChevronDown size={15} />
              )}
            </button>
          </div>
        </td>
      </tr>

      {/* CUSTOMERS */}

      {expanded && (
        <tr>
          <td
            colSpan={8}
            className="border-b border-gray-200 bg-gray-50/70 p-0"
          >
            <ReservationCustomers
              reservation={
                reservation
              }
              onReservationCustomersChange={
                onReservationCustomersChange
              }
            />
          </td>
        </tr>
      )}
    </>
  );
}

// =====================================================
// RESERVATION CUSTOMERS
// =====================================================

function ReservationCustomers({
  reservation,
  onReservationCustomersChange,
}) {
  const [customers, setCustomers] =
    useState([]);

  const [search, setSearch] =
    useState("");

  const [isLoading, setIsLoading] =
    useState(true);

  const [savingCustomerId, setSavingCustomerId] =
    useState(null);

  const reservationId =
    reservation?._id;

  const tripId =
    typeof reservation?.tripId ===
      "object"
      ? reservation?.tripId?._id
      : reservation?.tripId;

  // =====================================================
  // LOAD CUSTOMERS
  // =====================================================

  const loadCustomers = async () => {
    if (!tripId) {
      setCustomers([]);
      setIsLoading(false);

      onReservationCustomersChange?.(
        reservationId,
        [],
      );

      return;
    }

    try {
      setIsLoading(true);

      const response = await api.get(
        `/reservations/trip/${tripId}/customers`,
      );

      const data = Array.isArray(
        response.data,
      )
        ? response.data
        : [];

      setCustomers(data);

      // =================================================
      // GET CURRENT CUSTOMERS FOR THIS RESERVATION
      // =================================================

      const reservationCustomers =
        data.filter((customer) => {
          const customerReservationId =
            getReservationId(
              customer,
            );

          return (
            customerReservationId &&
            String(
              customerReservationId,
            ) === String(reservationId)
          );
        });

      // =================================================
      // UPDATE PARENT RESERVATION LOCALLY
      // =================================================

      onReservationCustomersChange?.(
        reservationId,
        reservationCustomers,
      );
    } catch (error) {
      console.error(
        "LOAD RESERVATION CUSTOMERS ERROR:",
        error.response?.data ||
        error.message,
      );

      setCustomers([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadCustomers();
  }, [tripId]);

  // =====================================================
  // CURRENT CUSTOMERS
  // =====================================================

  const currentCustomers =
    useMemo(() => {
      const fromApi = customers.filter(
        (customer) => {
          const customerReservationId =
            getReservationId(
              customer,
            );

          return (
            customerReservationId &&
            String(
              customerReservationId,
            ) ===
            String(reservationId)
          );
        },
      );

      if (
        fromApi.length === 0 &&
        Array.isArray(
          reservation?.customers,
        )
      ) {
        return reservation.customers;
      }

      return fromApi;
    }, [
      customers,
      reservation,
      reservationId,
    ]);

  // =====================================================
  // SEARCH
  // =====================================================

  const filteredCustomers =
    useMemo(() => {
      const value = search
        .trim()
        .toLowerCase();

      if (!value) {
        return customers;
      }

      return customers.filter(
        (customer) => {
          const text = [
            customer?.firstName,
            customer?.lastName,
            customer?.firstNameFr,
            customer?.lastNameFr,
            customer?.firstNameAr,
            customer?.lastNameAr,
            customer?.firstNameArabic,
            customer?.lastNameArabic,
            customer?.arFirstName,
            customer?.arLastName,
            customer?.frFirstName,
            customer?.frLastName,
          ]
            .filter(Boolean)
            .join(" ")
            .toLowerCase();

          return text.includes(value);
        },
      );
    }, [customers, search]);

  // =====================================================
  // ASSIGN CUSTOMER
  // =====================================================

  const assignCustomer = async (
    customer,
  ) => {
    const customerId =
      customer?._id;

    if (
      !reservationId ||
      !customerId ||
      savingCustomerId
    ) {
      return;
    }

    try {
      setSavingCustomerId(
        String(customerId),
      );

      await api.post(
        `/reservations/${reservationId}/customers`,
        {
          customerId,
        },
      );

      // Reload customer data.
      // Parent reservation is updated locally.
      await loadCustomers();
    } catch (error) {
      console.error(
        "ASSIGN CUSTOMER ERROR:",
        error.response?.data ||
        error.message,
      );

      await swalError(
        "تعذر إضافة المعتمر",
        error.response?.data?.message ||
        "حدث خطأ أثناء إضافة المعتمر إلى الغرفة."
      );
    } finally {
      setSavingCustomerId(null);
    }
  };

  // =====================================================
  // REMOVE CUSTOMER
  // =====================================================

  const removeCustomer = async (
    customer,
  ) => {
    const customerId =
      customer?._id;

    if (
      !reservationId ||
      !customerId ||
      savingCustomerId
    ) {
      return;
    }

    const result =
      await swalConfirm(
        "إزالة المعتمر؟",
        `سيتم إزالة ${getCustomerName(customer)} من هذه الغرفة.`
      );

    if (!result.isConfirmed) {
      return;
    }

    try {
      setSavingCustomerId(
        String(customerId),
      );

      await api.delete(
        `/reservations/${reservationId}/customers/${customerId}`,
      );

      // Reload customer data.
      // Parent reservation is updated locally.
      await loadCustomers();
    } catch (error) {
      console.error(
        "REMOVE CUSTOMER ERROR:",
        error.response?.data ||
        error.message,
      );

      await swalError(
        "تعذر إزالة المعتمر",
        error.response?.data?.message ||
        "حدث خطأ أثناء إزالة المعتمر."
      );
    } finally {
      setSavingCustomerId(null);
    }
  };

  // =====================================================
  // LOADING
  // =====================================================

  if (isLoading) {
    return (
      <div className="flex items-center justify-center px-5 py-8">
        <Loader2
          size={20}
          className="animate-spin"
          style={{
            color: BLUE,
          }}
        />

        <span className="mr-2 text-sm font-bold text-gray-400">
          جاري تحميل المعتمرين...
        </span>
      </div>
    );
  }

  // =====================================================
  // UI
  // =====================================================

  return (
    <div className="p-4 sm:p-5">
      {/* HEADER */}

      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <div
              className="flex h-9 w-9 items-center justify-center rounded-xl"
              style={{
                backgroundColor: `${BLUE}12`,
                color: BLUE,
              }}
            >
              <Users size={16} />
            </div>

            <div>
              <p className="text-sm font-extrabold text-gray-800">
                معتمرو الغرفة
              </p>

              <p className="text-xs text-gray-400">
                أضف أو أزل المعتمرين من هذه الغرفة
              </p>
            </div>
          </div>
        </div>

        <div className="relative w-full lg:max-w-xs">
          <Search
            size={15}
            className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
          />

          <input
            value={search}
            onChange={(event) =>
              setSearch(
                event.target.value,
              )
            }
            placeholder="البحث عن معتمر..."
            className="h-10 w-full rounded-xl border border-gray-200 bg-white pr-9 pl-3 text-sm outline-none transition focus:border-blue-300 focus:ring-2 focus:ring-blue-100"
          />
        </div>
      </div>

      {/* CURRENT CUSTOMERS */}

      <div className="mb-5">
        <div className="mb-2 flex items-center justify-between">
          <p className="text-sm font-extrabold text-gray-600">
            الموجودون في الغرفة
          </p>

          <span
            className="rounded-full px-2.5 py-1 text-xs font-bold"
            style={{
              backgroundColor: `${BLUE}10`,
              color: BLUE,
            }}
          >
            {currentCustomers.length} معتمر
          </span>
        </div>

        {currentCustomers.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-gray-200 bg-white px-4 py-5 text-center">
            <UserRound
              size={22}
              className="mx-auto text-gray-300"
            />

            <p className="mt-2 text-sm font-bold text-gray-400">
              لا يوجد معتمرون في هذه الغرفة
            </p>
          </div>
        ) : (
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {currentCustomers.map(
              (customer) => {
                const customerId =
                  customer?._id;

                const isSaving =
                  String(
                    savingCustomerId,
                  ) ===
                  String(customerId);

                return (
                  <div
                    key={customerId}
                    className="flex items-center gap-2.5 rounded-2xl border border-gray-200 bg-white p-3"
                  >
                    <div
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-white"
                      style={{
                        backgroundColor:
                          BLUE,
                      }}
                    >
                      <UserRound
                        size={15}
                      />
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-extrabold text-gray-800">
                        {getCustomerName(
                          customer,
                        )}
                      </p>

                      <p className="mt-0.5 text-xs text-gray-400">
                        في هذه الغرفة
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        removeCustomer(
                          customer,
                        )
                      }
                      disabled={
                        !!savingCustomerId
                      }
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-gray-400 transition hover:bg-red-50 hover:text-red-600 disabled:opacity-40"
                      title="إزالة"
                    >
                      {isSaving ? (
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
                  </div>
                );
              },
            )}
          </div>
        )}
      </div>

      {/* AVAILABLE CUSTOMERS */}

      <div>
        <div className="mb-2 flex items-center justify-between">
          <p className="text-sm font-extrabold text-gray-600">
            إضافة معتمر
          </p>

          <span className="text-xs text-gray-400">
            اضغط على المعتمر لإضافته
          </span>
        </div>

        <div className="max-h-[330px] overflow-y-auto rounded-2xl border border-gray-200 bg-white">
          {filteredCustomers.length === 0 ? (
            <div className="px-5 py-8 text-center">
              <Search
                size={21}
                className="mx-auto text-gray-300"
              />

              <p className="mt-2 text-sm font-bold text-gray-400">
                لا توجد نتائج
              </p>
            </div>
          ) : (
            <div className="divide-y divide-gray-100">
              {filteredCustomers.map(
                (customer) => {
                  const customerId =
                    customer?._id;

                  const customerReservationId =
                    getReservationId(
                      customer,
                    );

                  const isCurrent =
                    currentCustomers.some(
                      (item) =>
                        String(
                          item?._id,
                        ) ===
                        String(
                          customerId,
                        ),
                    );

                  const assignedElsewhere =
                    !!customerReservationId &&
                    String(
                      customerReservationId,
                    ) !==
                    String(
                      reservationId,
                    );

                  const isSaving =
                    String(
                      savingCustomerId,
                    ) ===
                    String(customerId);

                  return (
                    <div
                      key={customerId}
                      className="flex items-center gap-3 px-3 py-2.5 transition hover:bg-gray-50"
                    >
                      <div
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
                        style={{
                          backgroundColor:
                            isCurrent
                              ? `${BLUE}12`
                              : `${ORANGE}12`,
                          color:
                            isCurrent
                              ? BLUE
                              : ORANGE,
                        }}
                      >
                        <UserRound
                          size={15}
                        />
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-extrabold text-gray-800">
                          {getCustomerName(
                            customer,
                          )}
                        </p>

                        <div className="mt-0.5">
                          {isCurrent ? (
                            <span className="text-xs font-bold text-emerald-600">
                              في هذه الغرفة
                            </span>
                          ) : assignedElsewhere ? (
                            <span className="inline-flex items-center gap-1 text-xs font-bold text-orange-500">
                              <CircleAlert
                                size={11}
                              />
                              مرتبط بحجز آخر
                            </span>
                          ) : (
                            <span className="text-xs font-bold text-gray-400">
                              متاح للإضافة
                            </span>
                          )}
                        </div>
                      </div>

                      {!isCurrent &&
                        !assignedElsewhere && (
                          <button
                            type="button"
                            onClick={() =>
                              assignCustomer(
                                customer,
                              )
                            }
                            disabled={
                              !!savingCustomerId
                            }
                            className="flex h-8 shrink-0 items-center gap-1.5 rounded-lg px-2.5 text-xs font-bold text-white transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-40"
                            style={{
                              backgroundColor:
                                BLUE,
                            }}
                          >
                            {isSaving ? (
                              <Loader2
                                size={13}
                                className="animate-spin"
                              />
                            ) : (
                              <UserPlus
                                size={13}
                              />
                            )}

                            إضافة
                          </button>
                        )}

                      {isCurrent && (
                        <span className="flex h-8 items-center gap-1 rounded-lg bg-emerald-50 px-2.5 text-xs font-bold text-emerald-600">
                          <CircleCheck
                            size={13}
                          />
                          مضاف
                        </span>
                      )}

                      {assignedElsewhere && (
                        <span className="flex h-8 items-center rounded-lg bg-gray-100 px-2.5 text-xs font-bold text-gray-400">
                          مرتبط
                        </span>
                      )}
                    </div>
                  );
                },
              )}
            </div>
          )}
        </div>
      </div>

      {/* UX MESSAGE */}

      <div
        className="mt-3 flex items-center gap-2 rounded-xl px-3 py-2.5"
        style={{
          backgroundColor: `${BLUE}08`,
        }}
      >
        <CircleCheck
          size={14}
          style={{
            color: BLUE,
          }}
        />

        <p className="text-xs font-semibold text-gray-500">
          بعد إضافة المعتمر ستبقى هذه الغرفة مفتوحة ويمكنك إضافة معتمر آخر مباشرة.
        </p>
      </div>
    </div>
  );
}

// =====================================================
// EMPTY HOTEL
// =====================================================

function EmptyHotel({
  hotel,
  onAddReservation,
}) {
  return (
    <div className="overflow-hidden rounded-3xl border border-gray-200 bg-white shadow-sm">
      <div
        className="px-5 py-4"
        style={{
          background: `linear-gradient(135deg, ${BLUE}, ${ORANGE})`,
        }}
      >
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/15 text-white">
            <Hotel size={20} />
          </div>

          <div>
            <h2 className="text-base font-extrabold text-white">
              {hotel?.name ||
                "فندق بدون اسم"}
            </h2>

            <div className="mt-1 flex items-center gap-1 text-xs text-white/70">
              <MapPin size={12} />

              {hotel?.city ||
                "المدينة غير محددة"}
            </div>
          </div>
        </div>
      </div>

      <div className="px-5 py-10 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gray-100 text-gray-400">
          <BedDouble size={24} />
        </div>

        <h3 className="mt-4 text-base font-extrabold text-gray-800">
          لا توجد غرف محجوزة
        </h3>

        <p className="mt-1 text-sm text-gray-400">
          أضف أول غرفة محجوزة لهذا الفندق.
        </p>

        {onAddReservation &&
          canCreateReservations && (
            <button
              type="button"
              onClick={
                onAddReservation
              }
              className="mt-4 inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold text-white"
              style={{
                backgroundColor:
                  ORANGE,
              }}
            >
              <Plus size={14} />
              إضافة أول حجز
            </button>
          )}
      </div>
    </div>
  );
}