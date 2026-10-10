
import { useEffect, useState } from "react";
import {
  Plus,
  Trash2,
  ArrowLeft,
  Plane,
} from "lucide-react";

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
  if (!date) {
    return "";
  }

  const value = new Date(date);

  if (Number.isNaN(value.getTime())) {
    return "";
  }

  const pad = (number) => String(number).padStart(2, "0");

  return `${value.getFullYear()}-${pad(
    value.getMonth() + 1,
  )}-${pad(value.getDate())}`;
};

// =====================================================
// FORMAT DATETIME LOCAL
// =====================================================

const formatDateTimeLocal = (date) => {
  if (!date) {
    return "";
  }

  const value = new Date(date);

  if (Number.isNaN(value.getTime())) {
    return "";
  }

  const pad = (number) => String(number).padStart(2, "0");

  return `${value.getFullYear()}-${pad(
    value.getMonth() + 1,
  )}-${pad(value.getDate())}T${pad(
    value.getHours(),
  )}:${pad(value.getMinutes())}`;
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

  const [routeError, setRouteError] = useState("");

  // =====================================================
  // LOAD FORM
  // =====================================================

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    if (trip) {
      const existingOutbound =
        trip.route &&
        Array.isArray(trip.route.outbound)
          ? trip.route.outbound.map(normalizeSegment)
          : [emptySegment()];

      const existingInbound =
        trip.route &&
        Array.isArray(trip.route.inbound)
          ? trip.route.inbound.map(normalizeSegment)
          : [emptySegment()];

      const existingNotes = Array.isArray(trip.notes)
        ? trip.notes.map((note) => String(note || ""))
        : typeof trip.notes === "string" &&
            trip.notes.trim()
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

        notes:
          existingNotes.length > 0
            ? existingNotes
            : [""],
      });

      setRouteError("");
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

      setRouteError("");
    }
  }, [isOpen, trip]);

  // =====================================================
  // CHANGE INPUT
  // =====================================================

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  // =====================================================
  // ROUTE SEGMENT CHANGE
  // =====================================================

  const handleSegmentChange = (
    direction,
    index,
    field,
    value,
  ) => {
    setForm((previous) => {
      const segments = [
        ...previous.route[direction],
      ];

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

    setRouteError("");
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

    setRouteError("");
  };

  // =====================================================
  // REMOVE SEGMENT
  // =====================================================

  const handleRemoveSegment = (
    direction,
    index,
  ) => {
    setForm((previous) => {
      const segments = previous.route[direction];

      if (segments.length <= 1) {
        return previous;
      }

      return {
        ...previous,

        route: {
          ...previous.route,

          [direction]: segments.filter(
            (_, segmentIndex) =>
              segmentIndex !== index,
          ),
        },
      };
    });

    setRouteError("");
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

      notes: [
        ...previous.notes,
        "",
      ],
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
          (_, noteIndex) =>
            noteIndex !== index,
        ),
      };
    });
  };

  // =====================================================
  // VALIDATE SEGMENTS
  // =====================================================

  const validateSegments = (
    segments,
    directionName,
  ) => {
    const validSegments = segments.filter(
      (segment) =>
        segment.pnr.trim() ||
        segment.date ||
        segment.from.trim() ||
        segment.to.trim() ||
        segment.departureTime ||
        segment.arrivalTime,
    );

    for (const segment of validSegments) {
      if (!segment.pnr.trim()) {
        return `يجب إدخال رقم الطائرة في جميع رحلات ${directionName}.`;
      }

      if (!segment.date) {
        return `يجب إدخال تاريخ جميع رحلات ${directionName}.`;
      }

      if (!segment.from.trim()) {
        return `يجب إدخال مطار المغادرة في جميع رحلات ${directionName}.`;
      }

      if (!segment.to.trim()) {
        return `يجب إدخال مطار الوصول في جميع رحلات ${directionName}.`;
      }

      if (!segment.departureTime) {
        return `يجب إدخال وقت المغادرة في جميع رحلات ${directionName}.`;
      }

      if (!segment.arrivalTime) {
        return `يجب إدخال وقت الوصول في جميع رحلات ${directionName}.`;
      }
    }

    return null;
  };

  // =====================================================
  // SUBMIT
  // =====================================================

  const handleSubmit = async (e) => {
    e.preventDefault();

    // ===================================================
    // VALIDATE OUTBOUND
    // ===================================================

    const outboundError = validateSegments(
      form.route.outbound,
      "الذهاب",
    );

    if (outboundError) {
      setRouteError(outboundError);
      return;
    }

    // ===================================================
    // VALIDATE INBOUND
    // ===================================================

    const inboundError = validateSegments(
      form.route.inbound,
      "الإياب",
    );

    if (inboundError) {
      setRouteError(inboundError);
      return;
    }

    // ===================================================
    // CLEAN ROUTE
    // ===================================================

    const cleanSegments = (segments) => {
      return segments
        .filter(
          (segment) =>
            segment.pnr.trim() ||
            segment.date ||
            segment.from.trim() ||
            segment.to.trim() ||
            segment.departureTime ||
            segment.arrivalTime,
        )
        .map((segment) => ({
          pnr: segment.pnr.trim(),

          date: segment.date
            ? new Date(
                `${segment.date}T00:00:00`,
              )
            : undefined,

          from: segment.from
            .trim()
            .toUpperCase(),

          to: segment.to
            .trim()
            .toUpperCase(),

          departureTime:
            segment.departureTime.trim(),

          arrivalTime:
            segment.arrivalTime.trim(),
        }));
    };

    const outbound = cleanSegments(
      form.route.outbound,
    );

    const inbound = cleanSegments(
      form.route.inbound,
    );

    // ===================================================
    // REQUIRE AT LEAST ONE SEGMENT
    // ===================================================

    if (
      outbound.length === 0 &&
      inbound.length === 0
    ) {
      setRouteError(
        "يجب إضافة رحلة واحدة على الأقل.",
      );

      return;
    }

    // ===================================================
    // NOTES
    // ===================================================

    const notes = form.notes
      .map((note) =>
        String(note || "").trim(),
      )
      .filter(Boolean);

    // ===================================================
    // DATA
    // ===================================================

    const data = {
      name: form.name || undefined,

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

      airline: form.airline
        ? form.airline.trim()
        : undefined,

      route: {
        outbound,
        inbound,
      },

      notes,
    };

    await onSubmit(data);
  };

  // =====================================================
  // DON'T SHOW
  // =====================================================

  if (!isOpen) {
    return null;
  }

  // =====================================================
  // SEGMENT COMPONENT
  // =====================================================

  const renderSegments = (
    direction,
    title,
  ) => {
    const segments =
      form.route[direction];

    return (
      <div>
        {/* SECTION HEADER */}

        <div className="mb-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#D4A017]/10 text-[#A77B00]">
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
            onClick={() =>
              handleAddSegment(direction)
            }
            disabled={isSaving}
            className="flex shrink-0 items-center gap-1.5 rounded-lg border border-[#D4A017]/30 bg-[#D4A017]/5 px-3 py-2 text-xs font-medium text-[#A77B00] transition hover:bg-[#D4A017]/10 disabled:opacity-50"
          >
            <Plus size={15} />
            إضافة رحلة
          </button>
        </div>

        {/* SEGMENTS */}

        <div className="space-y-4">
          {segments.map(
            (segment, index) => (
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
                        handleRemoveSegment(
                          direction,
                          index,
                        )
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
                  {/* PNR */}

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
                          e.target.value,
                        )
                      }
                      placeholder="مثال: 618 V"
                      disabled={isSaving}
                      className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-[#D4A017] focus:ring-2 focus:ring-[#D4A017]/10"
                    />
                  </div>

                  {/* DATE */}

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
                          e.target.value,
                        )
                      }
                      disabled={isSaving}
                      className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-[#D4A017] focus:ring-2 focus:ring-[#D4A017]/10"
                    />
                  </div>
                </div>

                {/* FROM + TO */}

                <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {/* FROM */}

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
                          e.target.value,
                        )
                      }
                      placeholder="مثال: CMN"
                      disabled={isSaving}
                      maxLength={3}
                      className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm uppercase outline-none transition focus:border-[#D4A017] focus:ring-2 focus:ring-[#D4A017]/10"
                    />
                  </div>

                  {/* TO */}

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
                          e.target.value,
                        )
                      }
                      placeholder="مثال: IST"
                      disabled={isSaving}
                      maxLength={3}
                      className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm uppercase outline-none transition focus:border-[#D4A017] focus:ring-2 focus:ring-[#D4A017]/10"
                    />
                  </div>
                </div>

                {/* TIMES */}

                <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {/* DEPARTURE */}

                  <div>
                    <label className="mb-2 block text-xs font-medium text-gray-600">
                      وقت المغادرة
                    </label>

                    <input
                      type="time"
                      value={
                        segment.departureTime
                      }
                      onChange={(e) =>
                        handleSegmentChange(
                          direction,
                          index,
                          "departureTime",
                          e.target.value,
                        )
                      }
                      disabled={isSaving}
                      className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-[#D4A017] focus:ring-2 focus:ring-[#D4A017]/10"
                    />
                  </div>

                  {/* ARRIVAL */}

                  <div>
                    <label className="mb-2 block text-xs font-medium text-gray-600">
                      وقت الوصول
                    </label>

                    <input
                      type="time"
                      value={
                        segment.arrivalTime
                      }
                      onChange={(e) =>
                        handleSegmentChange(
                          direction,
                          index,
                          "arrivalTime",
                          e.target.value,
                        )
                      }
                      disabled={isSaving}
                      className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-[#D4A017] focus:ring-2 focus:ring-[#D4A017]/10"
                    />
                  </div>
                </div>

                {/* PREVIEW */}

                <div className="mt-4 flex items-center justify-center gap-3 rounded-xl bg-white px-4 py-3">
                  <span className="rounded-lg bg-gray-100 px-3 py-1.5 text-sm font-bold text-gray-700">
                    {segment.from || "—"}
                  </span>

                  <div className="flex items-center gap-1 text-xs text-gray-400">
                    <span>
                      {segment.departureTime ||
                        "--:--"}
                    </span>

                    <ArrowLeft size={14} />

                    <span>
                      {segment.arrivalTime ||
                        "--:--"}
                    </span>
                  </div>

                  <span className="rounded-lg bg-gray-100 px-3 py-1.5 text-sm font-bold text-gray-700">
                    {segment.to || "—"}
                  </span>
                </div>
              </div>
            ),
          )}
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
    >
      <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
        {/* HEADER */}

        <div className="flex items-center justify-between border-b border-gray-100 px-6 py-5">
          <div>
            <h2 className="text-xl font-semibold text-gray-800">
              {trip
                ? "تعديل الرحلة"
                : "إضافة رحلة"}
            </h2>

            <p className="mt-1 text-sm text-gray-500">
              {trip
                ? "تحديث معلومات الرحلة"
                : "إنشاء رحلة جديدة"}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-xl text-gray-400 transition hover:bg-gray-100 hover:text-gray-700 disabled:opacity-50"
          >
            ×
          </button>
        </div>

        {/* FORM */}

        <form onSubmit={handleSubmit}>
          <div className="space-y-6 p-6">
            {/* NAME */}

            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">
                اسم الرحلة
              </label>

              <input
                type="text"
                name="name"
                value={form.name}
                onChange={handleChange}
                placeholder="مثال: رحلة الصيف"
                disabled={isSaving}
                className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none transition focus:border-[#D4A017] focus:ring-2 focus:ring-[#D4A017]/10"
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
                  name="startDate"
                  value={form.startDate}
                  onChange={handleChange}
                  disabled={isSaving}
                  className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none transition focus:border-[#D4A017] focus:ring-2 focus:ring-[#D4A017]/10"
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
                  name="endDate"
                  value={form.endDate}
                  onChange={handleChange}
                  disabled={isSaving}
                  className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none transition focus:border-[#D4A017] focus:ring-2 focus:ring-[#D4A017]/10"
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
                  name="airline"
                  value={form.airline}
                  onChange={handleChange}
                  placeholder="مثال: TK أو Flynas"
                  disabled={isSaving}
                  className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none transition focus:border-[#D4A017] focus:ring-2 focus:ring-[#D4A017]/10"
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
                  name="bookedSeats"
                  value={form.bookedSeats}
                  onChange={handleChange}
                  placeholder="0"
                  disabled={isSaving}
                  className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none transition focus:border-[#D4A017] focus:ring-2 focus:ring-[#D4A017]/10"
                />
              </div>
            </div>

            {/* ROUTE */}

            <div className="space-y-6">
              {renderSegments(
                "outbound",
                "الذهاب",
              )}

              <div className="border-t border-gray-100" />

              {renderSegments(
                "inbound",
                "الإياب",
              )}

              {routeError && (
                <div className="rounded-xl bg-red-50 px-4 py-3 text-xs font-medium text-red-500">
                  {routeError}
                </div>
              )}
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
                  className="flex shrink-0 items-center gap-1.5 rounded-lg border border-[#D4A017]/30 bg-[#D4A017]/5 px-3 py-2 text-xs font-medium text-[#A77B00] transition hover:bg-[#D4A017]/10 disabled:opacity-50"
                >
                  <Plus size={15} />
                  إضافة ملاحظة
                </button>
              </div>

              <div className="space-y-3">
                {form.notes.map(
                  (note, index) => (
                    <div
                      key={index}
                      className="flex items-start gap-2"
                    >
                      <textarea
                        value={note}
                        onChange={(e) =>
                          handleNoteChange(
                            index,
                            e.target.value,
                          )
                        }
                        rows={3}
                        disabled={isSaving}
                        placeholder={`الملاحظة ${
                          index + 1
                        }`}
                        className="min-w-0 flex-1 resize-none rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none transition focus:border-[#D4A017] focus:ring-2 focus:ring-[#D4A017]/10"
                      />

                      <button
                        type="button"
                        onClick={() =>
                          handleRemoveNote(
                            index,
                          )
                        }
                        disabled={isSaving}
                        className="mt-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-gray-400 transition hover:bg-red-50 hover:text-red-500 disabled:opacity-50"
                        title="حذف الملاحظة"
                      >
                        <Trash2 size={17} />
                      </button>
                    </div>
                  ),
                )}
              </div>
            </div>
          </div>

          {/* FOOTER */}

          <div className="flex justify-start gap-3 border-t border-gray-100 px-6 py-4">
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="rounded-xl border border-gray-200 px-5 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:opacity-50"
            >
              إلغاء
            </button>

            <button
              type="submit"
              disabled={isSaving}
              className="rounded-xl bg-[#D4A017] px-5 py-2.5 text-sm font-medium text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSaving
                ? "جاري الحفظ..."
                : trip
                  ? "حفظ التغييرات"
                  : "إضافة الرحلة"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}