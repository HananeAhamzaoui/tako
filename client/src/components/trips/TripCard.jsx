import { useMemo, useState } from "react";
import {
  CalendarDays,
  ChevronDown,
  ChevronUp,
  Clock3,
  Plane,
  ArrowLeftRight,
  Layers3,
  Armchair,
  MapPin,
  Pencil,
  Trash2,
  Eye,
  StickyNote,
  ArrowLeft,
  ArrowRight,
  Route,
} from "lucide-react";

// =====================================================
// COLORS
// =====================================================

const ORANGE = "#D17146";
const BLUE = "#2E72A8";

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

const formatDate = (date) => {
  if (!date) return "—";

  const value = new Date(date);

  if (Number.isNaN(value.getTime())) return "—";

  return value.toLocaleDateString("ar-MA", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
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
// SMALL COMPONENTS
// =====================================================

function StatItem({ icon: Icon, label, value, color }) {
  return (
    <div className="flex min-w-0 items-center gap-3 rounded-2xl border border-slate-100 bg-white p-3.5 transition-colors hover:border-slate-200">
      <div
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
        style={{
          backgroundColor: `${ color } 12`,
          color,
        }}
      >
        <Icon size={19} />
      </div>

      <div className="min-w-0">
        <p className="text-sm font-medium text-slate-400">
          {label}
        </p>
        <p className="mt-1 truncate text-sm font-bold text-slate-800">
          {value}
        </p>
      </div>
    </div>
  );
}

function SectionTitle({ icon: Icon, title, count, color = BLUE }) {
  return (
    <div className="mb-3 flex items-center justify-between gap-3">
      <div className="flex min-w-0 items-center gap-2">
        <span
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
          style={{
            backgroundColor: `${ color } 12`,
            color,
          }}
        >
          <Icon size={16} />
        </span>

        <h4 className="text-sm font-bold text-slate-700">
          {title}
        </h4>
      </div>

      {count !== undefined && (
        <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-500">
          {count}
        </span>
      )}
    </div>
  );
}

// =====================================================
// FLIGHT SEGMENT
// =====================================================

function FlightSegment({ segment, index, type }) {
  const isOutbound = type === "outbound";
  const accent = isOutbound ? ORANGE : BLUE;

  return (
    <div className="rounded-2xl border border-slate-100 bg-white p-4 transition-shadow hover:shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          dir="ltr"
          className="flex min-w-0 items-center gap-2.5"
        >
          <span className="rounded-lg bg-slate-50 px-3 py-2 text-sm font-bold text-slate-800">
            {segment?.from || "—"}
          </span>

          <ArrowLeftRight
            size={17}
            className="shrink-0"
            style={{ color: accent }}
          />

          <span className="rounded-lg bg-slate-50 px-3 py-2 text-sm font-bold text-slate-800">
            {segment?.to || "—"}
          </span>
        </div>

        {segment?.pnr && (
          <span className="rounded-lg border border-slate-100 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-500">
            PNR: {segment.pnr}
          </span>
        )}
      </div>

      <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 border-t border-slate-100 pt-3 text-xs text-slate-500">
        {segment?.date && (
          <span className="flex items-center gap-1.5">
            <CalendarDays size={14} />
            {formatDate(segment.date)}
          </span>
        )}

        {segment?.departureTime && (
          <span className="flex items-center gap-1.5">
            <ArrowRight size={14} style={{ color: accent }} />
            المغادرة: {segment.departureTime}
          </span>
        )}

        {segment?.arrivalTime && (
          <span className="flex items-center gap-1.5">
            <ArrowLeft size={14} style={{ color: accent }} />
            الوصول: {segment.arrivalTime}
          </span>
        )}
      </div>
    </div>
  );
}

// =====================================================
// FLIGHT ROUTE
// =====================================================

function FlightRoute({ trip }) {
  const outbound = Array.isArray(trip?.route?.outbound)
    ? trip.route.outbound
    : [];

  const inbound = Array.isArray(trip?.route?.inbound)
    ? trip.route.inbound
    : [];

  const totalFlights = outbound.length + inbound.length;

  return (
    <section className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4 sm:p-5">
      <SectionTitle
        icon={Route}
        title="مسار الرحلة"
        count={`${ totalFlights } رحلات`}
      />

      {outbound.length > 0 && (
        <div>
          <div className="mb-3 flex items-center gap-2">
            <span
              className="rounded-lg px-3 py-1.5 text-xs font-bold"
              style={{
                backgroundColor: `${ ORANGE } 15`,
                color: ORANGE,
              }}
            >
              الذهاب
            </span>

            <span className="text-xs text-slate-400">
              {outbound.length} رحلات
            </span>
          </div>

          <div className="space-y-3">
            {outbound.map((segment, index) => (
              <FlightSegment
                key={`outbound - ${ index } `}
                segment={segment}
                index={index}
                type="outbound"
              />
            ))}
          </div>
        </div>
      )}

      {inbound.length > 0 && (
        <div
          className={
            outbound.length > 0
              ? "mt-5 border-t border-slate-200 pt-5"
              : ""
          }
        >
          <div className="mb-3 flex items-center gap-2">
            <span
              className="rounded-lg px-3 py-1.5 text-xs font-bold"
              style={{
                backgroundColor: `${ BLUE } 12`,
                color: BLUE,
              }}
            >
              الإياب
            </span>

            <span className="text-xs text-slate-400">
              {inbound.length} رحلات
            </span>
          </div>

          <div className="space-y-3">
            {inbound.map((segment, index) => (
              <FlightSegment
                key={`inbound - ${ index } `}
                segment={segment}
                index={index}
                type="inbound"
              />
            ))}
          </div>
        </div>
      )}

      {totalFlights === 0 && (
        <div className="rounded-xl border border-dashed border-slate-200 bg-white px-4 py-8 text-center">
          <Plane
            size={26}
            className="mx-auto mb-2 text-slate-300"
          />
          <p className="text-sm text-slate-400">
            لم يتم تحديد مسار الرحلة
          </p>
        </div>
      )}
    </section>
  );
}

// =====================================================
// PROGRAMS
// =====================================================

function ProgramSummary({ programs }) {
  const sortedPrograms = useMemo(
    () =>
      programs
        .slice()
        .sort(
          (a, b) =>
            Number(a?.number || 0) -
            Number(b?.number || 0),
        ),
    [programs],
  );

  return (
    <section>
      <SectionTitle
        icon={Layers3}
        title="البرامج المرتبطة"
        count={`${ programs.length } ${ getProgramLabel(programs.length) } `}
      />

      {sortedPrograms.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          {sortedPrograms.map((program, index) => (
            <span
              key={
                program?.tripProgramId ||
                program?._id ||
                index
              }
              className="inline-flex items-center gap-2 rounded-xl border border-slate-100 bg-white px-3 py-2.5 text-xs font-medium text-slate-700 transition-colors hover:border-slate-200"
            >
              <span
                className="flex h-6 min-w-6 items-center justify-center rounded-lg px-1.5 text-[10px] font-bold text-white"
                style={{ backgroundColor: BLUE }}
              >
                {program?.number || index + 1}
              </span>

              {program?.name || "برنامج بدون اسم"}
            </span>
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-4 py-6 text-center">
          <Layers3
            size={24}
            className="mx-auto mb-2 text-slate-300"
          />
          <p className="text-sm text-slate-400">
            لا توجد برامج مرتبطة بهذه الرحلة
          </p>
        </div>
      )}
    </section>
  );
}

// =====================================================
// NOTES
// =====================================================

function TripNotes({ notes }) {
  if (!Array.isArray(notes) || notes.length === 0) {
    return null;
  }

  return (
    <section>
      <SectionTitle
        icon={StickyNote}
        title="الملاحظات"
        count={notes.length}
        color={ORANGE}
      />

      <div className="space-y-2">
        {notes.map((note, index) => (
          <div
            key={`${ note } -${ index } `}
            className="flex items-start gap-3 rounded-xl border border-orange-100/80 bg-orange-50/40 p-3.5"
          >
            <span
              className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg"
              style={{
                backgroundColor: `${ ORANGE } 18`,
                color: ORANGE,
              }}
            >
              <StickyNote size={14} />
            </span>

            <p className="text-sm leading-6 text-slate-600">
              {note}
            </p>
          </div>
        ))}
      </div>
    </section>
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
  // Collapsed by default.
  const [expanded, setExpanded] = useState(false);

  const programs = Array.isArray(trip?.programs)
    ? trip.programs
    : [];

  const programCount = programs.length;
  const bookedSeats = Number(trip?.bookedSeats ?? 0);

  const duration = getTripDuration(
    trip?.startDate,
    trip?.endDate,
  );

  const outboundCount = Array.isArray(trip?.route?.outbound)
    ? trip.route.outbound.length
    : 0;

  const inboundCount = Array.isArray(trip?.route?.inbound)
    ? trip.route.inbound.length
    : 0;

  return (
    <article
      dir="rtl"
      className="group overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-xl hover:shadow-slate-200/50"
    >
      {/* =================================================
          TOP ACCENT
      ================================================= */}

      <div
        className="h-1.5"
        style={{
          background: `linear - gradient(to left, ${ ORANGE }, ${ BLUE })`,
        }}
      />

      {/* =================================================
          HEADER
      ================================================= */}

      <div className="p-4 sm:p-5">
        <div className="flex items-start gap-3">
          <div
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-white shadow-sm sm:h-14 sm:w-14"
            style={{
              background: `linear - gradient(135deg, ${ ORANGE }, ${ BLUE })`,
            }}
          >
            <Plane size={23} />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="min-w-0 break-words text-base font-extrabold text-slate-800 sm:text-lg">
                {trip?.name || "رحلة بدون اسم"}
              </h3>

              {trip?.airline && (
                <span
                  className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold"
                  style={{
                    backgroundColor: `${ BLUE } 10`,
                    color: BLUE,
                  }}
                >
                  <Plane size={12} />
                  {trip.airline}
                </span>
              )}
            </div>

            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-500">
              <span className="flex items-center gap-1.5">
                <CalendarDays
                  size={14}
                  style={{ color: ORANGE }}
                />
                {formatDateTime(trip?.startDate)}
              </span>

              <span className="flex items-center gap-1.5">
                <ArrowLeftRight
                  size={14}
                  style={{ color: BLUE }}
                />
                {formatDateTime(trip?.endDate)}
              </span>
            </div>
          </div>
        </div>

        {/* =================================================
            QUICK STATS
        ================================================= */}

        <div className="mt-5 grid grid-cols-2 gap-3">
          <StatItem
            icon={Layers3}
            label="البرامج"
            value={`${ programCount } ${ getProgramLabel(programCount) } `}
            color={BLUE}
          />

          <StatItem
            icon={Armchair}
            label="المقاعد المحجوزة"
            value={`${ bookedSeats } ${ getSeatLabel(bookedSeats) } `}
            color={ORANGE}
          />
        </div>

        {/* =================================================
            DURATION
        ================================================= */}

        {duration.days > 0 && (
          <div className="mt-3 flex items-center gap-3 rounded-2xl border border-orange-100 bg-orange-50/50 p-3.5">
            <div
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
              style={{
                backgroundColor: `${ ORANGE } 18`,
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

            <div className="h-9 w-px bg-orange-200" />

            <div className="min-w-0 text-left">
              <p className="text-xs text-slate-400">الطيران</p>
              <p className="mt-1 max-w-28 truncate text-sm font-bold text-slate-700">
                {trip?.airline || "—"}
              </p>
            </div>
          </div>
        )}

        {/* =================================================
            COLLAPSE / EXPAND CONTROL
        ================================================= */}

        <button
          type="button"
          onClick={() => setExpanded((previous) => !previous)}
          aria-expanded={expanded}
          className="mt-4 flex w-full items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50/80 px-4 py-3 text-sm font-semibold text-slate-600 transition-all hover:bg-slate-100"
        >
          <span className="flex items-center gap-2">
            <span
              className="flex h-8 w-8 items-center justify-center rounded-xl"
              style={{
                backgroundColor: expanded
                  ? `${ ORANGE } 15`
                  : `${ BLUE } 12`,
                color: expanded ? ORANGE : BLUE,
              }}
            >
              {expanded ? (
                <ChevronUp size={18} />
              ) : (
                <ChevronDown size={18} />
              )}
            </span>

            {expanded ? "إخفاء تفاصيل الرحلة" : "عرض تفاصيل الرحلة"}
          </span>

          <span className="flex items-center gap-2 text-xs font-medium text-slate-400">
            <Route size={15} />
            {outboundCount + inboundCount} رحلات
          </span>
        </button>

        {/* =================================================
            EXPANDABLE DETAILS
        ================================================= */}

        {expanded && (
          <div className="mt-5 space-y-5">
            <div className="border-t border-slate-100 pt-5">
              <FlightRoute trip={trip} />
            </div>

            <ProgramSummary programs={programs} />

            <TripNotes notes={trip?.notes} />
          </div>
        )}
      </div>

      {/* =================================================
          ACTIONS
      ================================================= */}

      <div className="flex flex-wrap gap-2 border-t border-slate-100 bg-slate-50/70 p-4">
        <button
          type="button"
          onClick={() => onView?.(trip)}
          className="flex min-w-0 flex-1 items-center justify-center gap-2 rounded-xl px-3 py-3 text-sm font-bold text-white transition-all hover:brightness-95 active:scale-[0.98]"
          style={{
            backgroundColor: BLUE,
            boxShadow: `0 3px 8px ${ BLUE } 20`,
          }}
        >
          <Eye size={16} />
          التفاصيل
        </button>

        {canEdit && onEdit && (
          <button
            type="button"
            onClick={() => onEdit(trip)}
            className="flex min-w-0 flex-1 items-center justify-center gap-2 rounded-xl px-3 py-3 text-sm font-bold text-white transition-all hover:brightness-95 active:scale-[0.98]"
            style={{
              backgroundColor: ORANGE,
              boxShadow: `0 3px 8px ${ ORANGE } 20`,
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
            className="flex items-center justify-center gap-2 rounded-xl border border-red-200 bg-white px-4 py-3 text-sm font-bold text-red-600 transition-all hover:border-red-300 hover:bg-red-50 active:scale-[0.98]"
          >
            <Trash2 size={16} />
            <span className="hidden sm:inline">حذف</span>
          </button>
        )}
      </div>
    </article>
  );
}