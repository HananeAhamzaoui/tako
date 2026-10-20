import { useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";

import {
  ArrowRight,
  ArrowLeftRight,
  CalendarDays,
  CalendarCheck,
  CheckCircle2,
  Clock3,
  Plane,
  Users,
  FileText,
  Pencil,
  X,
  Image as ImageIcon,
  Armchair,
  MapPin,
  Eye,
  Sparkles,
  ChevronLeft,
  Info,
  CircleCheck,
  CircleAlert,
  Ticket,
} from "lucide-react";

import api from "../../api";
import { formatDate } from "../../utils/date";

// =====================================================
// IMAGE URL
// =====================================================

const getImageUrl = (image) => {
  if (!image) return "";

  if (image.startsWith("http://") || image.startsWith("https://")) {
    return image;
  }

  const baseURL = api.defaults.baseURL || "";
  const backendURL = baseURL.replace(/\/api\/?$/, "");

  return backendURL + (image.startsWith("/") ? image : "/" + image);
};

// =====================================================
// DURATION
// =====================================================

const getTripDuration = (startDate, endDate) => {
  if (!startDate || !endDate) {
    return { days: 0, nights: 0 };
  }

  const start = new Date(startDate);
  const end = new Date(endDate);

  if (
    Number.isNaN(start.getTime()) ||
    Number.isNaN(end.getTime())
  ) {
    return { days: 0, nights: 0 };
  }

  const difference = end.getTime() - start.getTime();

  if (difference <= 0) {
    return { days: 0, nights: 0 };
  }

  const totalHours = difference / (1000 * 60 * 60);
  const nights = Math.ceil(totalHours / 24);
  const days = Math.max(1, nights + 1);

  return { days, nights };
};

// =====================================================
// LABELS
// =====================================================

const getProgramLabel = (count) => {
  if (count === 0) return "برنامج";
  if (count === 1) return "برنامج";
  if (count === 2) return "برنامجان";
  if (count >= 3 && count <= 10) return "برامج";

  return "برنامج";
};

const getSeatLabel = (count) => {
  if (count === 0) return "مقعد";
  if (count === 1) return "مقعد";
  if (count === 2) return "مقعدان";
  if (count >= 3 && count <= 10) return "مقاعد";

  return "مقعد";
};

// =====================================================
// PROGRAM TYPE STYLES
// =====================================================

const programTypeStyles = {
  عادي: "bg-slate-100 text-slate-700",
  برومو: "bg-[#D17146]/10 text-[#9F4A2A]",
  "برومو ثاني": "bg-orange-100 text-orange-700",
  "برومو ثالث": "bg-red-100 text-red-700",
};

// =====================================================
// REUSABLE SECTION HEADER
// =====================================================

function SectionHeading({
  icon: Icon,
  title,
  description,
  badge,
  color = "orange",
}) {
  const colors = {
    orange: "bg-[#D17146]/10 text-[#D17146]",
    blue: "bg-[#2E72A8]/10 text-[#2E72A8]",
    green: "bg-emerald-50 text-emerald-600",
    slate: "bg-slate-100 text-slate-600",
  };

  return (
    <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 items-center gap-3">
        <div
          className={
            "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl " +
            (colors[color] || colors.orange)
          }
        >
          <Icon size={19} strokeWidth={1.8} />
        </div>

        <div className="min-w-0">
          <h2 className="text-sm font-black text-slate-900 sm:text-base">
            {title}
          </h2>

          {description && (
            <p className="mt-1 text-xs leading-5 text-slate-500">
              {description}
            </p>
          )}
        </div>
      </div>

      {badge && (
        <div className="flex w-fit shrink-0 items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-600">
          {badge}
        </div>
      )}
    </div>
  );
}

// =====================================================
// REUSABLE INFORMATION ITEM
// =====================================================

function InfoItem({
  icon: Icon,
  label,
  value,
  color = "orange",
}) {
  const colors = {
    orange: {
      icon: "bg-[#D17146]/10 text-[#D17146]",
      border: "hover:border-[#D17146]/25",
    },
    blue: {
      icon: "bg-[#2E72A8]/10 text-[#2E72A8]",
      border: "hover:border-[#2E72A8]/25",
    },
    green: {
      icon: "bg-emerald-50 text-emerald-600",
      border: "hover:border-emerald-200",
    },
    slate: {
      icon: "bg-slate-100 text-slate-500",
      border: "hover:border-slate-300",
    },
  };

  const style = colors[color] || colors.orange;

  return (
    <div
      className={
        "flex min-w-0 items-start gap-3 rounded-xl border border-slate-200/70 bg-white p-3 transition " +
        style.border
      }
    >
      <div
        className={
          "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg " +
          style.icon
        }
      >
        <Icon size={17} />
      </div>

      <div className="min-w-0 flex-1">
        <p className="text-xs font-medium text-slate-400">{label}</p>

        <p className="mt-1.5 break-words text-sm font-bold leading-6 text-slate-800">
          {value || "—"}
        </p>
      </div>
    </div>
  );
}

// =====================================================
// STATISTIC CARD
// =====================================================

function StatCard({
  icon: Icon,
  label,
  value,
  description,
  color = "orange",
  loading = false,
}) {
  const themes = {
    orange: {
      background: "bg-[#D17146]/[0.06]",
      icon: "bg-[#D17146]/10 text-[#D17146]",
      number: "text-[#A94E2B]",
      accent: "bg-[#D17146]",
    },
    blue: {
      background: "bg-[#2E72A8]/[0.06]",
      icon: "bg-[#2E72A8]/10 text-[#2E72A8]",
      number: "text-[#2E72A8]",
      accent: "bg-[#2E72A8]",
    },
    green: {
      background: "bg-emerald-50/70",
      icon: "bg-emerald-100 text-emerald-700",
      number: "text-emerald-700",
      accent: "bg-emerald-500",
    },
    slate: {
      background: "bg-slate-50",
      icon: "bg-slate-100 text-slate-600",
      number: "text-slate-800",
      accent: "bg-slate-400",
    },
  };

  const style = themes[color] || themes.orange;

  return (
    <article
      className={
        "relative overflow-hidden rounded-xl border border-slate-200/70 p-3.5 transition hover:shadow-sm " +
        style.background
      }
    >
      <div
        className={
          "absolute right-0 top-4 h-8 w-1 rounded-l-full " +
          style.accent
        }
      />

      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-xs font-semibold leading-5 text-slate-500">
            {label}
          </p>

          <p
            dir="ltr"
            className={"mt-2 text-2xl font-black tracking-tight " + style.number}
          >
            {loading ? "—" : value}
          </p>

          <p className="mt-1 text-[11px] text-slate-500">
            {loading ? "جارٍ تحميل البيانات..." : description}
          </p>
        </div>

        <div
          className={
            "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl " +
            style.icon
          }
        >
          <Icon size={18} strokeWidth={1.8} />
        </div>
      </div>
    </article>
  );
}

// =====================================================
// EMPTY STATE
// =====================================================

function EmptyState({ icon: Icon, title, description }) {
  return (
    <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-5 py-8 text-center">
      <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-white text-slate-300 shadow-sm ring-1 ring-slate-100">
        <Icon size={22} />
      </div>

      <h3 className="mt-3 text-sm font-extrabold text-slate-700">
        {title}
      </h3>

      <p className="mx-auto mt-2 max-w-sm text-xs leading-6 text-slate-400">
        {description}
      </p>
    </div>
  );
}

// =====================================================
// COMPONENT
// =====================================================

export default function TripDetails({
  onBack,
  onEdit,
  canEdit = false,
}) {
  const { id } = useParams();

  // =====================================================
  // IMAGE POPUP STATE
  // =====================================================

  const [previewImage, setPreviewImage] = useState(null);

  // =====================================================
  // GET TRIP
  // =====================================================

  const {
    data: trip,
    isLoading,
    isError,
    error,
  } = useQuery({
    queryKey: ["trip", id],
    queryFn: async () => {
      const response = await api.get("/trips/" + id);
      return response?.data;
    },
    enabled: !!id,
  });

  // =====================================================
  // GET CUSTOMERS
  // =====================================================

  const {
    data: customers = [],
    isLoading: customersLoading,
  } = useQuery({
    queryKey: ["customers", id],
    queryFn: async () => {
      const response = await api.get("/customers/trip/" + id);

      const hotels = Array.isArray(response?.data)
        ? response.data
        : response?.data?.customers ||
        response?.data?.data ||
        [];

      const customers = hotels.flatMap((hotelItem) =>
        Array.isArray(hotelItem?.rooms)
          ? hotelItem.rooms.flatMap((room) =>
            Array.isArray(room?.customers)
              ? room.customers
              : [],
          )
          : [],
      );

      return customers;
    },
    enabled: !!id,
  });

  // =====================================================
  // SEAT STATISTICS
  // =====================================================

  const totalSeats = Number(trip?.bookedSeats || 0);

  const customerCount = Array.isArray(customers)
    ? customers.length
    : 0;

  const freeSeats = Math.max(totalSeats - customerCount, 0);

  const occupancyPercentage =
    totalSeats > 0
      ? Math.min((customerCount / totalSeats) * 100, 100)
      : 0;

  // =====================================================
  // BACK
  // =====================================================

  const handleBack = () => {
    onBack?.();
  };

  // =====================================================
  // EDIT
  // =====================================================

  const handleEdit = () => {
    if (!canEdit || !trip) return;
    onEdit?.(trip);
  };

  // =====================================================
  // PROGRAMS
  // =====================================================

  const programs = useMemo(() => {
    if (!Array.isArray(trip?.programs)) {
      return [];
    }

    return trip.programs
      .slice()
      .sort(
        (a, b) =>
          Number(a?.number || 0) -
          Number(b?.number || 0),
      );
  }, [trip?.programs]);

  const programCount = programs.length;
  const bookedSeats = Number(trip?.bookedSeats || 0);

  // =====================================================
  // DURATION
  // =====================================================

  const duration = getTripDuration(
    trip?.startDate,
    trip?.endDate,
  );

  // =====================================================
  // LOADING
  // =====================================================

  if (isLoading) {
    return (
      <div
        dir="rtl"
        className="min-h-full bg-[#F4F7FB] p-3 sm:p-5 lg:p-7"
      >
        <div className="mx-auto max-w-[1500px] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="h-1 bg-gradient-to-l from-[#D17146] to-[#2E72A8]" />

          <div className="px-6 py-16 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl bg-[#D17146]/10 text-[#D17146]">
              <Plane size={26} className="animate-pulse" />
            </div>

            <h2 className="mt-4 text-sm font-black text-slate-800">
              جاري تحميل الرحلة
            </h2>

            <p className="mt-2 text-xs text-slate-400">
              يرجى الانتظار، يتم تجهيز تفاصيل الرحلة...
            </p>

            <div className="mx-auto mt-5 h-1.5 max-w-xs overflow-hidden rounded-full bg-slate-100">
              <div className="h-full w-2/3 animate-pulse rounded-full bg-[#D17146]" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =====================================================
  // ERROR / NOT FOUND
  // =====================================================

  if (isError || !trip) {
    console.error("Trip details error:", error);

    return (
      <div
        dir="rtl"
        className="min-h-full bg-[#F4F7FB] p-3 sm:p-5 lg:p-7"
      >
        <div className="mx-auto max-w-[1500px] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="h-1 bg-gradient-to-l from-[#D17146] to-[#2E72A8]" />

          <div className="px-6 py-14 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-red-50 text-red-500">
              <CircleAlert size={24} />
            </div>

            <h2 className="mt-4 text-sm font-black text-slate-800">
              الرحلة غير موجودة
            </h2>

            <p className="mt-2 text-xs leading-6 text-slate-500">
              تعذر العثور على الرحلة المطلوبة. يرجى العودة إلى قائمة الرحلات.
            </p>

            <button
              type="button"
              onClick={handleBack}
              className="mt-6 inline-flex items-center justify-center gap-2 rounded-lg bg-[#D17146] px-4 py-2.5 text-xs font-extrabold text-white transition hover:bg-[#BD5D36]"
            >
              <ArrowRight size={15} />
              العودة إلى الرحلات
            </button>
          </div>
        </div>
      </div>
    );
  }

  // =====================================================
  // FLIGHT DATA
  // =====================================================

  const outbound = Array.isArray(trip?.route?.outbound)
    ? trip.route.outbound
    : [];

  const inbound = Array.isArray(trip?.route?.inbound)
    ? trip.route.inbound
    : [];

  // =====================================================
  // FLIGHT SECTION
  // =====================================================

  const renderFlightSection = (title, flights, direction) => {
    const isOutbound = direction === "outbound";

    const theme = isOutbound
      ? {
        icon: "bg-[#D17146]/10 text-[#D17146]",
        badge: "bg-[#D17146]/10 text-[#A94E2B]",
        line: "border-[#D17146]/30",
        dot: "border-[#D17146]",
        routeIcon: "bg-[#D17146] text-white",
        time: "text-[#A94E2B]",
        panel: "bg-[#FFF9F6]",
      }
      : {
        icon: "bg-[#2E72A8]/10 text-[#2E72A8]",
        badge: "bg-[#2E72A8]/10 text-[#2E72A8]",
        line: "border-[#2E72A8]/30",
        dot: "border-[#2E72A8]",
        routeIcon: "bg-[#2E72A8] text-white",
        time: "text-[#2E72A8]",
        panel: "bg-[#F5F9FD]",
      };

    return (
      <div className="mb-6 last:mb-0">
        {/* ROUTE HEADER */}

        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className={
                "flex h-10 w-10 items-center justify-center rounded-xl " +
                theme.icon
              }
            >
              {isOutbound ? (
                <Plane size={19} />
              ) : (
                <ArrowLeftRight size={19} />
              )}
            </div>

            <div>
              <h3 className="text-sm font-black text-slate-900">
                {title}
              </h3>

              <p className="mt-1 text-xs text-slate-500">
                {isOutbound
                  ? "تفاصيل رحلة الذهاب"
                  : "تفاصيل رحلة الإياب"}
              </p>
            </div>
          </div>

          <span
            className={
              "rounded-lg px-3 py-1.5 text-xs font-extrabold " +
              theme.badge
            }
          >
            {flights.length}{" "}
            {flights.length === 1 ? "رحلة" : "رحلات"}
          </span>
        </div>

        {flights.length === 0 ? (
          <EmptyState
            icon={Plane}
            title="لا توجد رحلات محددة"
            description="لم تتم إضافة تفاصيل هذا المسار بعد."
          />
        ) : (
          <div className="space-y-3">
            {flights.map((flight, index) => (
              <article
                key={flight?._id || direction + "-" + index}
                className="overflow-hidden rounded-xl border border-slate-200/80 bg-white transition hover:border-slate-300 hover:shadow-sm"
              >
                {/* FLIGHT HEADER */}

                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-slate-50/80 px-3.5 py-3 sm:px-4">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <div
                      className={
                        "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-xs font-black " +
                        theme.icon
                      }
                    >
                      {String(index + 1).padStart(2, "0")}
                    </div>

                    <div className="min-w-0">
                      <p className="text-[10px] font-medium text-slate-400">
                        مقطع الرحلة {index + 1}
                      </p>

                      <div
                        dir="rtl"
                        className="mt-1 flex flex-wrap items-center gap-2"
                      >
                        <span className="text-sm font-black text-slate-900">
                          {flight?.from || "—"}
                        </span>

                        <ArrowLeftRight
                          size={13}
                          className="shrink-0 text-[#D17146]"
                        />

                        <span className="text-sm font-black text-slate-900">
                          {flight?.to || "—"}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-2">
                    <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#2E72A8]/10 text-[#2E72A8]">
                      <Ticket size={14} />
                    </div>

                    <div>
                      <p className="text-[10px] text-slate-400">
                        رقم الطائرة
                      </p>

                      <p
                        dir="ltr"
                        className="mt-0.5 text-left text-xs font-black tracking-wide text-slate-800"
                      >
                        {flight?.pnr || "—"}
                      </p>
                    </div>
                  </div>
                </div>

                {/* AIRPORT ROUTE
                    RTL: FROM on the RIGHT, TO on the LEFT.
                    Explicit direction here overrides the global RTL layout.
                */}

                <div className={"px-3.5 py-5 sm:px-5 " + theme.panel}>
                  <div
                    dir="rtl"
                    className="grid grid-cols-[minmax(0,1fr)_44px_minmax(0,1fr)] items-center gap-2 sm:grid-cols-[minmax(0,1fr)_80px_minmax(0,1fr)] sm:gap-4"
                  >
                    {/* FROM — RIGHT SIDE */}

                    <div className="min-w-0 text-right">
                      <div className="flex items-center justify-start gap-1.5 text-[11px] text-slate-500">
                        <MapPin size={13} className="shrink-0" />
                        <span>المغادرة / From</span>
                      </div>

                      <p className="mt-2 break-words text-xl font-black leading-tight text-slate-900 sm:text-2xl">
                        {flight?.from || "—"}
                      </p>

                      <p className="mt-2 text-[11px] text-slate-500">
                        {formatDate(flight?.date) || "التاريخ غير محدد"}
                      </p>

                      <p
                        dir="rtl"
                        className={"mt-1 text-sm font-black " + theme.time}
                      >
                        {formatDate(flight?.departureTime) || "—"}
                      </p>
                    </div>

                    {/* ROUTE VISUAL */}

                    <div
                      dir="ltr"
                      className="flex w-full flex-col items-center gap-2"
                    >
                      <div
                        className={
                          "flex h-9 w-9 items-center justify-center rounded-full shadow-sm " +
                          theme.routeIcon
                        }
                      >
                        <Plane size={16} className="-rotate-45" />
                      </div>

                      <div className="relative flex w-full items-center">
                        <div
                          className={
                            "h-px flex-1 border-t-2 border-dashed " +
                            theme.line
                          }
                        />

                        <div
                          className={
                            "absolute left-0 h-2 w-2 rounded-full border-2 bg-white " +
                            theme.dot
                          }
                        />

                        <div
                          className={
                            "absolute right-0 h-2 w-2 rounded-full border-2 bg-white " +
                            theme.dot
                          }
                        />
                      </div>

                      <span className="text-[9px] font-semibold text-slate-400">
                        Flight
                      </span>
                    </div>

                    {/* TO — LEFT SIDE */}

                    <div className="min-w-0 text-left">
                      <div className="flex items-center justify-end gap-1.5 text-[11px] text-slate-500">
                        <span>الوصول / To</span>
                        <MapPin size={13} className="shrink-0" />
                      </div>

                      <p className="mt-2 break-words text-xl font-black leading-tight text-slate-900 sm:text-2xl">
                        {flight?.to || "—"}
                      </p>

                      <p className="mt-2 text-[11px] text-slate-500">
                        {formatDate(flight?.date) || "التاريخ غير محدد"}
                      </p>

                      <p
                        dir="rtl"
                        className={"mt-1 text-sm font-black " + theme.time}
                      >
                        {formatDate(flight?.arrivalTime) || "—"}
                      </p>
                    </div>
                  </div>
                </div>

                {/* No repeated date/time/PNR statistics here.
                    These details are already shown above. */}
              </article>
            ))}
          </div>
        )}
      </div>
    );
  };

  // =====================================================
  // UI
  // =====================================================

  return (
    <>
      <div
        dir="rtl"
        className="min-h-full bg-[#F4F7FB] p-3 sm:p-4 lg:p-6"
      >
        <div className="mx-auto max-w-[1500px] space-y-4">

          {/* =====================================================
              COMPACT TRIP HEADER
          ===================================================== */}

          <header className="relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
            <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-l from-[#2E72A8] to-[#D17146]" />

            <div className="relative space-y-3.5 p-3.5 sm:p-4">
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={handleBack}
                  className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[11px] font-semibold text-slate-600 transition hover:bg-slate-50 hover:text-[#2E72A8]"
                >
                  <ArrowRight size={14} />
                  العودة إلى الرحلات
                </button>

                <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-50 px-2.5 py-1.5 text-[10px] font-semibold text-slate-500">
                  <CircleCheck size={12} className="text-emerald-600" />
                  تفاصيل الرحلة
                </span>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0 flex-1">
                  <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
                    <span className="rounded-md bg-[#D17146]/10 px-2 py-1 text-[10px] font-bold text-[#A94E2B]">
                      إدارة الرحلات
                    </span>

                    {trip?.airline && (
                      <span className="rounded-md bg-[#2E72A8]/10 px-2 py-1 text-[10px] font-bold text-[#2E72A8]">
                        {trip.airline}
                      </span>
                    )}
                  </div>

                  <h1
                    dir="ltr"
                    lang="fr"
                    className="break-words text-left text-lg font-bold leading-snug text-slate-800 sm:text-xl"
                  >
                    {trip?.name || "Trip without a name"}
                  </h1>

                  <p className="mt-1 text-[11px] leading-5 text-slate-500">
                    جميع المعلومات المتعلقة بالرحلة ومواعيد الطيران والمقاعد والبرامج المرتبطة بها.
                  </p>
                </div>

                {canEdit && (
                  <button
                    type="button"
                    onClick={handleEdit}
                    className="inline-flex shrink-0 items-center justify-center gap-1.5 self-start rounded-lg bg-[#D17146] px-3 py-2 text-[11px] font-bold text-white transition hover:bg-[#BD5D36]"
                  >
                    <Pencil size={13} />
                    تعديل الرحلة
                    <ChevronLeft size={13} />
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <div className="flex min-w-0 items-center gap-2.5 rounded-xl border border-orange-100 bg-orange-50/60 px-3 py-2.5">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-[#D17146] shadow-sm">
                    <CalendarDays size={15} />
                  </div>

                  <div className="min-w-0">
                    <p className="text-[10px] font-medium text-slate-500">
                      تاريخ بداية الرحلة
                    </p>

                    <p className="mt-1 break-words text-xs font-bold leading-5 text-slate-800">
                      {formatDate(trip?.startDate) || "غير محدد"}
                    </p>
                  </div>
                </div>

                <div className="flex min-w-0 items-center gap-2.5 rounded-xl border border-blue-100 bg-blue-50/60 px-3 py-2.5">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-[#2E72A8] shadow-sm">
                    <Clock3 size={15} />
                  </div>

                  <div className="min-w-0">
                    <p className="text-[10px] font-medium text-slate-500">
                      مدة الرحلة
                    </p>

                    <p className="mt-1 text-xs font-bold leading-5 text-slate-800">
                      {duration.days > 0
                        ? `${duration.days} أيام · ${duration.nights} ليالٍ`
                        : "المدة غير محددة"}
                    </p>
                  </div>
                </div>

                <div className="flex min-w-0 items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2.5">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-slate-600 shadow-sm">
                    <Plane size={15} />
                  </div>

                  <div className="min-w-0">
                    <p className="text-[10px] font-medium text-slate-500">
                      شركة الطيران
                    </p>

                    <p className="mt-1 break-words text-xs font-bold leading-5 text-slate-800">
                      {trip?.airline || "غير محددة"}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </header>

          {/* =====================================================
              NOTES
          ===================================================== */}

          {Array.isArray(trip?.notes) && trip.notes.length > 0 && (
            <section className="overflow-hidden rounded-2xl border border-[#D17146]/15 bg-white shadow-sm">
              <div className="border-b border-[#D17146]/10 bg-[#FFF9F5] px-4 py-4 sm:px-5">
                <SectionHeading
                  icon={FileText}
                  title="ملاحظات الرحلة"
                  description="التعليمات والمعلومات المهمة الخاصة بهذه الرحلة"
                  color="orange"
                  badge={
                    <>
                      <FileText size={13} className="text-[#D17146]" />
                      {trip.notes.length} ملاحظات
                    </>
                  }
                />
              </div>

              <div className="grid gap-2.5 p-3.5 sm:grid-cols-2 sm:p-4">
                {trip.notes.map((note, index) => (
                  <div
                    key={note + "-" + index}
                    className="flex items-start gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3 transition hover:border-[#D17146]/20 hover:bg-[#FFF9F5]"
                  >
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-[10px] font-black text-[#D17146] shadow-sm ring-1 ring-slate-100">
                      {String(index + 1).padStart(2, "0")}
                    </div>

                    <p className="min-w-0 flex-1 whitespace-pre-wrap break-words text-sm leading-6 text-slate-700">
                      {note}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* =====================================================
              ALL STATISTICS IN ONE SECTION
              No separate overview / seat occupancy sections.
          ===================================================== */}

          <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
            <div className="border-b border-slate-100 px-4 py-4 sm:px-5">
              <SectionHeading
                icon={Sparkles}
                title="إحصائيات الرحلة"
                description="ملخص البرامج والمقاعد ونسبة الإشغال في مكان واحد"
                color="slate"
                badge={
                  <>
                    <Info size={13} className="text-[#2E72A8]" />
                    ملخص الرحلة
                  </>
                }
              />
            </div>

            <div className="space-y-4 p-3.5 sm:p-4">
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard
                  icon={FileText}
                  label="البرامج المرتبطة"
                  value={programCount}
                  description={getProgramLabel(programCount)}
                  color="orange"
                />

                <StatCard
                  icon={Armchair}
                  label="إجمالي المقاعد"
                  value={bookedSeats}
                  description={getSeatLabel(bookedSeats)}
                  color="blue"
                />

                <StatCard
                  icon={Users}
                  label="المعتمرون المسجلون"
                  value={customerCount}
                  description={getSeatLabel(customerCount)}
                  color="slate"
                  loading={customersLoading}
                />

                <StatCard
                  icon={CheckCircle2}
                  label="المقاعد الشاغرة"
                  value={freeSeats}
                  description={getSeatLabel(freeSeats)}
                  color="green"
                  loading={customersLoading}
                />
              </div>

              {/* OCCUPANCY PROGRESS: same section, no repeated count cards */}

              <div className="rounded-xl border border-slate-200/70 bg-slate-50/60 p-3.5">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#2E72A8]/10 text-[#2E72A8]">
                      <CheckCircle2 size={17} />
                    </div>

                    <div>
                      <p className="text-xs font-extrabold text-slate-800">
                        نسبة إشغال الرحلة
                      </p>

                      <p className="mt-1 text-[11px] text-slate-400">
                        نسبة المقاعد المستخدمة من إجمالي المقاعد
                      </p>
                    </div>
                  </div>

                  <span
                    dir="ltr"
                    className="rounded-lg bg-[#2E72A8]/10 px-3 py-1.5 text-sm font-black text-[#2E72A8]"
                  >
                    {customersLoading
                      ? "—"
                      : Math.round(occupancyPercentage) + "%"}
                  </span>
                </div>

                <div
                  className="h-2.5 overflow-hidden rounded-full bg-slate-200/70"
                  role="progressbar"
                  aria-valuenow={
                    customersLoading
                      ? 0
                      : Math.round(occupancyPercentage)
                  }
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label="نسبة إشغال المقاعد"
                >
                  <div
                    className="h-full rounded-full bg-gradient-to-l from-[#2E72A8] to-[#D17146] transition-all duration-500"
                    style={{
                      width:
                        (customersLoading ? 0 : occupancyPercentage) + "%",
                    }}
                  />
                </div>
              </div>
            </div>
          </section>

          {/* =====================================================
              TRIP INFORMATION
              Dates and airline only; seat statistics are above.
          ===================================================== */}

          <section className="rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-sm sm:p-4">
            <SectionHeading
              icon={CalendarCheck}
              title="معلومات الرحلة"
              description="التواريخ والتفاصيل الأساسية"
              color="orange"
            />

            <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
              <InfoItem
                icon={CalendarDays}
                label="تاريخ بداية الرحلة"
                value={formatDate(trip?.startDate)}
                color="orange"
              />

              <InfoItem
                icon={CalendarCheck}
                label="تاريخ نهاية الرحلة"
                value={formatDate(trip?.endDate)}
                color="blue"
              />

              <InfoItem
                icon={Plane}
                label="شركة الطيران"
                value={trip?.airline || "—"}
                color="orange"
              />
            </div>
          </section>

          {/* =====================================================
              FLIGHT ROUTE
          ===================================================== */}

          <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-sm sm:p-4">
            <SectionHeading
              icon={Plane}
              title="مسار الرحلة"
              description="تفاصيل رحلات الذهاب والإياب ومواعيدها"
              color="orange"
              badge={
                <>
                  <Plane size={13} className="text-[#D17146]" />
                  {outbound.length + inbound.length} رحلات جوية
                </>
              }
            />

            <div className="space-y-5">
              {renderFlightSection("الذهاب", outbound, "outbound")}

              <div className="border-t border-dashed border-slate-200" />

              {renderFlightSection("الإياب", inbound, "inbound")}
            </div>
          </section>

          {/* =====================================================
              PROGRAMS
          ===================================================== */}

          <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
            <div className="border-b border-slate-100 px-4 py-4 sm:px-5">
              <SectionHeading
                icon={FileText}
                title="البرامج المرتبطة"
                description="استعراض البرامج والصور المرتبطة بهذه الرحلة"
                color="orange"
                badge={
                  <>
                    <FileText size={13} className="text-[#D17146]" />
                    {programCount} {getProgramLabel(programCount)}
                  </>
                }
              />
            </div>

            <div className="p-3.5 sm:p-4">
              {programCount === 0 ? (
                <EmptyState
                  icon={FileText}
                  title="لا توجد برامج مرتبطة"
                  description="لم تتم إضافة أي برامج إلى هذه الرحلة حتى الآن."
                />
              ) : (
                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-3">
                  {programs.map((program, index) => {
                    const imageUrl = getImageUrl(program?.image);

                    const typeClass =
                      programTypeStyles[program?.type] ||
                      "bg-slate-100 text-slate-600";

                    return (
                      <article
                        key={
                          program?.tripProgramId ||
                          program?._id ||
                          index
                        }
                        className="group overflow-hidden rounded-xl border border-slate-200/80 bg-white transition duration-300 hover:border-[#D17146]/30 hover:shadow-md"
                      >
                        {/* PROGRAM IMAGE */}

                        <div
                          className={
                            "relative overflow-hidden bg-slate-100 " +
                            (imageUrl ? "cursor-pointer" : "")
                          }
                          onClick={() => {
                            if (imageUrl) {
                              setPreviewImage({
                                url: imageUrl,
                                name: program?.name || "برنامج",
                              });
                            }
                          }}
                        >
                          {imageUrl ? (
                            <img
                              src={imageUrl}
                              alt={program?.name || "برنامج"}
                              className="h-44 w-full object-cover transition duration-500 group-hover:scale-105"
                              onError={(e) => {
                                console.error(
                                  "PROGRAM IMAGE ERROR:",
                                  imageUrl,
                                );

                                e.currentTarget.style.display = "none";
                              }}
                            />
                          ) : (
                            <div className="flex h-44 items-center justify-center bg-gradient-to-br from-[#F4F7FB] via-white to-[#2E72A8]/10">
                              <div className="text-center">
                                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-white text-slate-300 shadow-sm">
                                  <ImageIcon size={24} />
                                </div>

                                <p className="mt-3 text-xs font-semibold text-slate-400">
                                  لا توجد صورة للبرنامج
                                </p>
                              </div>
                            </div>
                          )}

                          {imageUrl && (
                            <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-slate-950/0 transition duration-300 group-hover:bg-slate-950/35">
                              <span className="flex translate-y-3 items-center gap-2 rounded-lg bg-white px-3 py-2 text-xs font-extrabold text-slate-800 opacity-0 shadow-lg transition duration-300 group-hover:translate-y-0 group-hover:opacity-100">
                                <Eye size={14} />
                                عرض الصورة
                              </span>
                            </div>
                          )}

                          <div className="absolute right-2.5 top-2.5 flex items-center gap-1.5 rounded-lg border border-white/20 bg-slate-950/75 px-2.5 py-1.5 text-[11px] font-extrabold text-white shadow backdrop-blur-md">
                            <FileText size={12} />
                            #{program?.number || index + 1}
                          </div>

                          {program?.type && (
                            <div className="absolute bottom-2.5 right-2.5">
                              <span
                                className={
                                  "inline-flex rounded-md px-2.5 py-1 text-[10px] font-extrabold shadow-sm " +
                                  typeClass
                                }
                              >
                                {program.type}
                              </span>
                            </div>
                          )}
                        </div>

                        {/* PROGRAM INFORMATION */}

                        <div className="p-3.5">
                          <div className="flex items-start gap-2.5">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#D17146]/10 text-[#D17146] transition group-hover:bg-[#D17146] group-hover:text-white">
                              <FileText size={16} />
                            </div>

                            <div className="min-w-0 flex-1">
                              <h3 className="break-words text-sm font-extrabold leading-6 text-slate-900">
                                {program?.name || "برنامج بدون اسم"}
                              </h3>

                              <p className="mt-1 text-xs text-slate-400">
                                البرنامج رقم {program?.number || index + 1}
                              </p>
                            </div>
                          </div>

                          <div className="mt-4 flex items-center justify-between gap-3 border-t border-slate-100 pt-3">
                            <span className="text-xs font-medium text-slate-400">
                              رقم البرنامج
                            </span>

                            <span
                              dir="ltr"
                              className="rounded-md bg-slate-50 px-2.5 py-1.5 text-xs font-black text-slate-700 ring-1 ring-slate-100"
                            >
                              #{program?.number || index + 1}
                            </span>
                          </div>

                          {imageUrl && (
                            <button
                              type="button"
                              onClick={() => {
                                setPreviewImage({
                                  url: imageUrl,
                                  name: program?.name || "برنامج",
                                });
                              }}
                              className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg border border-[#2E72A8]/15 bg-[#2E72A8]/5 px-3 py-2.5 text-xs font-bold text-[#2E72A8] transition hover:bg-[#2E72A8]/10"
                            >
                              <Eye size={14} />
                              معاينة صورة البرنامج
                            </button>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          </section>

          {/* =====================================================
              BOTTOM ACTIONS
          ===================================================== */}

          <footer className="flex flex-col gap-2.5 border-t border-slate-200 pt-4 sm:flex-row sm:items-center sm:justify-between">
            <button
              type="button"
              onClick={handleBack}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-600 transition hover:border-[#2E72A8]/30 hover:bg-[#2E72A8]/5 hover:text-[#2E72A8] sm:min-w-44"
            >
              <ArrowRight size={15} />
              العودة إلى الرحلات
            </button>

            {canEdit && (
              <button
                type="button"
                onClick={handleEdit}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#D17146] px-4 py-2.5 text-xs font-extrabold text-white transition hover:bg-[#BD5D36] sm:min-w-44"
              >
                <Pencil size={15} />
                تعديل الرحلة
              </button>
            )}
          </footer>
        </div>
      </div>

      {/* =====================================================
          PROGRAM IMAGE POPUP
      ===================================================== */}

      {previewImage && (
        <div
          dir="rtl"
          className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/80 p-3 backdrop-blur-sm sm:p-5"
          onClick={() => {
            setPreviewImage(null);
          }}
        >
          <div
            className="flex max-h-[94vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-white/10 bg-white shadow-2xl"
            onClick={(e) => {
              e.stopPropagation();
            }}
          >
            {/* POPUP HEADER */}

            <div className="flex items-center justify-between gap-3 border-b border-slate-100 bg-white px-3.5 py-3.5 sm:px-5">
              <div className="flex min-w-0 items-center gap-2.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#D17146]/10 text-[#D17146]">
                  <ImageIcon size={17} />
                </div>

                <div className="min-w-0">
                  <p className="text-[10px] font-semibold text-slate-400">
                    معاينة صورة البرنامج
                  </p>

                  <h3 className="mt-1 truncate text-sm font-extrabold text-slate-900">
                    {previewImage.name}
                  </h3>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setPreviewImage(null);
                }}
                aria-label="إغلاق الصورة"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600 transition hover:bg-red-50 hover:text-red-600"
              >
                <X size={18} />
              </button>
            </div>

            {/* IMAGE */}

            <div className="flex min-h-40 max-h-[78vh] items-center justify-center overflow-auto bg-slate-950 p-3 sm:p-5">
              <img
                src={previewImage.url}
                alt={previewImage.name}
                className="max-h-[72vh] max-w-full rounded-lg object-contain"
              />
            </div>

            {/* IMAGE FOOTER */}

            <div className="flex items-center justify-between gap-3 border-t border-slate-100 bg-white px-3.5 py-3 sm:px-5">
              <p className="min-w-0 truncate text-xs font-bold text-slate-700">
                {previewImage.name}
              </p>

              <button
                type="button"
                onClick={() => {
                  setPreviewImage(null);
                }}
                className="shrink-0 rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-bold text-slate-600 transition hover:bg-slate-50"
              >
                إغلاق
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
