import { useMemo } from "react";

// =====================================================
// FORMAT DATE
// =====================================================

const formatDateTime = (date) => {
  if (!date) return "—";

  const value = new Date(date);

  if (Number.isNaN(value.getTime())) {
    return "—";
  }

  return value.toLocaleString("ar-MA", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

// =====================================================
// TRIP DURATION
// =====================================================

const getTripDuration = (startDate, endDate) => {
  if (!startDate || !endDate) {
    return {
      days: 0,
      nights: 0,
    };
  }

  const start = new Date(startDate);
  const end = new Date(endDate);

  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return {
      days: 0,
      nights: 0,
    };
  }

  const difference = end.getTime() - start.getTime();

  if (difference <= 0) {
    return {
      days: 0,
      nights: 0,
    };
  }

  const totalHours = difference / (1000 * 60 * 60);

  const nights = Math.ceil(totalHours / 24);
  const days = Math.max(1, nights + 1);

  return {
    days,
    nights,
  };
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
  const programs = Array.isArray(trip?.programs) ? trip.programs : [];

  const programCount = programs.length;

  const bookedSeats = Number(trip?.bookedSeats ?? 0);

  const duration = getTripDuration(trip?.startDate, trip?.endDate);

  return (
    <div
      dir="rtl"
      className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm transition hover:shadow-md"
    >
      {/* =================================================
          HEADER
      ================================================= */}

      <div className="p-5">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h3 className="truncate text-lg font-bold text-gray-800">
              {trip?.name || "رحلة بدون اسم"}
            </h3>

            <p className="mt-1 text-sm text-gray-500">
              {formatDateTime(trip?.startDate)}
            </p>

            <p className="text-sm text-gray-500">
              ← {formatDateTime(trip?.endDate)}
            </p>
          </div>

          <span className="shrink-0 rounded-lg bg-gray-100 px-3 py-1.5 text-xs font-semibold text-gray-600">
            {trip?.airline || "بدون شركة طيران"}
          </span>
        </div>

        {/* =================================================
            QUICK INFO
        ================================================= */}

        <div className="mt-5 grid grid-cols-2 gap-3">
          {/* PROGRAMS */}

          <div className="rounded-xl border border-gray-100 bg-gray-50 p-3">
            <p className="text-[11px] text-gray-400">البرامج</p>

            <div className="mt-1 flex items-baseline gap-1">
              <p className="text-xl font-bold text-gray-800">{programCount}</p>

              <span className="text-[10px] text-gray-400">
                {getProgramLabel(programCount)}
              </span>
            </div>
          </div>

          {/* SEATS */}

          <div className="rounded-xl border border-gray-100 bg-gray-50 p-3">
            <p className="text-[11px] text-gray-400">المقاعد</p>

            <div className="mt-1 flex items-baseline gap-1">
              <p className="text-xl font-bold text-gray-800">{bookedSeats}</p>

              <span className="text-[10px] text-gray-400">
                {getSeatLabel(bookedSeats)}
              </span>
            </div>
          </div>
        </div>

        {/* =================================================
            DURATION
        ================================================= */}

        {duration.days > 0 && (
          <div className="mt-3 rounded-xl bg-[#D4A017]/5 px-4 py-3">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-[11px] text-gray-400">مدة الرحلة</p>

                <p className="mt-1 text-sm font-semibold text-gray-700">
                  {duration.days} {getDayLabel(duration.days)}
                  {" / "}
                  {duration.nights} {getNightLabel(duration.nights)}
                </p>
              </div>

              <div className="text-left">
                <p className="text-[11px] text-gray-400">الطيران</p>

                <p className="mt-1 text-sm font-semibold text-gray-700">
                  {trip?.airline || "—"}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* =================================================
            FLIGHT ROUTE
        ================================================= */}

        <div className="mt-3 rounded-2xl border border-gray-100 bg-gray-50 p-4">
          <div className="mb-4 flex items-center justify-between gap-3">
            <p className="text-xs font-medium text-gray-500">مسار الرحلة</p>

            <p className="text-xs text-gray-400">
              {(Array.isArray(trip?.route?.outbound)
                ? trip.route.outbound.length
                : 0) +
                (Array.isArray(trip?.route?.inbound)
                  ? trip.route.inbound.length
                  : 0)}{" "}
              رحلات
            </p>
          </div>

          {/* =================================================
              OUTBOUND
          ================================================= */}

          {Array.isArray(trip?.route?.outbound) &&
            trip.route.outbound.length > 0 && (
              <div>
                <div className="mb-2 flex items-center gap-2">
                  <span className="rounded-lg bg-[#D4A017]/10 px-2.5 py-1 text-[10px] font-semibold text-[#A67C00]">
                    الذهاب
                  </span>

                  <span className="text-[10px] text-gray-400">
                    {trip.route.outbound.length} رحلات
                  </span>
                </div>

                <div className="space-y-2">
                  {trip.route.outbound.map((segment, index) => (
                    <div
                      key={`outbound-${index}`}
                      className="rounded-xl bg-white p-3 shadow-sm"
                    >
                      <div className="flex items-center justify-between gap-3">
                        {/* ROUTE */}

                        <div
                          dir="ltr"
                          className="flex min-w-0 items-center gap-2"
                        >
                          <span className="text-sm font-bold text-gray-800">
                            {segment?.from || "—"}
                          </span>

                          <span className="text-gray-300">→</span>

                          <span className="text-sm font-bold text-gray-800">
                            {segment?.to || "—"}
                          </span>
                        </div>

                        {/* PNR */}

                        {segment?.pnr && (
                          <span className="shrink-0 rounded-lg bg-gray-100 px-2 py-1 text-[10px] font-semibold text-gray-500">
                            {segment.pnr}
                          </span>
                        )}
                      </div>

                      {/* DATE + TIMES */}

                      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[10px] text-gray-400">
                        {segment?.date && (
                          <span>
                            {new Date(segment.date).toLocaleDateString(
                              "ar-MA",
                              {
                                day: "2-digit",
                                month: "2-digit",
                                year: "numeric",
                              },
                            )}
                          </span>
                        )}

                        {segment?.departureTime && (
                          <span>المغادرة {segment.departureTime}</span>
                        )}

                        {segment?.arrivalTime && (
                          <span>الوصول {segment.arrivalTime}</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

          {/* =================================================
              INBOUND
          ================================================= */}

          {Array.isArray(trip?.route?.inbound) &&
            trip.route.inbound.length > 0 && (
              <div
                className={
                  Array.isArray(trip?.route?.outbound) &&
                  trip.route.outbound.length > 0
                    ? "mt-4 border-t border-gray-200 pt-4"
                    : ""
                }
              >
                <div className="mb-2 flex items-center gap-2">
                  <span className="rounded-lg bg-blue-50 px-2.5 py-1 text-[10px] font-semibold text-blue-600">
                    الإياب
                  </span>

                  <span className="text-[10px] text-gray-400">
                    {trip.route.inbound.length} رحلات
                  </span>
                </div>

                <div className="space-y-2">
                  {trip.route.inbound.map((segment, index) => (
                    <div
                      key={`inbound-${index}`}
                      className="rounded-xl bg-white p-3 shadow-sm"
                    >
                      <div className="flex items-center justify-between gap-3">
                        {/* ROUTE */}

                        <div
                          dir="ltr"
                          className="flex min-w-0 items-center gap-2"
                        >
                          <span className="text-sm font-bold text-gray-800">
                            {segment?.from || "—"}
                          </span>

                          <span className="text-gray-300">→</span>

                          <span className="text-sm font-bold text-gray-800">
                            {segment?.to || "—"}
                          </span>
                        </div>

                        {/* PNR */}

                        {segment?.pnr && (
                          <span className="shrink-0 rounded-lg bg-gray-100 px-2 py-1 text-[10px] font-semibold text-gray-500">
                            {segment.pnr}
                          </span>
                        )}
                      </div>

                      {/* DATE + TIMES */}

                      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[10px] text-gray-400">
                        {segment?.date && (
                          <span>
                            {new Date(segment.date).toLocaleDateString(
                              "ar-MA",
                              {
                                day: "2-digit",
                                month: "2-digit",
                                year: "numeric",
                              },
                            )}
                          </span>
                        )}

                        {segment?.departureTime && (
                          <span>المغادرة {segment.departureTime}</span>
                        )}

                        {segment?.arrivalTime && (
                          <span>الوصول {segment.arrivalTime}</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

          {/* =================================================
              EMPTY
          ================================================= */}

          {(!Array.isArray(trip?.route?.outbound) ||
            trip.route.outbound.length === 0) &&
            (!Array.isArray(trip?.route?.inbound) ||
              trip.route.inbound.length === 0) && (
              <p className="text-sm text-gray-400">لم يتم تحديد مسار الرحلة</p>
            )}
        </div>

        {/* =================================================
            PROGRAM SUMMARY
        ================================================= */}

        <div className="mt-5">
          <div className="flex items-center justify-between gap-3">
            <p className="text-xs font-semibold text-gray-500">
              البرامج المرتبطة
            </p>

            <span className="rounded-lg bg-gray-100 px-2.5 py-1 text-[10px] font-semibold text-gray-500">
              {programCount} {getProgramLabel(programCount)}
            </span>
          </div>

          {programCount > 0 ? (
            <div className="mt-2 flex flex-wrap gap-2">
              {programs
                .slice()
                .sort((a, b) => Number(a?.number || 0) - Number(b?.number || 0))
                .map((program, index) => (
                  <span
                    key={program?.tripProgramId || program?._id || index}
                    className="rounded-lg bg-gray-100 px-2.5 py-1.5 text-xs font-medium text-gray-700"
                  >
                    {program?.number ? `${program.number} - ` : ""}

                    {program?.name || "برنامج بدون اسم"}
                  </span>
                ))}
            </div>
          ) : (
            <div className="mt-2 rounded-xl border border-dashed border-gray-200 px-4 py-3 text-center">
              <p className="text-xs text-gray-400">
                لا توجد برامج مرتبطة بهذه الرحلة
              </p>
            </div>
          )}
        </div>

        {/* =================================================
            NOTES
        ================================================= */}

        {Array.isArray(trip?.notes) && trip.notes.length > 0 && (
          <div className="mt-4 rounded-xl bg-[#D4A017]/5 p-3">
            <p className="text-xs font-medium text-gray-400">الملاحظات</p>

            <div className="mt-2 space-y-2">
              {trip.notes.map((note, index) => (
                <div
                  key={`${note}-${index}`}
                  className="rounded-lg bg-white/70 px-3 py-2"
                >
                  <p className="text-sm leading-6 text-gray-600">{note}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* =================================================
          ACTIONS
      ================================================= */}

      <div className="flex gap-2 border-t border-gray-100 bg-gray-50/50 p-4">
        {/* VIEW */}

        <button
          type="button"
          onClick={() => onView?.(trip)}
          className="flex-1 rounded-xl bg-gray-800 px-3 py-2.5 text-sm font-medium text-white transition hover:bg-gray-700"
        >
          التفاصيل
        </button>

        {/* EDIT */}

        {canEdit && onEdit && (
          <button
            type="button"
            onClick={() => onEdit(trip)}
            className="flex-1 rounded-xl bg-[#D4A017] px-3 py-2.5 text-sm font-medium text-white transition hover:opacity-90"
          >
            تعديل
          </button>
        )}

        {/* DELETE */}

        {canDelete && onDelete && (
          <button
            type="button"
            onClick={() => onDelete(trip)}
            className="rounded-xl border border-red-200 bg-white px-3 py-2.5 text-sm font-medium text-red-600 transition hover:bg-red-50"
          >
            حذف
          </button>
        )}
      </div>
    </div>
  );
}
