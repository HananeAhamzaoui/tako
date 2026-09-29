import { useEffect, useMemo, useState } from "react";

import {
  Building2,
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

import Swal from "sweetalert2";

import api from "../../api";

// =====================================================
// PERMISSIONS
// =====================================================

const user = (() => {
  try {
    return JSON.parse(localStorage.getItem("user") || "null");
  } catch {
    return null;
  }
})();

const permissions = Array.isArray(user?.permissions)
  ? user.permissions
  : Array.isArray(user?.role?.permissions)
    ? user.role.permissions
    : [];

const hasPermission = (key) =>
  permissions.some((item) =>
    typeof item === "string" ? item === key : item?.key === key,
  );

const canCreateReservations = hasPermission("reservations.create");
const canUpdateReservations = hasPermission("reservations.update");
const canDeleteReservations = hasPermission("reservations.delete");

// =====================================================
// HOTEL COLORS
// =====================================================

const HOTEL_COLORS = [
  {
    name: "blue",

    container: "bg-blue-50/40 dark:bg-blue-950/10",

    header: "bg-gradient-to-r from-blue-600 via-blue-500 to-cyan-500",

    icon: "bg-blue-600 text-white",

    iconSoft:
      "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300",

    badge: "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300",

    text: "text-blue-600 dark:text-blue-400",

    border: "border-blue-200 dark:border-blue-900/50",

    borderStrong: "border-blue-400 dark:border-blue-700",

    row: "hover:bg-blue-50/70 dark:hover:bg-blue-950/20",

    expanded: "bg-blue-50/50 dark:bg-blue-950/10",

    progressTrack: "bg-blue-100 dark:bg-blue-950/50",

    progress: "bg-gradient-to-r from-blue-500 to-cyan-500",

    button: "bg-blue-600 hover:bg-blue-700 text-white",

    buttonSoft:
      "bg-blue-50 hover:bg-blue-100 text-blue-700 dark:bg-blue-950/30 dark:hover:bg-blue-900/40 dark:text-blue-300",

    input: "focus:border-blue-400 focus:ring-blue-500/20",

    shadow: "shadow-blue-100/60 dark:shadow-blue-950/30",
  },

  {
    name: "green",

    container: "bg-emerald-50/40 dark:bg-emerald-950/10",

    header: "bg-gradient-to-r from-emerald-600 via-green-500 to-teal-500",

    icon: "bg-emerald-600 text-white",

    iconSoft:
      "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300",

    badge:
      "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300",

    text: "text-emerald-600 dark:text-emerald-400",

    border: "border-emerald-200 dark:border-emerald-900/50",

    borderStrong: "border-emerald-400 dark:border-emerald-700",

    row: "hover:bg-emerald-50/70 dark:hover:bg-emerald-950/20",

    expanded: "bg-emerald-50/50 dark:bg-emerald-950/10",

    progressTrack: "bg-emerald-100 dark:bg-emerald-950/50",

    progress: "bg-gradient-to-r from-emerald-500 to-teal-500",

    button: "bg-emerald-600 hover:bg-emerald-700 text-white",

    buttonSoft:
      "bg-emerald-50 hover:bg-emerald-100 text-emerald-700 dark:bg-emerald-950/30 dark:hover:bg-emerald-900/40 dark:text-emerald-300",

    input: "focus:border-emerald-400 focus:ring-emerald-500/20",

    shadow: "shadow-emerald-100/60 dark:shadow-emerald-950/30",
  },

  {
    name: "violet",

    container: "bg-violet-50/40 dark:bg-violet-950/10",

    header: "bg-gradient-to-r from-violet-600 via-purple-500 to-fuchsia-500",

    icon: "bg-violet-600 text-white",

    iconSoft:
      "bg-violet-100 text-violet-700 dark:bg-violet-900/40 dark:text-violet-300",

    badge:
      "bg-violet-100 text-violet-700 dark:bg-violet-900/40 dark:text-violet-300",

    text: "text-violet-600 dark:text-violet-400",

    border: "border-violet-200 dark:border-violet-900/50",

    borderStrong: "border-violet-400 dark:border-violet-700",

    row: "hover:bg-violet-50/70 dark:hover:bg-violet-950/20",

    expanded: "bg-violet-50/50 dark:bg-violet-950/10",

    progressTrack: "bg-violet-100 dark:bg-violet-950/50",

    progress: "bg-gradient-to-r from-violet-500 to-fuchsia-500",

    button: "bg-violet-600 hover:bg-violet-700 text-white",

    buttonSoft:
      "bg-violet-50 hover:bg-violet-100 text-violet-700 dark:bg-violet-950/30 dark:hover:bg-violet-900/40 dark:text-violet-300",

    input: "focus:border-violet-400 focus:ring-violet-500/20",

    shadow: "shadow-violet-100/60 dark:shadow-violet-950/30",
  },

  {
    name: "orange",

    container: "bg-orange-50/40 dark:bg-orange-950/10",

    header: "bg-gradient-to-r from-orange-600 via-orange-500 to-amber-500",

    icon: "bg-orange-600 text-white",

    iconSoft:
      "bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-300",

    badge:
      "bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-300",

    text: "text-orange-600 dark:text-orange-400",

    border: "border-orange-200 dark:border-orange-900/50",

    borderStrong: "border-orange-400 dark:border-orange-700",

    row: "hover:bg-orange-50/70 dark:hover:bg-orange-950/20",

    expanded: "bg-orange-50/50 dark:bg-orange-950/10",

    progressTrack: "bg-orange-100 dark:bg-orange-950/50",

    progress: "bg-gradient-to-r from-orange-500 to-amber-500",

    button: "bg-orange-600 hover:bg-orange-700 text-white",

    buttonSoft:
      "bg-orange-50 hover:bg-orange-100 text-orange-700 dark:bg-orange-950/30 dark:hover:bg-orange-900/40 dark:text-orange-300",

    input: "focus:border-orange-400 focus:ring-orange-500/20",

    shadow: "shadow-orange-100/60 dark:shadow-orange-950/30",
  },

  {
    name: "rose",

    container: "bg-rose-50/40 dark:bg-rose-950/10",

    header: "bg-gradient-to-r from-rose-600 via-pink-500 to-fuchsia-500",

    icon: "bg-rose-600 text-white",

    iconSoft:
      "bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300",

    badge: "bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300",

    text: "text-rose-600 dark:text-rose-400",

    border: "border-rose-200 dark:border-rose-900/50",

    borderStrong: "border-rose-400 dark:border-rose-700",

    row: "hover:bg-rose-50/70 dark:hover:bg-rose-950/20",

    expanded: "bg-rose-50/50 dark:bg-rose-950/10",

    progressTrack: "bg-rose-100 dark:bg-rose-950/50",

    progress: "bg-gradient-to-r from-rose-500 to-pink-500",

    button: "bg-rose-600 hover:bg-rose-700 text-white",

    buttonSoft:
      "bg-rose-50 hover:bg-rose-100 text-rose-700 dark:bg-rose-950/30 dark:hover:bg-rose-900/40 dark:text-rose-300",

    input: "focus:border-rose-400 focus:ring-rose-500/20",

    shadow: "shadow-rose-100/60 dark:shadow-rose-950/30",
  },

  {
    name: "amber",

    container: "bg-amber-50/40 dark:bg-amber-950/10",

    header: "bg-gradient-to-r from-amber-600 via-yellow-500 to-orange-500",

    icon: "bg-amber-600 text-white",

    iconSoft:
      "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300",

    badge:
      "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300",

    text: "text-amber-600 dark:text-amber-400",

    border: "border-amber-200 dark:border-amber-900/50",

    borderStrong: "border-amber-400 dark:border-amber-700",

    row: "hover:bg-amber-50/70 dark:hover:bg-amber-950/20",

    expanded: "bg-amber-50/50 dark:bg-amber-950/10",

    progressTrack: "bg-amber-100 dark:bg-amber-950/50",

    progress: "bg-gradient-to-r from-amber-500 to-orange-500",

    button: "bg-amber-600 hover:bg-amber-700 text-white",

    buttonSoft:
      "bg-amber-50 hover:bg-amber-100 text-amber-700 dark:bg-amber-950/30 dark:hover:bg-amber-900/40 dark:text-amber-300",

    input: "focus:border-amber-400 focus:ring-amber-500/20",

    shadow: "shadow-amber-100/60 dark:shadow-amber-950/30",
  },

  {
    name: "cyan",

    container: "bg-cyan-50/40 dark:bg-cyan-950/10",

    header: "bg-gradient-to-r from-cyan-600 via-sky-500 to-blue-500",

    icon: "bg-cyan-600 text-white",

    iconSoft:
      "bg-cyan-100 text-cyan-700 dark:bg-cyan-900/40 dark:text-cyan-300",

    badge: "bg-cyan-100 text-cyan-700 dark:bg-cyan-900/40 dark:text-cyan-300",

    text: "text-cyan-600 dark:text-cyan-400",

    border: "border-cyan-200 dark:border-cyan-900/50",

    borderStrong: "border-cyan-400 dark:border-cyan-700",

    row: "hover:bg-cyan-50/70 dark:hover:bg-cyan-950/20",

    expanded: "bg-cyan-50/50 dark:bg-cyan-950/10",

    progressTrack: "bg-cyan-100 dark:bg-cyan-950/50",

    progress: "bg-gradient-to-r from-cyan-500 to-blue-500",

    button: "bg-cyan-600 hover:bg-cyan-700 text-white",

    buttonSoft:
      "bg-cyan-50 hover:bg-cyan-100 text-cyan-700 dark:bg-cyan-950/30 dark:hover:bg-cyan-900/40 dark:text-cyan-300",

    input: "focus:border-cyan-400 focus:ring-cyan-500/20",

    shadow: "shadow-cyan-100/60 dark:shadow-cyan-950/30",
  },

  {
    name: "indigo",

    container: "bg-indigo-50/40 dark:bg-indigo-950/10",

    header: "bg-gradient-to-r from-indigo-600 via-indigo-500 to-violet-500",

    icon: "bg-indigo-600 text-white",

    iconSoft:
      "bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300",

    badge:
      "bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300",

    text: "text-indigo-600 dark:text-indigo-400",

    border: "border-indigo-200 dark:border-indigo-900/50",

    borderStrong: "border-indigo-400 dark:border-indigo-700",

    row: "hover:bg-indigo-50/70 dark:hover:bg-indigo-950/20",

    expanded: "bg-indigo-50/50 dark:bg-indigo-950/10",

    progressTrack: "bg-indigo-100 dark:bg-indigo-950/50",

    progress: "bg-gradient-to-r from-indigo-500 to-violet-500",

    button: "bg-indigo-600 hover:bg-indigo-700 text-white",

    buttonSoft:
      "bg-indigo-50 hover:bg-indigo-100 text-indigo-700 dark:bg-indigo-950/30 dark:hover:bg-indigo-900/40 dark:text-indigo-300",

    input: "focus:border-indigo-400 focus:ring-indigo-500/20",

    shadow: "shadow-indigo-100/60 dark:shadow-indigo-950/30",
  },
];

// =====================================================
// HELPERS
// =====================================================

function getHotelColor(hotel) {
  const value = hotel?._id || hotel?.id || hotel?.name || "hotel";

  let hash = 0;

  for (let i = 0; i < value.length; i++) {
    hash = value.charCodeAt(i) + ((hash << 5) - hash);
  }

  const index = Math.abs(hash) % HOTEL_COLORS.length;

  return HOTEL_COLORS[index];
}

function getCustomerName(customer) {
  const arabic = `${customer?.arFirstName || ""} ${
    customer?.arLastName || ""
  }`.trim();

  const french = `${customer?.frFirstName || ""} ${
    customer?.frLastName || ""
  }`.trim();

  return arabic || french || "مسافر بدون اسم";
}

function getReservationId(customer) {
  if (!customer?.reservationId) return null;

  if (typeof customer.reservationId === "string") {
    return customer.reservationId;
  }

  return customer.reservationId?._id || customer.reservationId?.id || null;
}

// =====================================================
// MAIN HOTEL RESERVATION TABLE
// =====================================================

export default function HotelReservationTable({
  hotelData,
  reservations = [],
  isLoading = false,
  onRefresh,
  onAddReservation,
  onEditReservation,
  onDeleteReservation,
}) {
  const [expanded, setExpanded] = useState(true);

  const [expandedReservations, setExpandedReservations] = useState({});

  const hotel = hotelData?.hotel || hotelData;

  const hotelColor = useMemo(() => getHotelColor(hotel), [hotel]);

  const hotelId = hotel?._id || hotel?.id || hotelData?.hotelId || null;

  const hotelName = hotel?.name || hotelData?.name || "فندق بدون اسم";

  const hotelCity = hotel?.city || hotelData?.city || "—";

  // ---------------------------------------------------
  // RESERVATIONS OF THIS HOTEL
  // ---------------------------------------------------

  const hotelReservations = useMemo(() => {
    if (!Array.isArray(reservations)) return [];

    return reservations.filter((reservation) => {
      const reservationHotelId =
        reservation?.hotel?._id ||
        reservation?.hotel?.id ||
        reservation?.hotelId?._id ||
        reservation?.hotelId ||
        null;

      return String(reservationHotelId) === String(hotelId);
    });
  }, [reservations, hotelId]);

  // ---------------------------------------------------
  // TOTAL CAPACITY / OCCUPANCY
  // ---------------------------------------------------

  const totalCapacity = useMemo(() => {
    return hotelReservations.reduce(
      (sum, reservation) =>
        sum +
        Number(
          reservation?.room?.capacity || reservation?.capacity || 0,
        ),
      0,
    );
  }, [hotelReservations]);

  const totalOccupancy = useMemo(() => {
    return hotelReservations.reduce(
      (sum, reservation) =>
        sum +
        Number(
          reservation?.occupancy ??
            reservation?.customers?.length ??
            0,
        ),
      0,
    );
  }, [hotelReservations]);

  const totalRemaining = Math.max(
    0,
    totalCapacity - totalOccupancy,
  );

  const occupancyPercentage =
    totalCapacity > 0
      ? Math.min(
          100,
          Math.round((totalOccupancy / totalCapacity) * 100),
        )
      : 0;

  // ---------------------------------------------------
  // TOGGLE RESERVATION
  // ---------------------------------------------------

  const toggleReservation = (reservationId) => {
    setExpandedReservations((previous) => ({
      ...previous,
      [reservationId]: !previous[reservationId],
    }));
  };

  // ---------------------------------------------------
  // EMPTY STATE
  // ---------------------------------------------------

  if (!isLoading && hotelReservations.length === 0) {
    return (
      <EmptyHotel
        hotel={hotel}
        hotelName={hotelName}
        hotelCity={hotelCity}
        hotelColor={hotelColor}
        onAddReservation={
          canCreateReservations ? onAddReservation : undefined
        }
      />
    );
  }

  return (
    <div
      className={`
        overflow-hidden
        rounded-3xl
        border
        ${hotelColor.border}
        ${hotelColor.container}
        ${hotelColor.shadow}
        shadow-lg
        transition-all
        duration-300
        hover:shadow-xl
      `}
    >
      {/* =================================================
          HOTEL HEADER
      ================================================= */}

      <div
        className={`
          relative
          overflow-hidden
          ${hotelColor.header}
          px-5
          py-5
          text-white
        `}
      >
        <div className="pointer-events-none absolute -right-10 -top-16 h-40 w-40 rounded-full bg-white/10" />

        <div className="pointer-events-none absolute -bottom-20 left-20 h-48 w-48 rounded-full bg-white/5" />

        <div className="relative flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          {/* Hotel info */}

          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setExpanded((value) => !value)}
              className="
                flex
                h-14
                w-14
                shrink-0
                items-center
                justify-center
                rounded-2xl
                bg-white/15
                shadow-lg
                backdrop-blur-sm
                transition-all
                duration-300
                hover:scale-105
                hover:bg-white/20
                active:scale-95
              "
            >
              {expanded ? (
                <ChevronUp size={27} />
              ) : (
                <ChevronDown size={27} />
              )}
            </button>

            <div
              className="
                flex
                h-14
                w-14
                items-center
                justify-center
                rounded-2xl
                bg-white
                shadow-lg
                transition-transform
                duration-300
                hover:scale-105
              "
            >
              <Building2
                size={28}
                className={hotelColor.text}
              />
            </div>

            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-xl font-bold tracking-tight">
                  {hotelName}
                </h2>

                <span
                  className="
                    rounded-full
                    bg-white/15
                    px-2.5
                    py-1
                    text-xs
                    font-semibold
                    backdrop-blur-sm
                  "
                >
                  {hotelReservations.length}{" "}
                  {hotelReservations.length === 1
                    ? "غرفة"
                    : "غرف"}
                </span>
              </div>

              <div className="mt-1 flex items-center gap-1.5 text-sm text-white/80">
                <MapPin size={14} />
                <span>{hotelCity}</span>
              </div>
            </div>
          </div>

          {/* Statistics */}

          <div className="flex flex-wrap items-center gap-2">
            <div
              className="
                rounded-2xl
                bg-white/10
                px-4
                py-2.5
                backdrop-blur-sm
                transition-all
                duration-300
                hover:scale-[1.03]
                hover:bg-white/15
              "
            >
              <div className="flex items-center gap-2">
                <BedDouble size={17} />

                <div>
                  <p className="text-[11px] text-white/70">
                    السعة
                  </p>

                  <p className="font-bold">
                    {totalCapacity}
                  </p>
                </div>
              </div>
            </div>

            <div
              className="
                rounded-2xl
                bg-white/10
                px-4
                py-2.5
                backdrop-blur-sm
                transition-all
                duration-300
                hover:scale-[1.03]
                hover:bg-white/15
              "
            >
              <div className="flex items-center gap-2">
                <Users size={17} />

                <div>
                  <p className="text-[11px] text-white/70">
                    المسافرون
                  </p>

                  <p className="font-bold">
                    {totalOccupancy}
                  </p>
                </div>
              </div>
            </div>

            <div
              className="
                rounded-2xl
                bg-white/10
                px-4
                py-2.5
                backdrop-blur-sm
                transition-all
                duration-300
                hover:scale-[1.03]
                hover:bg-white/15
              "
            >
              <div className="flex items-center gap-2">
                <CircleCheck size={17} />

                <div>
                  <p className="text-[11px] text-white/70">
                    المتبقي
                  </p>

                  <p className="font-bold">
                    {totalRemaining}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Occupancy */}

        <div className="relative mt-5">
          <div className="mb-2 flex items-center justify-between text-xs">
            <span className="font-medium text-white/80">
              نسبة الإشغال
            </span>

            <span className="font-bold">
              {occupancyPercentage}%
            </span>
          </div>

          <div className="h-2 overflow-hidden rounded-full bg-white/20">
            <div
              className="h-full rounded-full bg-white transition-all duration-700"
              style={{
                width: `${occupancyPercentage}%`,
              }}
            />
          </div>
        </div>
      </div>

      {/* =================================================
          HOTEL CONTENT
      ================================================= */}

      {expanded && (
        <div className="animate-in fade-in duration-300">
          {/* Toolbar */}

          <div
            className={`
              flex
              flex-col
              gap-3
              border-b
              ${hotelColor.border}
              bg-white/70
              px-5
              py-4
              dark:bg-slate-950/40
              sm:flex-row
              sm:items-center
              sm:justify-between
            `}
          >
            <div>
              <h3 className="font-bold text-slate-800 dark:text-white">
                الغرف المحجوزة
              </h3>

              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                إدارة الغرف والمسافرين المرتبطين بها
              </p>
            </div>

            {canCreateReservations && (
              <button
                type="button"
                onClick={onAddReservation}
                className={`
                  inline-flex
                  items-center
                  justify-center
                  gap-2
                  rounded-xl
                  px-4
                  py-2.5
                  text-sm
                  font-semibold
                  shadow-sm
                  transition-all
                  duration-300
                  hover:-translate-y-0.5
                  hover:shadow-md
                  active:scale-95
                  ${hotelColor.button}
                `}
              >
                <Plus size={17} />
                إضافة حجز
              </button>
            )}
          </div>

          {/* Loading */}

          {isLoading ? (
            <div className="flex min-h-[220px] items-center justify-center">
              <div className="flex flex-col items-center gap-3">
                <div
                  className={`
                    flex
                    h-12
                    w-12
                    items-center
                    justify-center
                    rounded-2xl
                    ${hotelColor.iconSoft}
                  `}
                >
                  <Loader2
                    size={24}
                    className="animate-spin"
                  />
                </div>

                <p className="text-sm text-slate-500">
                  جاري تحميل الغرف...
                </p>
              </div>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1100px] border-collapse">
                <thead>
                  <tr
                    className={`
                      border-b
                      ${hotelColor.border}
                      bg-white/60
                      dark:bg-slate-950/30
                    `}
                  >
                    <th className="px-5 py-4 text-right text-xs font-bold uppercase tracking-wider text-slate-500">
                      #
                    </th>

                    <th className="px-4 py-4 text-right text-xs font-bold uppercase tracking-wider text-slate-500">
                      الغرفة
                    </th>

                    <th className="px-4 py-4 text-right text-xs font-bold uppercase tracking-wider text-slate-500">
                      النوع
                    </th>

                    <th className="px-4 py-4 text-center text-xs font-bold uppercase tracking-wider text-slate-500">
                      السعة
                    </th>

                    <th className="px-4 py-4 text-center text-xs font-bold uppercase tracking-wider text-slate-500">
                      الإشغال
                    </th>

                    <th className="px-4 py-4 text-right text-xs font-bold uppercase tracking-wider text-slate-500">
                      المسافرون
                    </th>

                    <th className="px-4 py-4 text-right text-xs font-bold uppercase tracking-wider text-slate-500">
                      الملاحظة
                    </th>

                    <th className="px-5 py-4 text-center text-xs font-bold uppercase tracking-wider text-slate-500">
                      الإجراءات
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {hotelReservations.map(
                    (reservation, index) => (
                      <ReservationTableRow
                        key={
                          reservation?._id ||
                          reservation?.id
                        }
                        reservation={reservation}
                        index={index}
                        hotelColor={hotelColor}
                        expanded={
                          !!expandedReservations[
                            reservation?._id ||
                              reservation?.id
                          ]
                        }
                        onToggle={() =>
                          toggleReservation(
                            reservation?._id ||
                              reservation?.id,
                          )
                        }
                        onRefresh={onRefresh}
                        onEditReservation={
                          canUpdateReservations
                            ? onEditReservation
                            : undefined
                        }
                        onDeleteReservation={
                          canDeleteReservations
                            ? onDeleteReservation
                            : undefined
                        }
                      />
                    ),
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// =====================================================
// RESERVATION TABLE ROW
// =====================================================

function ReservationTableRow({
  reservation,
  index,
  hotelColor,
  expanded,
  onToggle,
  onRefresh,
  onEditReservation,
  onDeleteReservation,
}) {
  const reservationId =
    reservation?._id || reservation?.id;

  const capacity = Number(
    reservation?.room?.capacity ||
      reservation?.capacity ||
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
    0,
    capacity - occupancy,
  );

  const percentage =
    capacity > 0
      ? Math.min(
          100,
          Math.round(
            (occupancy / capacity) * 100,
          ),
        )
      : 0;

  const roomNumber =
    reservation?.room?.number ??
    reservation?.number ??
    "—";

  const roomType =
    reservation?.room?.type ??
    reservation?.type ??
    "—";

  const note =
    reservation?.room?.note ??
    reservation?.note ??
    "";

  const isFull =
    capacity > 0 && occupancy >= capacity;

  const isAlmostFull =
    capacity > 0 &&
    occupancy >= Math.ceil(capacity * 0.8) &&
    !isFull;

  const statusClass = isFull
    ? "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300"
    : isAlmostFull
      ? "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300"
      : hotelColor.badge;

  return (
    <>
      {/* =================================================
          MAIN ROW
      ================================================= */}

      <tr
        className={`
          group
          border-b
          ${hotelColor.border}
          transition-all
          duration-300
          ${hotelColor.row}
          ${expanded ? hotelColor.expanded : ""}
        `}
      >
        {/* # */}

        <td className="px-5 py-4">
          <div
            className={`
              flex
              h-8
              w-8
              items-center
              justify-center
              rounded-lg
              text-xs
              font-bold
              transition-all
              duration-300
              group-hover:scale-105
              ${hotelColor.iconSoft}
            `}
          >
            {index + 1}
          </div>
        </td>

        {/* ROOM */}

        <td className="px-4 py-4">
          <div className="flex items-center gap-3">
            <div
              className={`
                flex
                h-10
                w-10
                shrink-0
                items-center
                justify-center
                rounded-xl
                transition-all
                duration-300
                group-hover:scale-105
                ${hotelColor.iconSoft}
              `}
            >
              <BedDouble size={19} />
            </div>

            <div>
              <p className="font-bold text-slate-800 dark:text-white">
                غرفة {roomNumber}
              </p>

              <p className="mt-0.5 text-[11px] text-slate-400">
                Reservation #
                {String(reservationId).slice(-6)}
              </p>
            </div>
          </div>
        </td>

        {/* TYPE */}

        <td className="px-4 py-4">
          <span
            className={`
              inline-flex
              items-center
              rounded-lg
              px-2.5
              py-1.5
              text-xs
              font-semibold
              ${hotelColor.iconSoft}
            `}
          >
            {roomType}
          </span>
        </td>

        {/* CAPACITY */}

        <td className="px-4 py-4 text-center">
          <div className="inline-flex items-center gap-1.5">
            <Users
              size={15}
              className="text-slate-400"
            />

            <span className="font-semibold text-slate-700 dark:text-slate-200">
              {capacity}
            </span>
          </div>
        </td>

        {/* OCCUPANCY */}

        <td className="px-4 py-4">
          <div className="min-w-[130px]">
            <div className="mb-1.5 flex items-center justify-between">
              <span
                className={`
                  text-xs
                  font-bold
                  ${
                    isFull
                      ? "text-red-600 dark:text-red-400"
                      : isAlmostFull
                        ? "text-amber-600 dark:text-amber-400"
                        : hotelColor.text
                  }
                `}
              >
                {occupancy}/{capacity}
              </span>

              <span className="text-[10px] text-slate-400">
                {percentage}%
              </span>
            </div>

            <div
              className={`
                h-1.5
                overflow-hidden
                rounded-full
                ${hotelColor.progressTrack}
              `}
            >
              <div
                className={`
                  h-full
                  rounded-full
                  transition-all
                  duration-500
                  ${
                    isFull
                      ? "bg-gradient-to-r from-red-500 to-rose-500"
                      : isAlmostFull
                        ? "bg-gradient-to-r from-amber-500 to-orange-500"
                        : hotelColor.progress
                  }
                `}
                style={{
                  width: `${percentage}%`,
                }}
              />
            </div>

            <p className="mt-1 text-[10px] text-slate-400">
              {remaining} متبقي
            </p>
          </div>
        </td>

        {/* CUSTOMERS */}

        <td className="px-4 py-4">
          {customers.length === 0 ? (
            canUpdateReservations ? (
              <button
                type="button"
                onClick={onToggle}
                className={`
                  inline-flex
                  items-center
                  gap-2
                  rounded-xl
                  border
                  border-dashed
                  ${hotelColor.borderStrong}
                  px-3
                  py-2
                  text-xs
                  font-semibold
                  transition-all
                  duration-300
                  hover:-translate-y-0.5
                  hover:shadow-sm
                  ${hotelColor.buttonSoft}
                `}
              >
                <UserPlus size={15} />
                إضافة مسافر
              </button>
            ) : (
              <span className="text-xs text-slate-400">
                لا يوجد مسافرون
              </span>
            )
          ) : (
            <button
              type="button"
              onClick={onToggle}
              className="
                flex
                max-w-[270px]
                items-center
                gap-2.5
                text-right
                transition-all
                duration-300
                hover:scale-[1.01]
              "
            >
              {/* Avatar stack */}

              <div className="flex shrink-0 -space-x-2">
                {customers
                  .slice(0, 3)
                  .map(
                    (
                      customer,
                      customerIndex,
                    ) => (
                      <div
                        key={
                          customer?._id ||
                          customer?.id ||
                          customerIndex
                        }
                        title={getCustomerName(
                          customer,
                        )}
                        className={`
                          flex
                          h-9
                          w-9
                          items-center
                          justify-center
                          rounded-full
                          border-2
                          border-white
                          text-[11px]
                          font-bold
                          shadow-sm
                          transition-all
                          duration-300
                          hover:z-10
                          hover:scale-110
                          dark:border-slate-900
                          ${hotelColor.iconSoft}
                        `}
                      >
                        {getCustomerName(
                          customer,
                        )
                          .charAt(0)
                          .toUpperCase()}
                      </div>
                    ),
                  )}

                {customers.length > 3 && (
                  <div
                    className="
                      flex
                      h-9
                      w-9
                      items-center
                      justify-center
                      rounded-full
                      border-2
                      border-white
                      bg-slate-100
                      text-[10px]
                      font-bold
                      text-slate-600
                      dark:border-slate-900
                      dark:bg-slate-800
                      dark:text-slate-300
                    "
                  >
                    +{customers.length - 3}
                  </div>
                )}
              </div>

              {/* Names */}

              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-slate-700 dark:text-slate-200">
                  {getCustomerName(
                    customers[0],
                  )}
                </p>

                {customers.length > 1 && (
                  <p
                    className={`
                      text-xs
                      font-medium
                      ${hotelColor.text}
                    `}
                  >
                    +{customers.length - 1} مسافر آخر
                  </p>
                )}
              </div>

              <span
                className={`
                  ml-auto
                  flex
                  h-7
                  w-7
                  shrink-0
                  items-center
                  justify-center
                  rounded-lg
                  transition-all
                  duration-300
                  ${hotelColor.buttonSoft}
                `}
              >
                {expanded ? (
                  <ChevronUp size={14} />
                ) : (
                  <ChevronDown size={14} />
                )}
              </span>
            </button>
          )}
        </td>

        {/* NOTE */}

        <td className="px-4 py-4">
          {note ? (
            <div className="flex max-w-[180px] items-start gap-2">
              <StickyNote
                size={15}
                className={`mt-0.5 shrink-0 ${hotelColor.text}`}
              />

              <span
                className="truncate text-xs text-slate-500 dark:text-slate-400"
                title={note}
              >
                {note}
              </span>
            </div>
          ) : (
            <span className="text-xs text-slate-300 dark:text-slate-600">
              —
            </span>
          )}
        </td>

        {/* ACTIONS */}

        <td className="px-5 py-4">
          <div className="flex items-center justify-center gap-1.5">
            {canUpdateReservations &&
              onEditReservation && (
                <button
                  type="button"
                  onClick={() =>
                    onEditReservation(
                      reservation,
                    )
                  }
                  className="
                    flex
                    h-9
                    w-9
                    items-center
                    justify-center
                    rounded-xl
                    text-slate-500
                    transition-all
                    duration-300
                    hover:scale-105
                    hover:bg-slate-100
                    hover:text-slate-800
                    dark:hover:bg-slate-800
                    dark:hover:text-white
                  "
                  title="تعديل"
                >
                  <Pencil size={16} />
                </button>
              )}

            {canDeleteReservations &&
              onDeleteReservation && (
                <button
                  type="button"
                  onClick={() =>
                    onDeleteReservation(
                      reservation,
                    )
                  }
                  className="
                    flex
                    h-9
                    w-9
                    items-center
                    justify-center
                    rounded-xl
                    text-red-400
                    transition-all
                    duration-300
                    hover:scale-105
                    hover:bg-red-50
                    hover:text-red-600
                    dark:hover:bg-red-950/30
                  "
                  title="حذف"
                >
                  <Trash2 size={16} />
                </button>
              )}

            <button
              type="button"
              onClick={onToggle}
              className={`
                flex
                h-9
                w-9
                items-center
                justify-center
                rounded-xl
                transition-all
                duration-300
                hover:scale-105
                ${hotelColor.buttonSoft}
              `}
              title="المسافرون"
            >
              {expanded ? (
                <ChevronUp size={16} />
              ) : (
                <ChevronDown size={16} />
              )}
            </button>
          </div>
        </td>
      </tr>

      {/* =================================================
          EXPANDED CUSTOMERS
      ================================================= */}

      {expanded && (
        <tr>
          <td
            colSpan={8}
            className={`
              border-b
              ${hotelColor.border}
              ${hotelColor.expanded}
              p-0
            `}
          >
            <ReservationCustomers
              reservation={reservation}
              hotelColor={hotelColor}
              onRefresh={onRefresh}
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
  hotelColor,
  onRefresh,
}) {
  const [customers, setCustomers] = useState([]);

  const [search, setSearch] = useState("");

  const [isLoading, setIsLoading] = useState(true);

  const [savingCustomerId, setSavingCustomerId] =
    useState(null);

  const reservationId =
    reservation?._id || reservation?.id;

  const capacity = Number(
    reservation?.room?.capacity ||
      reservation?.capacity ||
      0,
  );

  // ===================================================
  // LOAD CUSTOMERS
  // ===================================================

  useEffect(() => {
    loadCustomers();
  }, [reservationId]);

  const loadCustomers = async () => {
    const tripId =
      reservation?.tripId?._id ||
      reservation?.tripId?.id ||
      reservation?.tripId;

    if (!tripId) {
      setCustomers([]);
      setIsLoading(false);
      return;
    }

    try {
      setIsLoading(true);

      const response = await api.get(
        `/reservations/trip/${tripId}/customers`,
      );

      const data =
        response?.data?.customers ||
        response?.data ||
        [];

      setCustomers(
        Array.isArray(data) ? data : [],
      );
    } catch (error) {
      console.error(
        "Error loading trip customers:",
        error,
      );

      Swal.fire({
        icon: "error",
        title: "خطأ",
        text:
          error?.response?.data?.message ||
          "تعذر تحميل المسافرين",
      });

      setCustomers([]);
    } finally {
      setIsLoading(false);
    }
  };

  // ===================================================
  // CURRENT CUSTOMERS
  // ===================================================

  const currentCustomers = useMemo(() => {
    return customers.filter(
      (customer) =>
        String(
          getReservationId(customer),
        ) === String(reservationId),
    );
  }, [customers, reservationId]);

  // ===================================================
  // FALLBACK CURRENT CUSTOMERS
  // ===================================================

  const displayedCurrentCustomers =
    currentCustomers.length > 0
      ? currentCustomers
      : Array.isArray(reservation?.customers)
        ? reservation.customers
        : [];

  // ===================================================
  // FILTERED CUSTOMERS
  // ===================================================

  const filteredCustomers = useMemo(() => {
    const query = search
      .trim()
      .toLowerCase();

    if (!query) return customers;

    return customers.filter((customer) => {
      const text = [
        customer?.arFirstName,
        customer?.arLastName,
        customer?.frFirstName,
        customer?.frLastName,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return text.includes(query);
    });
  }, [customers, search]);

  // ===================================================
  // ASSIGN CUSTOMER
  // ===================================================

  const assignCustomer = async (customer) => {
    if (!canUpdateReservations) return;

    const customerId =
      customer?._id || customer?.id;

    if (!customerId || !reservationId) return;

    const existingReservationId =
      getReservationId(customer);

    if (
      String(existingReservationId) ===
      String(reservationId)
    ) {
      return;
    }

    if (
      existingReservationId &&
      String(existingReservationId) !==
        String(reservationId)
    ) {
      Swal.fire({
        icon: "warning",
        title: "المسافر مرتبط بحجز آخر",
        text: "يجب إزالة المسافر من الحجز الحالي أولاً.",
        confirmButtonText: "حسناً",
      });

      return;
    }

    try {
      setSavingCustomerId(customerId);

      await api.post(
        `/reservations/${reservationId}/customers`,
        {
          customerId,
        },
      );

      await loadCustomers();

      await onRefresh?.();
    } catch (error) {
      console.error(
        "Error assigning customer:",
        error,
      );

      Swal.fire({
        icon: "error",
        title: "تعذر إضافة المسافر",
        text:
          error?.response?.data?.message ||
          "حدث خطأ أثناء إضافة المسافر",
      });
    } finally {
      setSavingCustomerId(null);
    }
  };

  // ===================================================
  // REMOVE CUSTOMER
  // ===================================================

  const removeCustomer = async (customer) => {
    if (!canUpdateReservations) return;

    const customerId =
      customer?._id || customer?.id;

    if (!customerId || !reservationId) return;

    const result = await Swal.fire({
      icon: "warning",
      title: "إزالة المسافر؟",
      text: `هل تريد إزالة ${getCustomerName(
        customer,
      )} من هذه الغرفة؟`,
      showCancelButton: true,
      confirmButtonText: "نعم، إزالة",
      cancelButtonText: "إلغاء",
      reverseButtons: true,
    });

    if (!result.isConfirmed) return;

    try {
      setSavingCustomerId(customerId);

      await api.delete(
        `/reservations/${reservationId}/customers/${customerId}`,
      );

      await loadCustomers();

      await onRefresh?.();
    } catch (error) {
      console.error(
        "Error removing customer:",
        error,
      );

      Swal.fire({
        icon: "error",
        title: "تعذر إزالة المسافر",
        text:
          error?.response?.data?.message ||
          "حدث خطأ أثناء إزالة المسافر",
      });
    } finally {
      setSavingCustomerId(null);
    }
  };

  // ===================================================
  // RENDER
  // ===================================================

  return (
    <div className="p-5">
      {/* =================================================
          TOP
      ================================================= */}

      <div className="mb-5 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <div
              className={`
                flex
                h-9
                w-9
                items-center
                justify-center
                rounded-xl
                ${hotelColor.iconSoft}
              `}
            >
              <Users size={17} />
            </div>

            <div>
              <h4 className="font-bold text-slate-800 dark:text-white">
                مسافرو الغرفة
              </h4>

              <p className="text-xs text-slate-500 dark:text-slate-400">
                {displayedCurrentCustomers.length} من{" "}
                {capacity || "∞"} مسافر
              </p>
            </div>
          </div>
        </div>

        {/* Search */}

        <div className="relative w-full lg:w-80">
          <Search
            size={16}
            className="
              pointer-events-none
              absolute
              right-3
              top-1/2
              -translate-y-1/2
              text-slate-400
            "
          />

          <input
            type="text"
            value={search}
            onChange={(event) =>
              setSearch(event.target.value)
            }
            placeholder="البحث عن مسافر..."
            className={`
              w-full
              rounded-xl
              border
              border-slate-200
              bg-white
              py-2.5
              pl-4
              pr-9
              text-sm
              outline-none
              transition-all
              duration-300
              focus:ring-4
              dark:border-slate-700
              dark:bg-slate-900
              ${hotelColor.input}
            `}
          />
        </div>
      </div>

      {/* =================================================
          CURRENT CUSTOMERS
      ================================================= */}

      <div className="mb-6">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CircleCheck
              size={17}
              className={hotelColor.text}
            />

            <h5 className="text-sm font-bold text-slate-700 dark:text-slate-200">
              المسافرون الحاليون
            </h5>
          </div>

          <span
            className={`
              rounded-full
              px-2.5
              py-1
              text-xs
              font-bold
              ${hotelColor.badge}
            `}
          >
            {displayedCurrentCustomers.length}
          </span>
        </div>

        {displayedCurrentCustomers.length ===
        0 ? (
          <div
            className={`
              flex
              min-h-[100px]
              items-center
              justify-center
              rounded-2xl
              border
              border-dashed
              ${hotelColor.borderStrong}
              ${hotelColor.container}
            `}
          >
            <div className="text-center">
              <div
                className={`
                  mx-auto
                  mb-2
                  flex
                  h-10
                  w-10
                  items-center
                  justify-center
                  rounded-xl
                  ${hotelColor.iconSoft}
                `}
              >
                <UserRound size={18} />
              </div>

              <p className="text-xs font-medium text-slate-500">
                لا يوجد مسافرون في هذه الغرفة
              </p>
            </div>
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {displayedCurrentCustomers.map(
              (customer, index) => {
                const customerId =
                  customer?._id ||
                  customer?.id ||
                  index;

                const isSaving =
                  savingCustomerId === customerId;

                return (
                  <div
                    key={customerId}
                    className={`
                      group
                      relative
                      overflow-hidden
                      rounded-2xl
                      border
                      ${hotelColor.border}
                      bg-white
                      p-3
                      shadow-sm
                      transition-all
                      duration-300
                      hover:-translate-y-0.5
                      hover:shadow-md
                      dark:bg-slate-900
                    `}
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`
                          flex
                          h-11
                          w-11
                          shrink-0
                          items-center
                          justify-center
                          rounded-full
                          text-sm
                          font-bold
                          transition-transform
                          duration-300
                          group-hover:scale-105
                          ${hotelColor.iconSoft}
                        `}
                      >
                        {getCustomerName(
                          customer,
                        )
                          .charAt(0)
                          .toUpperCase()}
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-bold text-slate-800 dark:text-white">
                          {getCustomerName(
                            customer,
                          )}
                        </p>

                        <p className="mt-0.5 text-[11px] text-slate-400">
                          مسافر #{index + 1}
                        </p>
                      </div>

                      {canUpdateReservations && (
                        <button
                          type="button"
                          disabled={isSaving}
                          onClick={() =>
                            removeCustomer(
                              customer,
                            )
                          }
                          className="
                            flex
                            h-8
                            w-8
                            shrink-0
                            items-center
                            justify-center
                            rounded-lg
                            text-red-400
                            opacity-0
                            transition-all
                            duration-300
                            group-hover:opacity-100
                            hover:bg-red-50
                            hover:text-red-600
                            disabled:cursor-not-allowed
                            disabled:opacity-50
                            dark:hover:bg-red-950/30
                          "
                          title="إزالة"
                        >
                          {isSaving ? (
                            <Loader2
                              size={15}
                              className="animate-spin"
                            />
                          ) : (
                            <UserMinus size={15} />
                          )}
                        </button>
                      )}
                    </div>
                  </div>
                );
              },
            )}
          </div>
        )}
      </div>

      {/* =================================================
          AVAILABLE / ALL CUSTOMERS
      ================================================= */}

      <div>
        <div className="mb-3 flex items-center gap-2">
          <UserPlus
            size={17}
            className={hotelColor.text}
          />

          <h5 className="text-sm font-bold text-slate-700 dark:text-slate-200">
            إضافة مسافر
          </h5>

          <span className="text-xs text-slate-400">
            ({filteredCustomers.length})
          </span>
        </div>

        {isLoading ? (
          <div className="flex min-h-[120px] items-center justify-center">
            <Loader2
              size={24}
              className={`animate-spin ${hotelColor.text}`}
            />
          </div>
        ) : filteredCustomers.length ===
          0 ? (
          <div
            className="
              rounded-2xl
              border
              border-dashed
              border-slate-200
              bg-white/60
              p-8
              text-center
              dark:border-slate-700
              dark:bg-slate-900/40
            "
          >
            <Search
              size={22}
              className="mx-auto mb-2 text-slate-300"
            />

            <p className="text-xs text-slate-400">
              لم يتم العثور على مسافرين
            </p>
          </div>
        ) : (
          <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
            {filteredCustomers.map(
              (customer, index) => {
                const customerId =
                  customer?._id ||
                  customer?.id ||
                  index;

                const customerReservationId =
                  getReservationId(customer);

                const isCurrent =
                  String(
                    customerReservationId,
                  ) === String(reservationId);

                const isInOtherReservation =
                  customerReservationId &&
                  !isCurrent;

                const isSaving =
                  savingCustomerId === customerId;

                return (
                  <div
                    key={customerId}
                    className={`
                      group
                      flex
                      items-center
                      gap-3
                      rounded-2xl
                      border
                      p-3
                      transition-all
                      duration-300
                      ${
                        isCurrent
                          ? `${hotelColor.border} ${hotelColor.container}`
                          : "border-slate-200 bg-white hover:-translate-y-0.5 hover:shadow-md dark:border-slate-700 dark:bg-slate-900"
                      }
                    `}
                  >
                    {/* Avatar */}

                    <div
                      className={`
                        flex
                        h-10
                        w-10
                        shrink-0
                        items-center
                        justify-center
                        rounded-full
                        text-xs
                        font-bold
                        transition-transform
                        duration-300
                        group-hover:scale-105
                        ${
                          isCurrent
                            ? hotelColor.iconSoft
                            : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                        }
                      `}
                    >
                      {getCustomerName(
                        customer,
                      )
                        .charAt(0)
                        .toUpperCase()}
                    </div>

                    {/* Name */}

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-slate-700 dark:text-slate-200">
                        {getCustomerName(
                          customer,
                        )}
                      </p>

                      {isCurrent ? (
                        <div className="mt-0.5 flex items-center gap-1">
                          <CircleCheck
                            size={11}
                            className={
                              hotelColor.text
                            }
                          />

                          <span
                            className={`
                              text-[10px]
                              font-semibold
                              ${hotelColor.text}
                            `}
                          >
                            في هذه الغرفة
                          </span>
                        </div>
                      ) : isInOtherReservation ? (
                        <div className="mt-0.5 flex items-center gap-1">
                          <CircleAlert
                            size={11}
                            className="text-amber-500"
                          />

                          <span className="text-[10px] font-semibold text-amber-600 dark:text-amber-400">
                            مرتبط بحجز آخر
                          </span>
                        </div>
                      ) : (
                        <span className="text-[10px] text-slate-400">
                          متاح للإضافة
                        </span>
                      )}
                    </div>

                    {/* Action */}

                    {isCurrent ? (
                      canUpdateReservations && (
                        <button
                          type="button"
                          disabled={isSaving}
                          onClick={() =>
                            removeCustomer(
                              customer,
                            )
                          }
                          className="
                            flex
                            h-8
                            w-8
                            shrink-0
                            items-center
                            justify-center
                            rounded-lg
                            text-red-400
                            transition-all
                            duration-300
                            hover:scale-105
                            hover:bg-red-50
                            hover:text-red-600
                            disabled:cursor-not-allowed
                            disabled:opacity-50
                            dark:hover:bg-red-950/30
                          "
                          title="إزالة من الغرفة"
                        >
                          {isSaving ? (
                            <Loader2
                              size={15}
                              className="animate-spin"
                            />
                          ) : (
                            <UserMinus size={15} />
                          )}
                        </button>
                      )
                    ) : isInOtherReservation ? (
                      <div
                        className="
                          rounded-lg
                          bg-amber-50
                          px-2
                          py-1.5
                          text-[10px]
                          font-semibold
                          text-amber-600
                          dark:bg-amber-950/20
                          dark:text-amber-400
                        "
                      >
                        محجوز
                      </div>
                    ) : (
                      canUpdateReservations && (
                        <button
                          type="button"
                          disabled={isSaving}
                          onClick={() =>
                            assignCustomer(
                              customer,
                            )
                          }
                          className={`
                            flex
                            h-8
                            w-8
                            shrink-0
                            items-center
                            justify-center
                            rounded-lg
                            transition-all
                            duration-300
                            hover:scale-105
                            disabled:cursor-not-allowed
                            disabled:opacity-40
                            ${hotelColor.buttonSoft}
                          `}
                          title="إضافة إلى الغرفة"
                        >
                          {isSaving ? (
                            <Loader2
                              size={15}
                              className="animate-spin"
                            />
                          ) : (
                            <UserPlus size={15} />
                          )}
                        </button>
                      )
                    )}
                  </div>
                );
              },
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// =====================================================
// EMPTY HOTEL
// =====================================================

function EmptyHotel({
  hotelName,
  hotelCity,
  hotelColor,
  onAddReservation,
}) {
  return (
    <div
      className={`
        overflow-hidden
        rounded-3xl
        border
        ${hotelColor.border}
        ${hotelColor.container}
        ${hotelColor.shadow}
        shadow-lg
        transition-all
        duration-300
        hover:shadow-xl
      `}
    >
      {/* Header */}

      <div
        className={`
          relative
          overflow-hidden
          ${hotelColor.header}
          px-5
          py-5
          text-white
        `}
      >
        <div className="pointer-events-none absolute -right-10 -top-16 h-40 w-40 rounded-full bg-white/10" />

        <div className="relative flex items-center gap-4">
          <div
            className="
              flex
              h-14
              w-14
              items-center
              justify-center
              rounded-2xl
              bg-white
              shadow-lg
            "
          >
            <Building2
              size={28}
              className={hotelColor.text}
            />
          </div>

          <div>
            <h2 className="text-xl font-bold">
              {hotelName}
            </h2>

            <div className="mt-1 flex items-center gap-1.5 text-sm text-white/80">
              <MapPin size={14} />
              {hotelCity}
            </div>
          </div>
        </div>
      </div>

      {/* Empty */}

      <div className="flex min-h-[260px] flex-col items-center justify-center px-5 py-10 text-center">
        <div
          className={`
            mb-4
            flex
            h-16
            w-16
            items-center
            justify-center
            rounded-2xl
            transition-all
            duration-300
            hover:scale-105
            ${hotelColor.iconSoft}
          `}
        >
          <Hotel size={28} />
        </div>

        <h3 className="text-base font-bold text-slate-700 dark:text-slate-200">
          لا توجد غرف محجوزة
        </h3>

        <p className="mt-1 max-w-sm text-sm text-slate-400">
          لم يتم إنشاء أي حجز لهذا الفندق بعد.
        </p>

        {onAddReservation && (
          <button
            type="button"
            onClick={onAddReservation}
            className={`
              mt-5
              inline-flex
              items-center
              gap-2
              rounded-xl
              px-5
              py-2.5
              text-sm
              font-semibold
              shadow-sm
              transition-all
              duration-300
              hover:-translate-y-0.5
              hover:shadow-md
              active:scale-95
              ${hotelColor.button}
            `}
          >
            <Plus size={17} />
            إضافة أول حجز
          </button>
        )}
      </div>
    </div>
  );
}