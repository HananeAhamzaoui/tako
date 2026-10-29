import { useEffect, useState } from "react";
import { swalWarning } from "../../utils/swal";
import {
  ArrowLeft, CalendarDays, CheckCircle2,
  ClipboardList, FileText, Loader2, Plane, Plus,
  Trash2, Users, X,
} from "lucide-react";

const BLUE = "#2e72a8";
const ORANGE = "#d17146";

const emptySegment = () => ({
  pnr: "", date: "", from: "", to: "",
  departureTime: "", arrivalTime: "",
});

const initialForm = {
  name: "", startDate: "", endDate: "", bookedSeats: "", airline: "",
  route: { outbound: [emptySegment()], inbound: [emptySegment()] },
  notes: [""],
};

// =====================================================
// DATE HELPERS (SAME BEHAVIOR)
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
  return `${value.getFullYear()}-${pad(value.getMonth() + 1)}-${pad(value.getDate())}`;
};

const formatDateTimeLocal = (date) => {
  if (!date) return "";
  if (typeof date === "string") {
    const match = date.match(/^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2})/);
    if (match) return match[1];
  }
  const value = new Date(date);
  if (Number.isNaN(value.getTime())) return "";
  const pad = (number) => String(number).padStart(2, "0");
  return `${value.getFullYear()}-${pad(value.getMonth() + 1)}-${pad(value.getDate())}T${pad(value.getHours())}:${pad(value.getMinutes())}`;
};

const normalizeSegment = (segment) => {
  if (!segment || typeof segment !== "object") return emptySegment();
  return {
    pnr: String(segment.pnr || ""),
    date: formatDate(segment.date),
    from: String(segment.from || "").toUpperCase(),
    to: String(segment.to || "").toUpperCase(),
    departureTime: String(segment.departureTime || ""),
    arrivalTime: String(segment.arrivalTime || ""),
  };
};

export default function TripModal({
  isOpen, onClose, onSubmit, trip = null, isSaving = false,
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
          trip.bookedSeats !== undefined && trip.bookedSeats !== null
            ? String(trip.bookedSeats)
            : "",
        airline: trip.airline || "",
        route: {
          outbound: existingOutbound.length > 0 ? existingOutbound : [emptySegment()],
          inbound: existingInbound.length > 0 ? existingInbound : [emptySegment()],
        },
        notes: existingNotes.length > 0 ? existingNotes : [""],
      });
    } else {
      setForm({
        name: "", startDate: "", endDate: "", bookedSeats: "", airline: "",
        route: { outbound: [emptySegment()], inbound: [emptySegment()] },
        notes: [""],
      });
    }
  }, [isOpen, trip]);

  // =====================================================
  // FORM HANDLERS (UNCHANGED)
  // =====================================================

  const handleChange = (field, value) => {
    setForm((previous) => ({ ...previous, [field]: value }));
  };

  const handleSegmentChange = (direction, index, field, value) => {
    setForm((previous) => {
      const segments = [...previous.route[direction]];
      segments[index] = {
        ...segments[index],
        [field]: field === "from" || field === "to" ? value.toUpperCase() : value,
      };
      return {
        ...previous,
        route: { ...previous.route, [direction]: segments },
      };
    });
  };

  const handleAddSegment = (direction) => {
    setForm((previous) => ({
      ...previous,
      route: {
        ...previous.route,
        [direction]: [...previous.route[direction], emptySegment()],
      },
    }));
  };

  const handleRemoveSegment = (direction, index) => {
    setForm((previous) => {
      const segments = previous.route[direction];
      if (segments.length <= 1) return previous;
      return {
        ...previous,
        route: {
          ...previous.route,
          [direction]: segments.filter((_, segmentIndex) => segmentIndex !== index),
        },
      };
    });
  };

  const handleNoteChange = (index, value) => {
    setForm((previous) => {
      const notes = [...previous.notes];
      notes[index] = value;
      return { ...previous, notes };
    });
  };

  const handleAddNote = () => {
    setForm((previous) => ({ ...previous, notes: [...previous.notes, ""] }));
  };

  const handleRemoveNote = (index) => {
    setForm((previous) => {
      if (previous.notes.length <= 1) return { ...previous, notes: [""] };
      return {
        ...previous,
        notes: previous.notes.filter((_, noteIndex) => noteIndex !== index),
      };
    });
  };

  // =====================================================
  // REQUIRED FIELDS VALIDATION
  // =====================================================

  const validateForm = () => {
    const requiredMain = [
      "name",
      "startDate",
      "endDate",
      "airline",
      "bookedSeats",
    ];

    for (const key of requiredMain) {
      if (String(form[key] ?? "").trim() === "") {
        return false;
      }
    }

    if (
      !Number.isFinite(Number(form.bookedSeats)) ||
      Number(form.bookedSeats) < 0
    ) {
      return false;
    }

    const segmentFields = [
      "pnr",
      "date",
      "from",
      "to",
      "departureTime",
      "arrivalTime",
    ];

    for (const direction of ["outbound", "inbound"]) {
      const segments = form.route[direction];

      if (!segments.length) {
        return false;
      }

      for (const segment of segments) {
        for (const key of segmentFields) {
          if (String(segment[key] ?? "").trim() === "") {
            return false;
          }
        }
      }
    }

    return true;
  };

  // =====================================================
  // SUBMIT (ORIGINAL PAYLOAD)
  // =====================================================

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSaving) return;

    if (!validateForm()) {
      await swalWarning("يرجى ادخال جميع المعلومات");
      return;
    }

    const cleanSegments = (segments) =>
      segments
        .filter(
          (segment) =>
            segment.pnr.trim() || segment.date || segment.from.trim() ||
            segment.to.trim() || segment.departureTime || segment.arrivalTime,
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
    const notes = form.notes.map((note) => String(note || "").trim()).filter(Boolean);

    const data = {
      name: form.name.trim() || undefined,
      startDate: form.startDate ? new Date(form.startDate) : undefined,
      endDate: form.endDate ? new Date(form.endDate) : undefined,
      bookedSeats: form.bookedSeats === "" ? 0 : Number(form.bookedSeats),
      airline: form.airline.trim() || undefined,
      route: { outbound, inbound },
      notes,
    };

    await onSubmit(data);
  };

  if (!isOpen) return null;

  // =====================================================
  // SHARED PAYMENTMODAL STYLES
  // =====================================================

  const inputClass =
    "w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-[#2e72a8] focus:ring-4 focus:ring-[#2e72a8]/10 disabled:cursor-not-allowed disabled:opacity-60";
  const labelClass = "mb-2 block text-sm font-semibold text-slate-700";

  // =====================================================
  // FLIGHT SEGMENTS
  // =====================================================

  const renderSegments = (direction, title) => {
    const segments = form.route[direction];
    return (
      <section>
        <div className="mb-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className="flex h-9 w-9 items-center justify-center rounded-xl"
              style={{ backgroundColor: `${ORANGE}15`, color: ORANGE }}
            >
              <Plane size={18} />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-800">{title}</h3>
              <p className="text-xs text-slate-400">
                {direction === "outbound" ? "رحلة الذهاب" : "رحلة العودة"}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => handleAddSegment(direction)}
            disabled={isSaving}
            className="flex shrink-0 items-center gap-2 rounded-xl border border-[#d17146]/20 bg-[#d17146]/10 px-3 py-2 text-xs font-bold text-[#d17146] transition hover:bg-[#d17146]/15 disabled:opacity-50"
          >
            <Plus size={16} /> إضافة رحلة
          </button>
        </div>

        <div className="space-y-4">
          {segments.map((segment, index) => (
            <div key={index} className="rounded-2xl border border-slate-200 bg-slate-50/70 p-5">
              <div className="mb-4 flex items-center justify-between">
                <span className="rounded-full bg-[#2e72a8]/10 px-3 py-1 text-xs font-bold text-[#2e72a8]">
                  الرحلة {index + 1}
                </span>
                {segments.length > 1 && (
                  <button
                    type="button"
                    onClick={() => handleRemoveSegment(direction, index)}
                    disabled={isSaving}
                    className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-400 transition hover:bg-red-50 hover:text-red-500 disabled:opacity-50"
                    title="حذف الرحلة"
                  >
                    <Trash2 size={17} />
                  </button>
                )}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className={labelClass}>رقم الطائرة</label>
                  <input type="text" value={segment.pnr} required disabled={isSaving}
                    onChange={(e) => handleSegmentChange(direction, index, "pnr", e.target.value)}
                    placeholder="مثال: 618 V" className={inputClass} />
                </div>
                <div>
                  <label className={labelClass}>التاريخ</label>
                  <input type="date" value={segment.date} required disabled={isSaving}
                    onChange={(e) => handleSegmentChange(direction, index, "date", e.target.value)}
                    className={inputClass} />
                </div>
                <div>
                  <label className={labelClass}>من</label>
                  <input type="text" value={segment.from} required disabled={isSaving}
                    maxLength={3} placeholder="مثال: CMN"
                    onChange={(e) => handleSegmentChange(direction, index, "from", e.target.value)}
                    className={`${inputClass} uppercase`} />
                </div>
                <div>
                  <label className={labelClass}>إلى</label>
                  <input type="text" value={segment.to} required disabled={isSaving}
                    maxLength={3} placeholder="مثال: JED"
                    onChange={(e) => handleSegmentChange(direction, index, "to", e.target.value)}
                    className={`${inputClass} uppercase`} />
                </div>
                <div>
                  <label className={labelClass}>وقت المغادرة</label>
                  <input type="time" value={segment.departureTime} required disabled={isSaving}
                    onChange={(e) => handleSegmentChange(direction, index, "departureTime", e.target.value)}
                    className={inputClass} />
                </div>
                <div>
                  <label className={labelClass}>وقت الوصول</label>
                  <input type="time" value={segment.arrivalTime} required disabled={isSaving}
                    onChange={(e) => handleSegmentChange(direction, index, "arrivalTime", e.target.value)}
                    className={inputClass} />
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3">
                <span className="rounded-lg bg-[#2e72a8]/10 px-3 py-1.5 text-sm font-bold text-[#2e72a8]">
                  {segment.from || "—"}
                </span>
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <span>{segment.departureTime || "--:--"}</span>
                  <ArrowLeft size={16} className="text-[#d17146]" />
                  <span>{segment.arrivalTime || "--:--"}</span>
                </div>
                <span className="rounded-lg bg-[#2e72a8]/10 px-3 py-1.5 text-sm font-bold text-[#2e72a8]">
                  {segment.to || "—"}
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>
    );
  };

  // =====================================================
  // MODAL
  // =====================================================

  return (
    <div dir="rtl" className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-[2px]">
      <div className="flex max-h-[94vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl">
        {/* HEADER */}
        <div
          className="relative shrink-0 overflow-hidden px-6 py-5"
          style={{ background: "linear-gradient(135deg, #2e72a8 0%, #245f8d 100%)" }}
        >
          <div className="pointer-events-none absolute -left-10 -top-16 h-40 w-40 rounded-full bg-white/10" />
          <div className="pointer-events-none absolute -bottom-20 right-20 h-36 w-36 rounded-full bg-[#d17146]/20" />
          <div className="relative flex items-center justify-between gap-4">
            <div className="flex min-w-0 items-center gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/15 shadow-inner ring-1 ring-white/20">
                <Plane size={24} strokeWidth={1.8} className="text-white" />
              </div>
              <div className="min-w-0 text-right">
                <h2 className="text-xl font-bold text-white">
                  {trip ? "تعديل الرحلة" : "إضافة رحلة"}
                </h2>
                <p className="mt-1 text-sm text-white/75">
                  {trip ? "تحديث معلومات الرحلة" : "إنشاء رحلة جديدة"}
                </p>
              </div>
            </div>
            <button type="button" onClick={onClose} disabled={isSaving}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/10 text-white transition hover:bg-white/20 disabled:opacity-50"
              aria-label="إغلاق">
              <X size={20} />
            </button>
          </div>
        </div>

        <form noValidate onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="min-h-0 flex-1 space-y-6 overflow-y-auto px-6 py-6">
            {/* TRIP DETAILS */}
            <section>
              <div className="mb-4 flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl"
                  style={{ backgroundColor: `${BLUE}12`, color: BLUE }}>
                  <ClipboardList size={18} />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-800">معلومات الرحلة</h3>
                  <p className="text-xs text-slate-400">البيانات الأساسية للرحلة</p>
                </div>
              </div>
              <div>
                <label className={labelClass}>اسم الرحلة</label>
                <input type="text" dir="auto" value={form.name} required disabled={isSaving}
                  onChange={(e) => handleChange("name", e.target.value)}
                  className={inputClass} />
              </div>
            </section>

            {/* DATES */}
            <section>
              <div className="mb-4 flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl"
                  style={{ backgroundColor: `${ORANGE}15`, color: ORANGE }}>
                  <CalendarDays size={18} />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-800">مواعيد الرحلة</h3>
                  <p className="text-xs text-slate-400">تاريخ ووقت الانطلاق والعودة</p>
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className={labelClass}>تاريخ ووقت الانطلاق</label>
                  <input type="datetime-local" value={form.startDate} required disabled={isSaving}
                    onChange={(e) => handleChange("startDate", e.target.value)} className={inputClass} />
                  <p className="mt-1.5 text-xs text-slate-400">اليوم / الشهر / السنة + الوقت</p>
                </div>
                <div>
                  <label className={labelClass}>تاريخ ووقت العودة</label>
                  <input type="datetime-local" value={form.endDate} required disabled={isSaving}
                    onChange={(e) => handleChange("endDate", e.target.value)} className={inputClass} />
                  <p className="mt-1.5 text-xs text-slate-400">اليوم / الشهر / السنة + الوقت</p>
                </div>
              </div>
            </section>

            {/* AIRLINE + SEATS */}
            <section>
              <div className="mb-4 flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl"
                  style={{ backgroundColor: `${BLUE}12`, color: BLUE }}>
                  <Users size={18} />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-800">الطيران والمقاعد</h3>
                  <p className="text-xs text-slate-400">شركة الطيران وعدد المقاعد المحجوزة</p>
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className={labelClass}>شركة الطيران</label>
                  <input type="text" value={form.airline} required disabled={isSaving}
                    onChange={(e) => handleChange("airline", e.target.value)}
                    placeholder="مثال: FLY" className={inputClass} />
                  <p className="mt-1.5 text-xs text-slate-400">يمكنك إدخال أي شركة طيران</p>
                </div>
                <div>
                  <label className={labelClass}>المقاعد المحجوزة</label>
                  <input type="number" min="0" value={form.bookedSeats} required disabled={isSaving}
                    onChange={(e) => handleChange("bookedSeats", e.target.value)}
                    placeholder="0" className={inputClass} />
                </div>
              </div>
            </section>

            {renderSegments("outbound", "الذهاب")}
            <div className="border-t border-slate-200" />
            {renderSegments("inbound", "الإياب")}

            {/* NOTES */}
            <section>
              <div className="mb-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-500">
                    <FileText size={18} />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-800">ملاحظات</h3>
                    <p className="text-xs text-slate-400">يمكنك إضافة أكثر من ملاحظة</p>
                  </div>
                </div>
                <button type="button" onClick={handleAddNote} disabled={isSaving}
                  className="flex shrink-0 items-center gap-2 rounded-xl border border-[#d17146]/20 bg-[#d17146]/10 px-3 py-2 text-xs font-bold text-[#d17146] transition hover:bg-[#d17146]/15 disabled:opacity-50">
                  <Plus size={16} /> إضافة ملاحظة
                </button>
              </div>
              <div className="space-y-3">
                {form.notes.map((note, index) => (
                  <div key={index} className="flex items-start gap-2">
                    <textarea value={note} disabled={isSaving} rows={3}
                      onChange={(e) => handleNoteChange(index, e.target.value)}
                      placeholder={`الملاحظة ${index + 1}`}
                      className={`${inputClass} min-w-0 flex-1 resize-none`} />
                    <button type="button" onClick={() => handleRemoveNote(index)} disabled={isSaving}
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-slate-400 transition hover:bg-red-50 hover:text-red-500 disabled:opacity-50"
                      title="حذف الملاحظة">
                      <Trash2 size={17} />
                    </button>
                  </div>
                ))}
              </div>
            </section>

          </div>

          {/* FOOTER */}
          <div className="flex shrink-0 items-center justify-between gap-3 border-t border-slate-200 bg-white px-6 py-4">
            <div className="hidden items-center gap-2 text-xs text-slate-400 sm:flex">
              <Plane size={15} />
              <span>{trip ? "تعديل بيانات الرحلة" : "إضافة رحلة جديدة"}</span>
            </div>
            <div className="mr-auto flex items-center gap-3">
              <button type="button" onClick={onClose} disabled={isSaving}
                className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50">
                إلغاء
              </button>
              <button type="submit" disabled={isSaving}
                className="flex items-center gap-2 rounded-xl px-6 py-2.5 text-sm font-bold text-white shadow-sm transition hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-60"
                style={{ backgroundColor: BLUE }}>
                {isSaving ? (
                  <><Loader2 size={17} className="animate-spin" /> جاري الحفظ...</>
                ) : (
                  <><CheckCircle2 size={17} /> {trip ? "حفظ التغييرات" : "إضافة الرحلة"}</>
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}