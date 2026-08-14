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

export default function TripCard({ trip, onView, onEdit, onDelete }) {
  return (
    <div
      dir="rtl"
      className="rounded-2xl border border-gray-200 bg-white p-5 text-right shadow-sm transition hover:shadow-md"
    >
      {/* HEADER */}

      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h3 className="truncate text-lg font-semibold text-gray-800">
            {trip.name || "رحلة بدون اسم"}
          </h3>

          <p className="mt-1 text-sm text-gray-500">
            {formatDateTime(trip.startDate)}
          </p>

          <p className="text-sm text-gray-500">
            ← {formatDateTime(trip.endDate)}
          </p>
        </div>

        <span className="shrink-0 rounded-lg bg-gray-100 px-3 py-1 text-xs font-medium text-gray-600">
          {trip.airline || "بدون شركة طيران"}
        </span>
      </div>

      {/* FLIGHT */}

      <div className="mt-5 grid grid-cols-2 gap-4">
        <div className="rounded-xl bg-gray-50 p-3">
          <p className="text-xs text-gray-400">مطار الوصول</p>

          <p dir="ltr" className="mt-1 font-semibold text-gray-700">
            {trip.arrivalAirport || "—"}
          </p>
        </div>

        <div className="rounded-xl bg-gray-50 p-3">
          <p className="text-xs text-gray-400">مطار المغادرة</p>

          <p dir="ltr" className="mt-1 font-semibold text-gray-700">
            {trip.departureAirport || "—"}
          </p>
        </div>
      </div>

      {/* SEATS */}

      <div className="mt-4 rounded-xl bg-gray-50 p-3">
        <p className="text-xs text-gray-400">المقاعد المحجوزة</p>

        <p className="mt-1 text-lg font-semibold text-gray-700">
          {trip.bookedSeats ?? 0}
        </p>
      </div>

      {/* PROGRAMS */}

      {trip.programs?.length > 0 && (
        <div className="mt-4">
          <p className="text-xs text-gray-400">البرامج</p>

          <div className="mt-2 flex flex-wrap gap-2">
            {trip.programs.map((program) => (
              <span
                key={program._id}
                className="rounded-lg bg-gray-100 px-2.5 py-1 text-xs text-gray-700"
              >
                {program.number ? `${program.number} - ` : ""}
                {program.name || "برنامج بدون اسم"}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* NOTES */}

      {trip.notes && (
        <div className="mt-4 rounded-xl bg-[#D4A017]/5 p-3">
          <p className="text-xs font-medium text-gray-400">ملاحظة</p>

          <p className="mt-1 text-sm text-gray-600">{trip.notes}</p>
        </div>
      )}

      {/* ACTIONS */}

      <div className="mt-6 flex gap-2 border-t border-gray-100 pt-4">
        <button
          type="button"
          onClick={() => onView?.(trip)}
          className="flex-1 rounded-xl border border-gray-200 px-3 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
        >
          عرض
        </button>

        <button
          type="button"
          onClick={() => onEdit?.(trip)}
          className="flex-1 rounded-xl bg-[#D4A017] px-3 py-2 text-sm font-medium text-white transition hover:opacity-90"
        >
          تعديل
        </button>

        <button
          type="button"
          onClick={() => onDelete?.(trip)}
          className="rounded-xl border border-red-200 px-3 py-2 text-sm font-medium text-red-600 transition hover:bg-red-50"
        >
          حذف
        </button>
      </div>
    </div>
  );
}
