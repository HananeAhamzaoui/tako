import { useEffect, useState } from "react";
import { Plus, Trash2, ArrowLeft, Plane, X } from "lucide-react";

const emptySegment = () => ({
  pnr: "",
  date: "",
  from: "",
  to: "",
  departureTime: "",
  arrivalTime: "",
});

const initialForm = {
  name: "",
  startDate: "",
  endDate: "",
  bookedSeats: "",
  airline: "",
  route: {
    outbound: [emptySegment()],
    inbound: [emptySegment()],
  },
  notes: [""],
};

// =====================================================
// FORMAT DATE
// =====================================================

const formatDate = (date) => {
  if (!date) return "";

  if (typeof date === "string") {
    const match = date.match(/^(\d{4}-\d{2}-\d{2})/);
    if (match) return match[1];
  }

  const value = new Date(date);
  if (Number.isNaN(value.getTime())) return "";

  const pad = (number) => String(number).padStart(2, "0");

  return `${ value.getFullYear() } -${
  pad(
    value.getMonth() + 1
  )
} -${ pad(value.getDate()) } `;
};

// =====================================================
// FORMAT DATETIME LOCAL
// =====================================================

const formatDateTimeLocal = (date) => {
  if (!date) return "";

  // Keep datetime-local values as they are.
  if (typeof date === "string") {
    const match = date.match(
      /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2})/
    );

    if (match) return match[1];
  }

  const value = new Date(date);
  if (Number.isNaN(value.getTime())) return "";

  const pad = (number) => String(number).padStart(2, "0");

  return `${ value.getFullYear() } -${
  pad(
    value.getMonth() + 1
  )
} -${ pad(value.getDate()) }T${
  pad(
    value.getHours()
  )
}:${ pad(value.getMinutes()) } `;
};

// =====================================================
// NORMALIZE EXISTING SEGMENT
// =====================================================

const normalizeSegment = (segment) => {
  if (!segment || typeof segment !== "object") {
    return emptySegment();
  }

  return {
    pnr: String(segment.pnr || ""),
    date: formatDate(segment.date),
    from: String(segment.from || "").toUpperCase(),
    to: String(segment.to || "").toUpperCase(),
    departureTime: String(segment.departureTime || ""),
    arrivalTime: String(segment.arrivalTime || ""),
  };
};

// =====================================================
// COMPONENT
// =====================================================

export default function TripModal({
  isOpen,
  onClose,
  onSubmit,
  trip = null,
  isSaving = false,
}) {
  const [form, setForm] = useState(initialForm);

  // =====================================================
  // LOAD FORM
  // =====================================================

  useEffect(() => {
    if (!isOpen) return;

    if (trip) {
      const existingOutbound =
        trip.route && Array.isArray(trip.route.outbound)
          ? trip.route.outbound.map(normalizeSegment)
          : [emptySegment()];

      const existingInbound =
        trip.route && Array.isArray(trip.route.inbound)
          ? trip.route.inbound.map(normalizeSegment)
          : [emptySegment()];

      const existingNotes = Array.isArray(trip.notes)
        ? trip.notes.map((note) => String(note || ""))
        : typeof trip.notes === "string" && trip.notes.trim()
          ? [trip.notes]
          : [""];

      setForm({
        name: trip.name || "",
        startDate: formatDateTimeLocal(trip.startDate),
        endDate: formatDateTimeLocal(trip.endDate),
        bookedSeats:
          trip.bookedSeats !== undefined &&
          trip.bookedSeats !== null
            ? String(trip.bookedSeats)
            : "",
        airline: trip.airline || "",
        route: {
          outbound:
            existingOutbound.length > 0
              ? existingOutbound
              : [emptySegment()],
          inbound:
            existingInbound.length > 0
              ? existingInbound
              : [emptySegment()],
        },
        notes: existingNotes.length > 0 ? existingNotes : [""],
      });
    } else {
      setForm({
        name: "",
        startDate: "",
        endDate: "",
        bookedSeats: "",
        airline: "",
        route: {
          outbound: [emptySegment()],
          inbound: [emptySegment()],
        },
        notes: [""],
      });
    }
  }, [isOpen, trip]);

  // =====================================================
  // CHANGE MAIN INPUTS
  // =====================================================

  const handleChange = (field, value) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  // =====================================================
  // ROUTE SEGMENT CHANGE
  // =====================================================

  const handleSegmentChange = (
    direction,
    index,
    field,
    value
  ) => {
    setForm((previous) => {
      const segments = [...previous.route[direction]];

      segments[index] = {
        ...segments[index],
        [field]:
          field === "from" || field === "to"
            ? value.toUpperCase()
            : value,
      };

      return {
        ...previous,
        route: {
          ...previous.route,
          [direction]: segments,
        },
      };
    });
  };

  // =====================================================
  // ADD SEGMENT
  // =====================================================

  const handleAddSegment = (direction) => {
    setForm((previous) => ({
      ...previous,
      route: {
        ...previous.route,
        [direction]: [
          ...previous.route[direction],
          emptySegment(),
        ],
      },
    }));
  };

  // =====================================================
  // REMOVE SEGMENT
  // =====================================================

  const handleRemoveSegment = (direction, index) => {
    setForm((previous) => {
      const segments = previous.route[direction];

      if (segments.length <= 1) return previous;

      return {
        ...previous,
        route: {
          ...previous.route,
          [direction]: segments.filter(
            (_, segmentIndex) => segmentIndex !== index
          ),
        },
      };
    });
  };

  // =====================================================
  // NOTES
  // =====================================================

  const handleNoteChange = (index, value) => {
    setForm((previous) => {
      const notes = [...previous.notes];
      notes[index] = value;

      return {
        ...previous,
        notes,
      };
    });
  };

  const handleAddNote = () => {
    setForm((previous) => ({
      ...previous,
      notes: [...previous.notes, ""],
    }));
  };

  const handleRemoveNote = (index) => {
    setForm((previous) => {
      if (previous.notes.length <= 1) {
        return {
          ...previous,
          notes: [""],
        };
      }

      return {
        ...previous,
        notes: previous.notes.filter(
          (_, noteIndex) => noteIndex !== index
        ),
      };
    });
  };

  // =====================================================
  // SUBMIT
  // No validation messages.
  // Empty forms are allowed.
  // =====================================================

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (isSaving) return;

    const cleanSegments = (segments) =>
      segments
        .filter(
          (segment) =>
            segment.pnr.trim() ||
            segment.date ||
            segment.from.trim() ||
            segment.to.trim() ||
            segment.departureTime ||
            segment.arrivalTime
        )
        .map((segment) => ({
          pnr: segment.pnr.trim(),
          date: segment.date || undefined,
          from: segment.from.trim().toUpperCase(),
          to: segment.to.trim().toUpperCase(),
          departureTime: segment.departureTime.trim(),
          arrivalTime: segment.arrivalTime.trim(),
        }));

    const outbound = cleanSegments(form.route.outbound);
    const inbound = cleanSegments(form.route.inbound);

    const notes = form.notes
      .map((note) => String(note || "").trim())
      .filter(Boolean);

    const data = {
      name: form.name.trim() || undefined,
      startDate: form.startDate
        ? new Date(form.startDate)
        : undefined,
      endDate: form.endDate
        ? new Date(form.endDate)
        : undefined,
      bookedSeats:
        form.bookedSeats === ""
          ? 0
          : Number(form.bookedSeats),
      airline: form.airline.trim() || undefined,
      route: {
        outbound,
        inbound,
      },
      notes,
    };

    await onSubmit(data);
  };

  if (!isOpen) return null;

  // =====================================================
  // SEGMENT COMPONENT
  // =====================================================

  const renderSegments = (direction, title) => {
    const segments = form.route[direction];

    return (
      <div>
        {/* SECTION HEADER */}
        <div className="mb-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#D17146]/10 text-[#D17146]">
              <Plane size={17} />
            </div>

            <div>
              <h3 className="text-sm font-semibold text-gray-800">
                {title}
              </h3>

              <p className="mt-0.5 text-xs text-gray-400">
                {direction === "outbound"
                  ? "رحلة الذهاب"
                  : "رحلة العودة"}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => handleAddSegment(direction)}
            disabled={isSaving}
            className="flex shrink-0 items-center gap-1.5 rounded-lg border border-[#D17146]/30 bg-[#D17146]/5 px-3 py-2 text-xs font-medium text-[#B65D38] transition hover:bg-[#D17146]/10 disabled:opacity-50"
          >
            <Plus size={15} />
            إضافة رحلة
          </button>
        </div>

        {/* SEGMENTS */}
        <div className="space-y-4">
          {segments.map((segment, index) => (
            <div
              key={index}
              className="rounded-2xl border border-gray-200 bg-gray-50/50 p-4"
            >
              {/* SEGMENT HEADER */}
              <div className="mb-4 flex items-center justify-between">
                <span className="text-xs font-semibold text-gray-500">
                  الرحلة {index + 1}
                </span>

                {segments.length > 1 && (
                  <button
                    type="button"
                    onClick={() =>
                      handleRemoveSegment(direction, index)
                    }
                    disabled={isSaving}
                    className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-400 transition hover:bg-red-50 hover:text-red-500 disabled:opacity-50"
                    title="حذف الرحلة"
                  >
                    <Trash2 size={16} />
                  </button>
                )}
              </div>

              {/* PNR + DATE */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-xs font-medium text-gray-600">
                    رقم الطائرة
                  </label>

                  <input
                    type="text"
                    value={segment.pnr}
                    onChange={(e) =>
                      handleSegmentChange(
                        direction,
                        index,
                        "pnr",
                        e.target.value
                      )
                    }
                    placeholder="مثال: 618 V"
                    disabled={isSaving}
                    className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-[#D17146] focus:ring-2 focus:ring-[#D17146]/10"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-xs font-medium text-gray-600">
                    التاريخ
                  </label>

                  <input
                    type="date"
                    value={segment.date}
                    onChange={(e) =>
                      handleSegmentChange(
                        direction,
                        index,
                        "date",
                        e.target.value
                      )
                    }
                    disabled={isSaving}
                    className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-[#D17146] focus:ring-2 focus:ring-[#D17146]/10"
                  />
                </div>
              </div>

              {/* FROM + TO */}
              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-xs font-medium text-gray-600">
                    من
                  </label>

                  <input
                    type="text"
                    value={segment.from}
                    onChange={(e) =>
                      handleSegmentChange(
                        direction,
                        index,
                        "from",
                        e.target.value
                      )
                    }
                    placeholder="مثال: CMN"
                    disabled={isSaving}
                    maxLength={3}
                    className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm uppercase outline-none transition focus:border-[#D17146] focus:ring-2 focus:ring-[#D17146]/10"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-xs font-medium text-gray-600">
                    إلى
                  </label>

                  <input
                    type="text"
                    value={segment.to}
                    onChange={(e) =>
                      handleSegmentChange(
                        direction,
                        index,
                        "to",
                        e.target.value
                      )
                    }
                    placeholder="مثال: JED"
                    disabled={isSaving}
                    maxLength={3}
                    className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm uppercase outline-none transition focus:border-[#D17146] focus:ring-2 focus:ring-[#D17146]/10"
                  />
                </div>
              </div>

              {/* TIMES */}
              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-xs font-medium text-gray-600">
                    وقت المغادرة
                  </label>

                  <input
                    type="time"
                    value={segment.departureTime}
                    onChange={(e) =>
                      handleSegmentChange(
                        direction,
                        index,
                        "departureTime",
                        e.target.value
                      )
                    }
                    disabled={isSaving}
                    className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-[#D17146] focus:ring-2 focus:ring-[#D17146]/10"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-xs font-medium text-gray-600">
                    وقت الوصول
                  </label>

                  <input
                    type="time"
                    value={segment.arrivalTime}
                    onChange={(e) =>
                      handleSegmentChange(
                        direction,
                        index,
                        "arrivalTime",
                        e.target.value
                      )
                    }
                    disabled={isSaving}
                    className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-[#D17146] focus:ring-2 focus:ring-[#D17146]/10"
                  />
                </div>
              </div>

              {/* PREVIEW */}
              <div className="mt-4 flex items-center justify-center gap-3 rounded-xl bg-white px-4 py-3">
                <span className="rounded-lg bg-gray-100 px-3 py-1.5 text-sm font-bold text-gray-700">
                  {segment.from || "—"}
                </span>

                <div className="flex items-center gap-1 text-xs text-gray-400">
                  <span>{segment.departureTime || "--:--"}</span>
                  <ArrowLeft size={14} />
                  <span>{segment.arrivalTime || "--:--"}</span>
                </div>

                <span className="rounded-lg bg-gray-100 px-3 py-1.5 text-sm font-bold text-gray-700">
                  {segment.to || "—"}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  };

  // =====================================================
  // MODAL
  // =====================================================

  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#101827]/65 p-3 backdrop-blur-[5px] sm:p-6"
    >
      <div className="relative flex max-h-[94vh] w-full max-w-3xl flex-col overflow-hidden rounded-[26px] border border-white/70 bg-white shadow-[0_32px_100px_-20px_rgba(15,23,42,0.45)] sm:max-h-[90vh]">
        {/* TOP LINE */}
        <div className="h-[4px] w-full shrink-0 bg-gradient-to-l from-[#D17146] via-[#E5A06C] to-[#2E72A8]" />

        {/* HEADER */}
        <div className="relative shrink-0 overflow-hidden border-b border-[#E5EAF1] bg-gradient-to-l from-[#FFF8F3] via-white to-[#F3F8FC] px-5 py-5 sm:px-7 sm:py-6">
          <div className="pointer-events-none absolute -left-12 -top-20 h-44 w-44 rounded-full border border-[#2E72A8]/10" />
          <div className="pointer-events-none absolute -left-3 -top-12 h-28 w-28 rounded-full border border-[#2E72A8]/10" />
          <div className="pointer-events-none absolute -right-16 -bottom-24 h-48 w-48 rounded-full bg-[#D17146]/[0.035]" />

          <div className="relative flex items-center justify-between gap-4">
            <div className="flex min-w-0 items-center gap-4">
              <div className="relative flex h-[54px] w-[54px] shrink-0 items-center justify-center rounded-2xl border border-[#D17146]/15 bg-gradient-to-br from-[#D17146] to-[#B95B37] text-white shadow-[0_8px_20px_-8px_rgba(209,113,70,0.65)]">
                <Plane size={25} strokeWidth={1.9} />
                <div className="absolute -bottom-1 -left-1 h-3.5 w-3.5 rounded-full border-[3px] border-white bg-[#2E72A8]" />
              </div>

              <div className="min-w-0">
                <div className="mb-1.5 flex items-center gap-2">
                  <span className="inline-flex items-center rounded-md border border-[#D17146]/15 bg-[#D17146]/[0.07] px-2 py-0.5 text-[10px] font-bold text-[#B65D38]">
                    إدارة الرحلات
                  </span>
                </div>

                <h2 className="text-xl font-extrabold tracking-tight text-[#1E293B] sm:text-[23px]">
                  {trip ? "تعديل الرحلة" : "إضافة رحلة"}
                </h2>

                <p className="mt-1 text-xs font-medium text-[#8290A2] sm:text-[13px]">
                  {trip
                    ? "تحديث معلومات الرحلة"
                    : "إنشاء رحلة جديدة"}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="group flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#E3E8EF] bg-white/90 text-[#64748B] shadow-sm transition-all duration-200 hover:border-red-200 hover:bg-red-50 hover:text-red-500 disabled:cursor-not-allowed disabled:opacity-50"
              title="إغلاق"
            >
              <X
                size={19}
                strokeWidth={2}
                className="transition-transform duration-200 group-hover:rotate-90"
              />
            </button>
          </div>
        </div>

        {/* FORM */}
        <form
          noValidate
          onSubmit={handleSubmit}
          className="flex min-h-0 flex-1 flex-col"
        >
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-6 sm:px-7">
            <div className="space-y-6">
              {/* NAME */}
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  اسم الرحلة
                </label>

                <input
                  type="text"
                  dir="auto"
                  value={form.name}
                  onChange={(e) =>
                    handleChange("name", e.target.value)
                  }
                  placeholder="مثال: رحلة 01 يناير"
                  disabled={isSaving}
                  className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm text-left outline-none transition focus:border-[#D17146] focus:ring-2 focus:ring-[#D17146]/10"
                />
              </div>

              {/* DATES */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700">
                    تاريخ ووقت الانطلاق
                  </label>

                  <input
                    type="datetime-local"
                    value={form.startDate}
                    onChange={(e) =>
                      handleChange("startDate", e.target.value)
                    }
                    disabled={isSaving}
                    className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none transition focus:border-[#D17146] focus:ring-2 focus:ring-[#D17146]/10"
                  />

                  <p className="mt-1 text-xs text-gray-400">
                    اليوم / الشهر / السنة + الوقت
                  </p>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700">
                    تاريخ ووقت العودة
                  </label>

                  <input
                    type="datetime-local"
                    value={form.endDate}
                    onChange={(e) =>
                      handleChange("endDate", e.target.value)
                    }
                    disabled={isSaving}
                    className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none transition focus:border-[#D17146] focus:ring-2 focus:ring-[#D17146]/10"
                  />

                  <p className="mt-1 text-xs text-gray-400">
                    اليوم / الشهر / السنة + الوقت
                  </p>
                </div>
              </div>

              {/* AIRLINE + SEATS */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700">
                    شركة الطيران
                  </label>

                  <input
                    type="text"
                    value={form.airline}
                    onChange={(e) =>
                      handleChange("airline", e.target.value)
                    }
                    placeholder="مثال: FLY"
                    disabled={isSaving}
                    className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none transition focus:border-[#D17146] focus:ring-2 focus:ring-[#D17146]/10"
                  />

                  <p className="mt-1 text-xs text-gray-400">
                    يمكنك إدخال أي شركة طيران
                  </p>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-700">
                    المقاعد المحجوزة
                  </label>

                  <input
                    type="number"
                    min="0"
                    value={form.bookedSeats}
                    onChange={(e) =>
                      handleChange("bookedSeats", e.target.value)
                    }
                    placeholder="0"
                    disabled={isSaving}
                    className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none transition focus:border-[#D17146] focus:ring-2 focus:ring-[#D17146]/10"
                  />
                </div>
              </div>

              {/* ROUTE */}
              <div className="space-y-6">
                {renderSegments("outbound", "الذهاب")}

                <div className="border-t border-gray-100" />

                {renderSegments("inbound", "الإياب")}
              </div>

              {/* NOTES */}
              <div>
                <div className="mb-3 flex items-center justify-between gap-3">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">
                      ملاحظات
                    </label>

                    <p className="mt-1 text-xs text-gray-400">
                      يمكنك إضافة أكثر من ملاحظة
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleAddNote}
                    disabled={isSaving}
                    className="flex shrink-0 items-center gap-1.5 rounded-lg border border-[#D17146]/30 bg-[#D17146]/5 px-3 py-2 text-xs font-medium text-[#B65D38] transition hover:bg-[#D17146]/10 disabled:opacity-50"
                  >
                    <Plus size={15} />
                    إضافة ملاحظة
                  </button>
                </div>

                <div className="space-y-3">
                  {form.notes.map((note, index) => (
                    <div
                      key={index}
                      className="flex items-start gap-2"
                    >
                      <textarea
                        value={note}
                        onChange={(e) =>
                          handleNoteChange(index, e.target.value)
                        }
                        rows={3}
                        disabled={isSaving}
                        placeholder={`الملاحظة ${ index + 1 } `}
                        className="min-w-0 flex-1 resize-none rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none transition focus:border-[#D17146] focus:ring-2 focus:ring-[#D17146]/10"
                      />

                      <button
                        type="button"
                        onClick={() => handleRemoveNote(index)}
                        disabled={isSaving}
                        className="mt-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-gray-400 transition hover:bg-red-50 hover:text-red-500 disabled:opacity-50"
                        title="حذف الملاحظة"
                      >
                        <Trash2 size={17} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* FOOTER */}
          <div className="relative shrink-0 border-t border-[#E6EBF1] bg-gradient-to-l from-[#FAFBFD] to-white px-5 py-4 sm:px-7">
            <div className="flex items-center justify-start gap-3">
              <button
                type="button"
                onClick={onClose}
                disabled={isSaving}
                className="rounded-xl border border-[#DFE5ED] bg-white px-5 py-2.5 text-sm font-medium text-gray-700 shadow-sm transition hover:bg-gray-50 disabled:opacity-50"
              >
                إلغاء
              </button>

              <button
                type="submit"
                disabled={isSaving}
                className="rounded-xl bg-[#D17146] px-5 py-2.5 text-sm font-medium text-white transition hover:bg-[#B95B37] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isSaving
                  ? "جاري الحفظ..."
                  : trip
                    ? "حفظ التغييرات"
                    : "إضافة الرحلة"}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}