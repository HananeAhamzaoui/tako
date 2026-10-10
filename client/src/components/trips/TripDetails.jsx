import { useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";

import {
  ArrowRight,
  Clock3,
  Plane,
  Users,
  FileText,
  Pencil,
  X,
  Image as ImageIcon,
  CalendarDays,
  CalendarCheck,
  CheckCircle2,
  Armchair,
  MapPin,
  ArrowLeftRight,
  Eye,
  Sparkles,
} from "lucide-react";

import api from "../../api";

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

  return `${backendURL}${image.startsWith("/") ? image : `/${image}`} `;
};

// =====================================================
// FORMAT DATE
// =====================================================

const formatDateTime = (date) => {
  if (!date) return "—";

  const value = new Date(date);

  if (Number.isNaN(value.getTime())) return "—";

  return value.toLocaleString("ar-MA", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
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
// REUSABLE UI
// =====================================================

function SectionHeading({
  icon: Icon,
  title,
  description,
  badge,
}) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-center gap-3">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#D17146]/10 text-[#D17146] ring-1 ring-[#D17146]/10">
          <Icon size={21} strokeWidth={1.8} />
        </div>

        <div className="min-w-0">
          <h2 className="text-base font-extrabold text-slate-900 sm:text-lg">
            {title}
          </h2>

          {description && (
            <p className="mt-1 text-xs leading-5 text-slate-500 sm:text-sm">
              {description}
            </p>
          )}
        </div>
      </div>

      {badge && (
        <div className="flex w-fit items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-bold text-slate-600">
          {badge}
        </div>
      )}
    </div>
  );
}

function InfoItem({
  icon: Icon,
  label,
  value,
  accent = "slate",
}) {
  const accentStyles = {
    slate: "bg-slate-100 text-slate-500",
    orange: "bg-[#D17146]/10 text-[#D17146]",
    blue: "bg-[#2E72A8]/10 text-[#2E72A8]",
    green: "bg-emerald-50 text-emerald-600",
  };

  return (
    <div className="group flex min-w-0 items-start gap-3 rounded-2xl border border-slate-100 bg-slate-50/80 p-4 transition duration-200 hover:border-slate-200 hover:bg-white">
      <div
        className={`flex h - 10 w - 10 shrink - 0 items - center justify - center rounded - xl ${accentStyles[accent] || accentStyles.slate
          } `}
      >
        <Icon size={18} />
      </div>

      <div className="min-w-0 flex-1">
        <p className="text-xs font-medium text-slate-400">{label}</p>

        <p className="mt-2 break-words text-sm font-bold leading-6 text-slate-800">
          {value || "—"}
        </p>
      </div>
    </div>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
  description,
  theme = "orange",
  loading = false,
}) {
  const themes = {
    orange: {
      icon: "bg-[#D17146]/10 text-[#D17146]",
      border: "before:bg-[#D17146]",
      glow: "group-hover:bg-[#D17146]/[0.04]",
      value: "text-slate-900",
    },
    blue: {
      icon: "bg-[#2E72A8]/10 text-[#2E72A8]",
      border: "before:bg-[#2E72A8]",
      glow: "group-hover:bg-[#2E72A8]/[0.04]",
      value: "text-slate-900",
    },
    green: {
      icon: "bg-emerald-50 text-emerald-600",
      border: "before:bg-emerald-500",
      glow: "group-hover:bg-emerald-50/70",
      value: "text-emerald-700",
    },
    slate: {
      icon: "bg-slate-100 text-slate-600",
      border: "before:bg-slate-300",
      glow: "group-hover:bg-slate-50",
      value: "text-slate-900",
    },
  };

  const style = themes[theme] || themes.orange;

  return (
    <div
      className={`group relative isolate overflow - hidden rounded - 2xl border border - slate - 200 / 80 bg - white p - 5 shadow - [0_4px_20px_rgba(15, 23, 42, 0.025)] transition duration - 300 before:absolute before: bottom - 0 before: right - 0 before: top - 0 before: w - 1 before: content - [''] hover: -translate - y - 1 hover: shadow - [0_12px_30px_rgba(15, 23, 42, 0.07)] ${style.border} ${style.glow} `}
    >
      <div className="relative flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-slate-500">
            {label}
          </p>

          <p
            className={`mt - 4 text - 3xl font - black tracking - tight ${style.value} `}
            dir="ltr"
          >
            {loading ? "—" : value}
          </p>

          {description && (
            <p className="mt-2 text-xs leading-5 text-slate-400">
              {loading ? "جارٍ تحميل البيانات..." : description}
            </p>
          )}
        </div>

        <div
          className={`flex h - 12 w - 12 shrink - 0 items - center justify - center rounded - 2xl transition duration - 300 group - hover: scale - 105 ${style.icon} `}
        >
          <Icon size={22} strokeWidth={1.8} />
        </div>
      </div>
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
      const response = await api.get(`/trips/${id} `);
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
      const response = await api.get(`/customers/trip/${id} `);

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

  // =====================================================
  // SEATS
  // =====================================================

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
        className="min-h-full bg-[#F6F8FB] p-4 sm:p-6 lg:p-8"
      >
        <div className="mx-auto max-w-[1500px] overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
          <div className="h-2 animate-pulse bg-gradient-to-l from-[#D17146] via-[#E5A183] to-[#2E72A8]" />

          <div className="px-6 py-20 text-center sm:px-10">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#D17146]/10 text-[#D17146]">
              <Clock3
                size={28}
                className="animate-pulse"
              />
            </div>

            <h2 className="mt-5 text-lg font-extrabold text-slate-800">
              جاري تحميل الرحلة
            </h2>

            <p className="mt-2 text-sm text-slate-400">
              يرجى الانتظار، يتم تجهيز تفاصيل الرحلة...
            </p>

            <div className="mx-auto mt-6 h-1.5 max-w-xs overflow-hidden rounded-full bg-slate-100">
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
        className="min-h-full bg-[#F6F8FB] p-4 sm:p-6 lg:p-8"
      >
        <div className="mx-auto max-w-[1500px] overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
          <div className="h-2 bg-gradient-to-l from-[#D17146] to-[#2E72A8]" />

          <div className="px-6 py-16 text-center sm:px-10">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
              <FileText size={28} />
            </div>

            <h2 className="mt-5 text-xl font-black text-slate-800">
              الرحلة غير موجودة
            </h2>

            <p className="mt-2 text-sm leading-6 text-slate-500">
              تعذر العثور على الرحلة المطلوبة. يرجى العودة إلى قائمة الرحلات.
            </p>

            <button
              type="button"
              onClick={handleBack}
              className="mt-7 inline-flex items-center justify-center gap-2 rounded-xl bg-[#D17146] px-6 py-3 text-sm font-bold text-white shadow-lg shadow-[#D17146]/20 transition hover:-translate-y-0.5 hover:bg-[#BD5D36]"
            >
              <ArrowRight size={17} />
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

  const renderFlightSection = (
    title,
    flights,
    direction,
  ) => {
    const isOutbound = direction === "outbound";

    return (
      <div className="mb-8 last:mb-0">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className={`flex h - 11 w - 11 items - center justify - center rounded - 2xl ${isOutbound
                  ? "bg-[#D17146]/10 text-[#D17146]"
                  : "bg-[#2E72A8]/10 text-[#2E72A8]"
                } `}
            >
              {isOutbound ? (
                <Plane size={20} />
              ) : (
                <ArrowLeftRight size={20} />
              )}
            </div>

            <div>
              <h3 className="text-base font-extrabold text-slate-900">
                {title}
              </h3>

              <p className="mt-1 text-xs text-slate-400">
                {isOutbound
                  ? "تفاصيل رحلة الذهاب"
                  : "تفاصيل رحلة الإياب"}
              </p>
            </div>
          </div>

          <span
            className={`rounded - xl px - 3.5 py - 2 text - xs font - bold ${isOutbound
                ? "bg-[#D17146]/10 text-[#A94E2B]"
                : "bg-[#2E72A8]/10 text-[#2E72A8]"
              } `}
          >
            {flights.length}{" "}
            {flights.length === 1 ? "رحلة" : "رحلات"}
          </span>
        </div>

        {flights.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 px-5 py-10 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-slate-300 shadow-sm">
              <Plane size={23} />
            </div>

            <p className="mt-3 text-sm font-semibold text-slate-500">
              لا توجد رحلات محددة
            </p>

            <p className="mt-1 text-xs text-slate-400">
              لم تتم إضافة تفاصيل هذا المسار بعد.
            </p>
          </div>
        ) : (
          <div className="space-y-5">
            {flights.map((flight, index) => (
              <article
                key={`${direction} -${index} `}
                className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_4px_18px_rgba(15,23,42,0.025)] transition duration-200 hover:border-slate-300 hover:shadow-[0_10px_28px_rgba(15,23,42,0.06)]"
              >
                {/* FLIGHT CARD HEADER */}

                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 bg-gradient-to-l from-slate-50 to-white px-5 py-4 sm:px-6">
                  <div className="flex min-w-0 items-center gap-3">
                    <div
                      className={`flex h - 10 w - 10 shrink - 0 items - center justify - center rounded - xl text - sm font - black ${isOutbound
                          ? "bg-[#D17146]/10 text-[#D17146]"
                          : "bg-[#2E72A8]/10 text-[#2E72A8]"
                        } `}
                    >
                      {String(index + 1).padStart(2, "0")}
                    </div>

                    <div className="min-w-0">
                      <p className="text-[11px] font-medium text-slate-400">
                        الرحلة رقم {index + 1}
                      </p>

                      <h4 className="mt-1 break-words text-sm font-extrabold text-slate-900 sm:text-base">
                        {flight?.from || "—"}
                        <span className="mx-2 inline-flex text-[#D17146]">
                          <ArrowLeftRight size={15} />
                        </span>
                        {flight?.to || "—"}
                      </h4>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 rounded-xl border border-slate-200/80 bg-white px-3 py-2">
                    <FileText
                      size={15}
                      className="text-[#2E72A8]"
                    />

                    <div>
                      <p className="text-[10px] text-slate-400">
                        رقم الطائرة
                      </p>

                      <p
                        dir="ltr"
                        className="mt-0.5 text-left text-sm font-extrabold tracking-wide text-slate-800"
                      >
                        {flight?.pnr || "—"}
                      </p>
                    </div>
                  </div>
                </div>

                {/* AIRPORT ROUTE */}

                <div className="px-5 py-6 sm:px-6">
                  <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 sm:gap-6">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 text-xs font-medium text-slate-400">
                        <MapPin size={13} />
                        المغادرة من
                      </div>

                      <p className="mt-2 break-words text-xl font-black text-slate-900 sm:text-2xl">
                        {flight?.from || "—"}
                      </p>

                      <p className="mt-2 text-xs text-slate-500">
                        {flight?.date
                          ? new Date(
                            flight.date,
                          ).toLocaleDateString("ar-MA", {
                            day: "2-digit",
                            month: "2-digit",
                            year: "numeric",
                          })
                          : "—"}
                      </p>
                    </div>

                    <div className="flex w-16 flex-col items-center gap-2 sm:w-28">
                      <div className="flex h-10 w-10 items-center justify-center rounded-full border border-[#D17146]/15 bg-[#D17146]/5 text-[#D17146]">
                        <Plane
                          size={18}
                          className="-rotate-45"
                        />
                      </div>

                      <div className="relative flex w-full items-center">
                        <div className="h-px flex-1 border-t border-dashed border-slate-300" />

                        <div className="absolute right-1/2 h-2 w-2 translate-x-1/2 rounded-full border-2 border-[#D17146] bg-white" />
                      </div>

                      <span className="text-[10px] font-semibold text-slate-400">
                        مسار الرحلة
                      </span>
                    </div>

                    <div className="min-w-0 text-left" dir="rtl">
                      <div className="flex items-center gap-1.5 text-xs font-medium text-slate-400">
                        <MapPin size={13} />
                        الوصول إلى
                      </div>

                      <p className="mt-2 break-words text-xl font-black text-slate-900 sm:text-2xl">
                        {flight?.to || "—"}
                      </p>

                      <p className="mt-2 text-xs text-slate-500">
                        {flight?.date
                          ? new Date(
                            flight.date,
                          ).toLocaleDateString("ar-MA", {
                            day: "2-digit",
                            month: "2-digit",
                            year: "numeric",
                          })
                          : "—"}
                      </p>
                    </div>
                  </div>
                </div>

                {/* FLIGHT DETAILS */}

                <div className="grid grid-cols-2 gap-px border-t border-slate-100 bg-slate-100 sm:grid-cols-4">
                  <div className="bg-slate-50/80 p-4 sm:p-5">
                    <p className="text-xs text-slate-400">
                      تاريخ الرحلة
                    </p>

                    <div className="mt-2 flex items-center gap-2">
                      <CalendarDays
                        size={16}
                        className="shrink-0 text-[#2E72A8]"
                      />

                      <p className="text-sm font-bold text-slate-800">
                        {flight?.date
                          ? new Date(
                            flight.date,
                          ).toLocaleDateString("ar-MA", {
                            day: "2-digit",
                            month: "2-digit",
                            year: "numeric",
                          })
                          : "—"}
                      </p>
                    </div>
                  </div>

                  <div className="bg-white p-4 sm:p-5">
                    <p className="text-xs text-slate-400">
                      وقت المغادرة
                    </p>

                    <div className="mt-2 flex items-center gap-2">
                      <Clock3
                        size={16}
                        className="shrink-0 text-[#D17146]"
                      />

                      <p
                        dir="ltr"
                        className="text-left text-lg font-black text-slate-900"
                      >
                        {flight?.departureTime || "—"}
                      </p>
                    </div>
                  </div>

                  <div className="bg-white p-4 sm:p-5">
                    <p className="text-xs text-slate-400">
                      وقت الوصول
                    </p>

                    <div className="mt-2 flex items-center gap-2">
                      <Clock3
                        size={16}
                        className="shrink-0 text-[#2E72A8]"
                      />

                      <p
                        dir="ltr"
                        className="text-left text-lg font-black text-slate-900"
                      >
                        {flight?.arrivalTime || "—"}
                      </p>
                    </div>
                  </div>

                  <div className="bg-slate-50/80 p-4 sm:p-5">
                    <p className="text-xs text-slate-400">
                      رقم الطائرة
                    </p>

                    <p
                      dir="ltr"
                      className="mt-2 break-all text-left text-sm font-extrabold tracking-wide text-slate-800"
                    >
                      {flight?.pnr || "—"}
                    </p>
                  </div>
                </div>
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
        className="min-h-full bg-[#F6F8FB] p-3 sm:p-5 lg:p-7"
      >
        <div className="mx-auto max-w-[1500px] space-y-6">

          {/* =================================================
              HEADER
          ================================================= */}

          <header className="relative isolate overflow-hidden rounded-[28px] border border-slate-200/80 bg-white shadow-[0_8px_35px_rgba(15,23,42,0.04)]">
            {/* DECORATION */}

            <div className="absolute inset-x-0 top-0 -z-10 h-1.5 bg-gradient-to-l from-[#2E72A8] via-[#D17146] to-[#E8AD91]" />

            <div className="absolute -left-16 -top-20 -z-10 h-56 w-56 rounded-full bg-[#2E72A8]/[0.04] blur-2xl" />

            <div className="absolute -right-16 bottom-0 -z-10 h-48 w-48 rounded-full bg-[#D17146]/[0.06] blur-2xl" />

            <div className="flex flex-col gap-6 p-5 sm:p-7 lg:flex-row lg:items-center lg:justify-between lg:p-8">
              <div className="flex min-w-0 items-start gap-3 sm:gap-4">
                <button
                  type="button"
                  onClick={handleBack}
                  aria-label="العودة إلى الرحلات"
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-600 shadow-sm transition duration-200 hover:border-[#D17146]/30 hover:bg-[#D17146]/5 hover:text-[#D17146] sm:h-12 sm:w-12"
                >
                  <ArrowRight size={20} />
                </button>

                <div className="min-w-0 flex-1">
                  <div className="mb-3 flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#D17146]/10 px-2.5 py-1.5 text-[10px] font-extrabold text-[#A94E2B] sm:text-xs">
                      <Sparkles size={13} />
                      إدارة الرحلات
                    </span>

                    <span className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[10px] font-semibold text-slate-500 sm:text-xs">
                      تفاصيل الرحلة
                    </span>
                  </div>

                  <h1 className="break-words text-2xl font-black tracking-tight text-slate-900 sm:text-3xl lg:text-4xl">
                    {trip?.name || "رحلة بدون اسم"}
                  </h1>

                  <p className="mt-2 text-sm leading-6 text-slate-500">
                    جميع المعلومات المتعلقة بالرحلة، المقاعد، الرحلات الجوية والبرامج.
                  </p>

                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-2 rounded-xl border border-slate-200/80 bg-white px-3 py-2 text-xs font-semibold text-slate-600">
                      <CalendarDays
                        size={15}
                        className="text-[#D17146]"
                      />
                      {trip?.startDate
                        ? new Date(
                          trip.startDate,
                        ).toLocaleDateString("ar-MA", {
                          day: "2-digit",
                          month: "2-digit",
                          year: "numeric",
                        })
                        : "تاريخ غير محدد"}
                    </span>

                    <span className="inline-flex items-center gap-2 rounded-xl border border-slate-200/80 bg-white px-3 py-2 text-xs font-semibold text-slate-600">
                      <Clock3
                        size={15}
                        className="text-[#2E72A8]"
                      />
                      {duration.days > 0
                        ? `${duration.days} أيام · ${duration.nights} ليالٍ`
                        : "المدة غير محددة"}
                    </span>

                    <span className="inline-flex items-center gap-2 rounded-xl border border-slate-200/80 bg-white px-3 py-2 text-xs font-semibold text-slate-600">
                      <Plane
                        size={15}
                        className="text-[#D17146]"
                      />
                      {trip?.airline || "شركة الطيران غير محددة"}
                    </span>
                  </div>
                </div>
              </div>

              {canEdit && (
                <button
                  type="button"
                  onClick={handleEdit}
                  className="inline-flex shrink-0 items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-l from-[#BD5D36] to-[#D17146] px-6 py-3.5 text-sm font-extrabold text-white shadow-lg shadow-[#D17146]/20 transition duration-200 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-[#D17146]/25"
                >
                  <Pencil size={17} />
                  تعديل الرحلة
                </button>
              )}
            </div>
          </header>

          {/* =================================================
              NOTES — DISPLAYED NEAR THE TOP
          ================================================= */}

          {Array.isArray(trip?.notes) &&
            trip.notes.length > 0 && (
              <section className="relative overflow-hidden rounded-3xl border border-[#D17146]/20 bg-white shadow-[0_5px_24px_rgba(15,23,42,0.035)]">
                <div className="absolute right-0 top-0 h-full w-1 bg-[#D17146]" />

                <div className="p-5 sm:p-6">
                  <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#D17146]/10 text-[#D17146]">
                        <FileText size={21} />
                      </div>

                      <div>
                        <h2 className="text-base font-extrabold text-slate-900 sm:text-lg">
                          ملاحظات الرحلة
                        </h2>

                        <p className="mt-1 text-xs text-slate-500">
                          تعليمات ومعلومات مهمة خاصة بالرحلة
                        </p>
                      </div>
                    </div>

                    <span className="rounded-xl bg-[#D17146]/10 px-3 py-2 text-xs font-extrabold text-[#A94E2B]">
                      {trip.notes.length} ملاحظات
                    </span>
                  </div>

                  <div className="grid gap-3 md:grid-cols-2">
                    {trip.notes.map((note, index) => (
                      <div
                        key={`${note} -${index} `}
                        className="group flex items-start gap-3 rounded-2xl border border-slate-100 bg-slate-50/70 p-4 transition duration-200 hover:border-[#D17146]/20 hover:bg-[#D17146]/[0.025]"
                      >
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white text-xs font-black text-[#D17146] shadow-sm ring-1 ring-slate-100">
                          {String(index + 1).padStart(2, "0")}
                        </div>

                        <p className="min-w-0 flex-1 whitespace-pre-wrap break-words text-sm leading-7 text-slate-700">
                          {note}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </section>
            )}

          {/* =================================================
              STATISTICS
          ================================================= */}

          <section>
            <div className="mb-4 flex items-center justify-between gap-3 px-1">
              <div>
                <h2 className="text-base font-extrabold text-slate-900">
                  نظرة عامة
                </h2>

                <p className="mt-1 text-xs text-slate-500">
                  ملخص سريع لحالة الرحلة
                </p>
              </div>

              <span className="rounded-lg bg-white px-3 py-1.5 text-[10px] font-semibold text-slate-400 ring-1 ring-slate-200 sm:text-xs">
                إحصائيات الرحلة
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <StatCard
                icon={FileText}
                label="البرامج المرتبطة"
                value={programCount}
                description={getProgramLabel(programCount)}
                theme="orange"
              />

              <StatCard
                icon={Armchair}
                label="إجمالي المقاعد"
                value={bookedSeats}
                description={getSeatLabel(bookedSeats)}
                theme="blue"
              />

              <StatCard
                icon={Users}
                label="المعتمرون المسجلون"
                value={customerCount}
                description={getSeatLabel(customerCount)}
                theme="slate"
                loading={customersLoading}
              />

              <StatCard
                icon={CheckCircle2}
                label="المقاعد الشاغرة"
                value={freeSeats}
                description={getSeatLabel(freeSeats)}
                theme="green"
                loading={customersLoading}
              />
            </div>
          </section>

          {/* =================================================
              SEAT OCCUPANCY
          ================================================= */}

          <section className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-[0_5px_24px_rgba(15,23,42,0.03)]">
            <div className="border-b border-slate-100 px-5 py-5 sm:px-6">
              <SectionHeading
                icon={Users}
                title="إشغال المقاعد"
                description="متابعة عدد المقاعد المحجوزة والمتبقية"
                badge={
                  <>
                    <span className="h-2 w-2 rounded-full bg-emerald-500" />
                    متابعة المقاعد
                  </>
                }
              />
            </div>

            <div className="p-5 sm:p-6">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-2xl border border-slate-100 bg-slate-50/80 p-5">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-xs font-semibold text-slate-500">
                      إجمالي المقاعد
                    </span>

                    <Armchair
                      size={19}
                      className="text-[#2E72A8]"
                    />
                  </div>

                  <p className="mt-4 text-3xl font-black text-slate-900">
                    {totalSeats}
                  </p>

                  <p className="mt-2 text-xs text-slate-400">
                    {getSeatLabel(totalSeats)} متاحة للتوزيع
                  </p>
                </div>

                <div className="rounded-2xl border border-[#2E72A8]/10 bg-[#2E72A8]/[0.035] p-5">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-xs font-semibold text-slate-500">
                      المعتمرون المسجلون
                    </span>

                    <Users
                      size={19}
                      className="text-[#2E72A8]"
                    />
                  </div>

                  <p className="mt-4 text-3xl font-black text-[#2E72A8]">
                    {customersLoading ? "—" : customerCount}
                  </p>

                  <p className="mt-2 text-xs text-slate-400">
                    {customersLoading
                      ? "جارٍ تحميل البيانات..."
                      : getSeatLabel(customerCount)}
                  </p>
                </div>

                <div className="rounded-2xl border border-emerald-100 bg-emerald-50/50 p-5">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-xs font-semibold text-slate-500">
                      المقاعد الشاغرة
                    </span>

                    <CheckCircle2
                      size={19}
                      className="text-emerald-600"
                    />
                  </div>

                  <p className="mt-4 text-3xl font-black text-emerald-700">
                    {customersLoading ? "—" : freeSeats}
                  </p>

                  <p className="mt-2 text-xs text-emerald-700/70">
                    {customersLoading
                      ? "جارٍ تحميل البيانات..."
                      : getSeatLabel(freeSeats)}
                  </p>
                </div>
              </div>

              {/* OCCUPANCY PROGRESS */}

              <div className="mt-6 rounded-2xl border border-slate-100 bg-white p-4 sm:p-5">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-extrabold text-slate-800">
                      نسبة إشغال الرحلة
                    </p>

                    <p className="mt-1 text-xs text-slate-400">
                      نسبة المقاعد المشغولة من إجمالي المقاعد
                    </p>
                  </div>

                  <span
                    dir="ltr"
                    className="rounded-xl bg-[#2E72A8]/10 px-3 py-2 text-sm font-black text-[#2E72A8]"
                  >
                    {customersLoading
                      ? "—"
                      : `${Math.round(occupancyPercentage)}% `}
                  </span>
                </div>

                <div className="h-3 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-gradient-to-l from-[#2E72A8] to-[#D17146] transition-all duration-500"
                    style={{
                      width: `${customersLoading ? 0 : occupancyPercentage
                        }% `,
                    }}
                  />
                </div>

                <div className="mt-3 flex items-center justify-between text-[11px] font-medium text-slate-400">
                  <span>
                    {customersLoading ? "—" : customerCount} مقعد مشغول
                  </span>

                  <span>{totalSeats} مقعد إجمالي</span>
                </div>
              </div>
            </div>
          </section>

          {/* =================================================
              TRIP INFORMATION
          ================================================= */}

          <section className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-[0_5px_24px_rgba(15,23,42,0.03)] sm:p-6">
            <SectionHeading
              icon={CalendarCheck}
              title="معلومات الرحلة"
              description="التواريخ والتفاصيل الأساسية للرحلة"
            />

            <div className="grid gap-3 sm:grid-cols-2">
              <InfoItem
                icon={CalendarDays}
                label="تاريخ ووقت المغادرة"
                value={formatDateTime(trip?.startDate)}
                accent="orange"
              />

              <InfoItem
                icon={CalendarCheck}
                label="تاريخ ووقت العودة"
                value={formatDateTime(trip?.endDate)}
                accent="blue"
              />

              <InfoItem
                icon={Plane}
                label="شركة الطيران"
                value={trip?.airline || "—"}
                accent="orange"
              />

              <InfoItem
                icon={Armchair}
                label="إجمالي المقاعد"
                value={`${bookedSeats} ${getSeatLabel(bookedSeats)} `}
                accent="blue"
              />
            </div>
          </section>

          {/* =================================================
              FLIGHT ROUTE
          ================================================= */}

          <section className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-[0_5px_24px_rgba(15,23,42,0.03)] sm:p-6">
            <SectionHeading
              icon={Plane}
              title="مسار الرحلة"
              description="تفاصيل رحلات الذهاب والإياب ومواعيدها"
              badge={
                <>
                  <Plane
                    size={14}
                    className="text-[#D17146]"
                  />
                  {outbound.length + inbound.length} رحلات جوية
                </>
              }
            />

            <div className="space-y-8">
              {renderFlightSection(
                "الذهاب",
                outbound,
                "outbound",
              )}

              <div className="border-t border-dashed border-slate-200" />

              {renderFlightSection(
                "الإياب",
                inbound,
                "inbound",
              )}
            </div>
          </section>

          {/* =================================================
              PROGRAMS
          ================================================= */}

          <section className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-[0_5px_24px_rgba(15,23,42,0.03)] sm:p-6">
            <SectionHeading
              icon={FileText}
              title="البرامج المرتبطة"
              description="استعراض البرامج والصور المرتبطة بهذه الرحلة"
              badge={
                <>
                  <FileText
                    size={15}
                    className="text-[#D17146]"
                  />
                  {programCount} {getProgramLabel(programCount)}
                </>
              }
            />

            {programCount === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 px-5 py-12 text-center">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-slate-300 shadow-sm">
                  <FileText size={27} />
                </div>

                <h3 className="mt-4 text-sm font-extrabold text-slate-700">
                  لا توجد برامج مرتبطة
                </h3>

                <p className="mt-2 text-xs leading-6 text-slate-400">
                  لم تتم إضافة أي برامج إلى هذه الرحلة حتى الآن.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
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
                      className="group overflow-hidden rounded-2xl border border-slate-200/80 bg-white transition duration-300 hover:-translate-y-1 hover:border-[#D17146]/25 hover:shadow-[0_16px_35px_rgba(15,23,42,0.08)]"
                    >
                      {/* PROGRAM IMAGE */}

                      <div
                        className={`relative overflow - hidden bg - slate - 100 ${imageUrl ? "cursor-pointer" : ""
                          } `}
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
                            className="h-52 w-full object-cover transition duration-500 group-hover:scale-105"
                            onError={(e) => {
                              console.error(
                                "PROGRAM IMAGE ERROR:",
                                imageUrl,
                              );

                              e.currentTarget.style.display = "none";
                            }}
                          />
                        ) : (
                          <div className="flex h-52 items-center justify-center bg-gradient-to-br from-slate-100 via-white to-[#2E72A8]/5">
                            <div className="text-center">
                              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-slate-300 shadow-sm">
                                <ImageIcon size={28} />
                              </div>

                              <p className="mt-3 text-xs font-semibold text-slate-400">
                                لا توجد صورة للبرنامج
                              </p>
                            </div>
                          </div>
                        )}

                        {/* IMAGE OVERLAY */}

                        {imageUrl && (
                          <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-slate-950/0 transition duration-300 group-hover:bg-slate-950/35">
                            <span className="flex translate-y-3 items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-xs font-extrabold text-slate-800 opacity-0 shadow-lg transition duration-300 group-hover:translate-y-0 group-hover:opacity-100">
                              <Eye size={15} />
                              عرض الصورة
                            </span>
                          </div>
                        )}

                        {/* PROGRAM NUMBER */}

                        <div className="absolute right-3 top-3 flex items-center gap-1.5 rounded-xl border border-white/20 bg-slate-950/75 px-3 py-2 text-xs font-extrabold text-white shadow-lg backdrop-blur-md">
                          <FileText size={13} />
                          #{program?.number || index + 1}
                        </div>

                        {/* TYPE */}

                        {program?.type && (
                          <div className="absolute bottom-3 right-3">
                            <span
                              className={`inline - flex rounded - lg px - 3 py - 1.5 text - [10px] font - extrabold shadow - sm ${typeClass} `}
                            >
                              {program.type}
                            </span>
                          </div>
                        )}
                      </div>

                      {/* PROGRAM INFORMATION */}

                      <div className="p-5">
                        <div className="flex items-start gap-3">
                          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#D17146]/10 text-[#D17146] transition group-hover:bg-[#D17146] group-hover:text-white">
                            <FileText size={20} />
                          </div>

                          <div className="min-w-0 flex-1">
                            <h3 className="break-words text-base font-extrabold leading-6 text-slate-900">
                              {program?.name || "برنامج بدون اسم"}
                            </h3>

                            <p className="mt-1 text-xs text-slate-400">
                              البرنامج رقم {program?.number || index + 1}
                            </p>
                          </div>
                        </div>

                        <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
                          <span className="text-xs font-medium text-slate-400">
                            رقم البرنامج
                          </span>

                          <span
                            dir="ltr"
                            className="rounded-lg bg-slate-50 px-3 py-1.5 text-xs font-black text-slate-700 ring-1 ring-slate-100"
                          >
                            #{program?.number || index + 1}
                          </span>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          {/* =================================================
              BOTTOM ACTIONS
          ================================================= */}

          <footer className="flex flex-col gap-3 border-t border-slate-200 pt-5 sm:flex-row sm:justify-between">
            <button
              type="button"
              onClick={handleBack}
              className="inline-flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-6 py-3.5 text-sm font-bold text-slate-700 transition duration-200 hover:border-[#2E72A8]/30 hover:bg-[#2E72A8]/5 hover:text-[#2E72A8] sm:min-w-48"
            >
              <ArrowRight size={17} />
              العودة إلى الرحلات
            </button>

            {canEdit && (
              <button
                type="button"
                onClick={handleEdit}
                className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#D17146] px-6 py-3.5 text-sm font-extrabold text-white shadow-lg shadow-[#D17146]/15 transition duration-200 hover:-translate-y-0.5 hover:bg-[#BD5D36] sm:min-w-48"
              >
                <Pencil size={17} />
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
          className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/85 p-3 backdrop-blur-md sm:p-6"
          onClick={() => {
            setPreviewImage(null);
          }}
        >
          {/* POPUP CONTAINER */}

          <div
            className="relative flex max-h-[94vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-white/10 bg-white shadow-2xl sm:rounded-3xl"
            onClick={(e) => {
              e.stopPropagation();
            }}
          >
            {/* POPUP HEADER */}

            <div className="flex items-center justify-between gap-4 border-b border-slate-100 px-4 py-3.5 sm:px-6 sm:py-4">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#D17146]/10 text-[#D17146]">
                  <ImageIcon size={20} />
                </div>

                <div className="min-w-0">
                  <p className="text-[10px] font-semibold text-slate-400">
                    معاينة صورة البرنامج
                  </p>

                  <h3 className="mt-1 truncate text-sm font-extrabold text-slate-900 sm:text-base">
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
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600 transition hover:bg-red-50 hover:text-red-600"
              >
                <X size={20} />
              </button>
            </div>

            {/* IMAGE */}

            <div className="flex max-h-[78vh] min-h-40 items-center justify-center overflow-auto bg-slate-950 p-2 sm:p-5">
              <img
                src={previewImage.url}
                alt={previewImage.name}
                className="max-h-[74vh] max-w-full rounded-lg object-contain"
              />
            </div>

            {/* IMAGE FOOTER */}

            <div className="flex items-center justify-between gap-3 border-t border-slate-100 bg-white px-4 py-3 sm:px-6 sm:py-4">
              <p className="min-w-0 truncate text-sm font-bold text-slate-700">
                {previewImage.name}
              </p>

              <button
                type="button"
                onClick={() => {
                  setPreviewImage(null);
                }}
                className="shrink-0 rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 transition hover:bg-slate-50"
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