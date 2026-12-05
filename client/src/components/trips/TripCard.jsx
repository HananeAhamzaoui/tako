
import { useState } from "react";
import {
  CalendarDays,
  Clock3,
  Plane,
  ArrowLeftRight,
  Layers3,
  Armchair,
  Pencil,
  Trash2,
  Eye,
  ChevronDown,
} from "lucide-react";

// =====================================================
// COLORS
// =====================================================

const ORANGE = "#D17146";
const BLUE = "#2E72A8";

// =====================================================
// FORMAT DATE / TIME / DATETIME
// =====================================================

export const formatDate = (value) => {
  if (!value) return "";

  const input = String(value).trim();

  const dateFormatter = new Intl.DateTimeFormat("ar-MA", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    numberingSystem: "latn",
  });

  const timeFormatter = new Intl.DateTimeFormat("ar-MA", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
    numberingSystem: "latn",
  });

  // TIME ONLY

  if (/^\d{1,2}:\d{2}(:\d{2})?$/.test(input)) {
    const parts = input.split(":").map(Number);

    const hours = parts[0];
    const minutes = parts[1];
    const seconds = parts[2] || 0;

    if (hours > 23 || minutes > 59 || seconds > 59) {
      return "";
    }

    const date = new Date(2000, 0, 1, hours, minutes, seconds);

    return timeFormatter.format(date);
  }

  // DATE ONLY

  if (/^\d{4}-\d{2}-\d{2}$/.test(input)) {
    const [year, month, day] = input.split("-").map(Number);

    const date = new Date(year, month - 1, day);

    if (
      date.getFullYear() !== year ||
      date.getMonth() !== month - 1 ||
      date.getDate() !== day
    ) {
      return "";
    }

    return dateFormatter.format(date);
  }

  // DATE + TIME

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "";
  }

  const formattedDate = dateFormatter.format(date);
  const formattedTime = timeFormatter.format(date);

  return formattedDate + " | " + formattedTime;
};

// =====================================================
// TRIP DURATION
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
  if (count === 0 || count === 1) return "برنامج";
  if (count === 2) return "برنامجان";
  if (count >= 3 && count <= 10) return "برامج";
  return "برنامج";
};

const getSeatLabel = (count) => {
  if (count === 0 || count === 1) return "مقعد";
  if (count === 2) return "مقعدان";
  if (count >= 3 && count <= 10) return "مقاعد";
  return "مقعد";
};

const getDayLabel = (count) => {
  if (count === 1) return "يوم";
  if (count === 2) return "يومان";
  return "أيام";
};

const getNightLabel = (count) => {
  if (count === 1) return "ليلة";
  if (count === 2) return "ليلتان";
  return "ليالٍ";
};

// =====================================================
// STAT ITEM
// =====================================================

function StatItem({ icon: Icon, label, value, color }) {
  return (
    <div className="flex min-w-0 items-center gap-3 rounded-2xl border border-slate-100 bg-white p-3.5 transition-colors hover:border-slate-200">
      <div
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
        style={{
          backgroundColor: `${color}12`,
          color,
        }}
      >
        <Icon size={19} />
      </div>

      <div className="min-w-0">
        <p className="text-xs font-medium text-slate-400">
          {label}
        </p>

        <p className="mt-1 truncate text-sm font-bold text-slate-800">
          {value}
        </p>
      </div>
    </div>
  );
}

// =====================================================
// COMPONENT
// =====================================================

export default function TripCard({
  trip,
  onView,
  onEdit,
  onDelete,
  canEdit = true,
  canDelete = true,
}) {
  const [isExpanded, setIsExpanded] = useState(false);

  const programs = Array.isArray(trip?.programs)
    ? trip.programs
    : [];

  const programCount = programs.length;
  const bookedSeats = Number(trip?.bookedSeats ?? 0);

  const duration = getTripDuration(
    trip?.startDate,
    trip?.endDate,
  );

  return (
    <article
      dir="rtl"
      className="group overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-xl hover:shadow-slate-200/50"
    >
      {/* TOP ACCENT */}

      <div
        className="h-1.5"
        style={{
          background: `linear-gradient(to left, ${ORANGE}, ${BLUE})`,
        }}
      />

      {/* TRIP SUMMARY */}

      <div className="p-4 sm:p-5">

        {/* NAME, AIRLINE AND COLLAPSE BUTTON */}

        <div className="flex items-start gap-3">
          <div
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-white shadow-sm sm:h-14 sm:w-14"
            style={{
              background: `linear-gradient(135deg, ${ORANGE}, ${BLUE})`,
            }}
          >
            <Plane size={23} />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3
                dir="ltr"
                className="min-w-0 break-words text-base font-extrabold text-slate-800 sm:text-lg"
              >
                {trip?.name || "رحلة بدون اسم"}
              </h3>

              {trip?.airline && (
                <span
                  className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold"
                  style={{
                    backgroundColor: `${BLUE}10`,
                    color: BLUE,
                  }}
                >
                  <Plane size={12} />
                  {trip.airline}
                </span>
              )}
            </div>

            {/* START AND END DATES */}

            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-500">
              <span className="flex items-center gap-1.5">
                <CalendarDays
                  size={14}
                  className="shrink-0"
                  style={{ color: ORANGE }}
                />

                {formatDate(trip?.startDate) || "—"}
              </span>

              <span className="flex items-center gap-1.5">
                <ArrowLeftRight
                  size={14}
                  className="shrink-0"
                  style={{ color: BLUE }}
                />

                {formatDate(trip?.endDate) || "—"}
              </span>
            </div>
          </div>

          {/* COLLAPSE / EXPAND BUTTON */}

          <button
            type="button"
            onClick={() => setIsExpanded((prev) => !prev)}
            aria-label={isExpanded ? "طي التفاصيل" : "عرض التفاصيل"}
            aria-expanded={isExpanded}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-500 transition-all hover:border-slate-300 hover:bg-slate-100 hover:text-slate-800 active:scale-95"
          >
            <ChevronDown
              size={19}
              className={`transition-transform duration-300 ${isExpanded ? "rotate-180" : "rotate-0"
                }`}
            />
          </button>
        </div>

        {/* COLLAPSIBLE CONTENT */}

        {isExpanded && (
          <div className="mt-5">

            {/* QUICK STATS */}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <StatItem
                icon={Layers3}
                label="البرامج"
                value={`${programCount} ${getProgramLabel(programCount)}`}
                color={BLUE}
              />

              <StatItem
                icon={Armchair}
                label="المقاعد المحجوزة"
                value={`${bookedSeats} ${getSeatLabel(bookedSeats)}`}
                color={ORANGE}
              />
            </div>

            {/* DURATION AND AIRLINE */}

            {duration.days > 0 && (
              <div className="mt-3 flex items-center gap-3 rounded-2xl border border-orange-100 bg-orange-50/50 p-3.5">
                <div
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                  style={{
                    backgroundColor: `${ORANGE}18`,
                    color: ORANGE,
                  }}
                >
                  <Clock3 size={19} />
                </div>

                <div className="min-w-0 flex-1">
                  <p className="text-xs font-medium text-slate-400">
                    مدة الرحلة
                  </p>

                  <p className="mt-1 text-sm font-bold text-slate-700">
                    {duration.days} {getDayLabel(duration.days)}
                    {" / "}
                    {duration.nights} {getNightLabel(duration.nights)}
                  </p>
                </div>

                <div className="h-9 w-px shrink-0 bg-orange-200" />

                <div className="min-w-0 text-left">
                  <p className="text-xs text-slate-400">
                    الطيران
                  </p>

                  <p className="mt-1 max-w-28 truncate text-sm font-bold text-slate-700">
                    {trip?.airline || "—"}
                  </p>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* ACTION BUTTONS */}

      <div className="flex flex-wrap gap-2 border-t border-slate-100 bg-slate-50/70 p-3 sm:p-4">
        <button
          type="button"
          onClick={() => onView?.(trip)}
          className="flex min-w-0 flex-1 items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium text-white transition-all hover:brightness-95 active:scale-[0.98]"
          style={{
            backgroundColor: BLUE,
          }}
        >
          <Eye size={16} />
          التفاصيل
        </button>

        {canEdit && onEdit && (
          <button
            type="button"
            onClick={() => onEdit(trip)}
            className="flex min-w-0 flex-1 items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium text-white transition-all hover:brightness-95 active:scale-[0.98]"
            style={{
              backgroundColor: ORANGE,
            }}
          >
            <Pencil size={16} />
            تعديل
          </button>
        )}

        {canDelete && onDelete && (
          <button
            type="button"
            onClick={() => onDelete(trip)}
            aria-label="حذف الرحلة"
            className="flex items-center justify-center gap-2 rounded-xl border border-red-200 bg-white px-3 py-2.5 text-sm font-medium text-red-600 transition-all hover:border-red-300 hover:bg-red-50 active:scale-[0.98]"
          >
            <Trash2 size={16} />
            <span>حذف</span>
          </button>
        )}
      </div>
    </article>
  );
}
