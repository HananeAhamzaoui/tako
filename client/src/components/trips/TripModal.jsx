import { useEffect, useState } from "react";

const initialForm = {
  name: "",
  startDate: "",
  endDate: "",
  bookedSeats: "",
  airline: "",
  departureAirport: "",
  arrivalAirport: "",
  notes: "",
};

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
    if (!isOpen) {
      return;
    }

    if (trip) {
      setForm({
        name: trip.name || "",

        startDate: formatDateTimeLocal(trip.startDate),

        endDate: formatDateTimeLocal(trip.endDate),

        bookedSeats:
          trip.bookedSeats !== undefined && trip.bookedSeats !== null
            ? String(trip.bookedSeats)
            : "",

        airline: trip.airline || "",

        departureAirport: trip.departureAirport || "",

        arrivalAirport: trip.arrivalAirport || "",

        notes: trip.notes || "",
      });
    } else {
      setForm(initialForm);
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
  // SUBMIT
  // =====================================================

  const handleSubmit = async (e) => {
    e.preventDefault();

    const data = {
      name: form.name || undefined,

      startDate: form.startDate ? new Date(form.startDate) : undefined,

      endDate: form.endDate ? new Date(form.endDate) : undefined,

      bookedSeats: form.bookedSeats === "" ? 0 : Number(form.bookedSeats),

      airline: form.airline || undefined,

      departureAirport: form.departureAirport || undefined,

      arrivalAirport: form.arrivalAirport || undefined,

      notes: form.notes || "",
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
  // MODAL
  // =====================================================

  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
    >
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
        {/* HEADER */}

        <div className="flex items-center justify-between border-b border-gray-100 px-6 py-5">
          <div>
            <h2 className="text-xl font-semibold text-gray-800">
              {trip ? "تعديل الرحلة" : "إضافة رحلة"}
            </h2>

            <p className="mt-1 text-sm text-gray-500">
              {trip ? "تحديث معلومات الرحلة" : "إنشاء رحلة جديدة"}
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

                <select
                  name="airline"
                  value={form.airline}
                  onChange={handleChange}
                  className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-[#D4A017] focus:ring-2 focus:ring-[#D4A017]/10"
                >
                  <option value="">اختر شركة الطيران</option>

                  <option value="Flynas">Flynas</option>

                  <option value="SV">SV</option>

                  <option value="AT">AT</option>

                  <option value="TK">TK</option>
                </select>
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
                  className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none transition focus:border-[#D4A017] focus:ring-2 focus:ring-[#D4A017]/10"
                />
              </div>
            </div>

            {/* AIRPORTS */}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  مطار المغادرة
                </label>

                <input
                  type="text"
                  name="departureAirport"
                  value={form.departureAirport}
                  onChange={handleChange}
                  placeholder="مثال: CMN"
                  className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm uppercase outline-none transition focus:border-[#D4A017] focus:ring-2 focus:ring-[#D4A017]/10"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  مطار الوصول
                </label>

                <input
                  type="text"
                  name="arrivalAirport"
                  value={form.arrivalAirport}
                  onChange={handleChange}
                  placeholder="مثال: JED"
                  className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm uppercase outline-none transition focus:border-[#D4A017] focus:ring-2 focus:ring-[#D4A017]/10"
                />
              </div>
            </div>

            {/* NOTES */}

            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">
                ملاحظات
              </label>

              <textarea
                name="notes"
                value={form.notes}
                onChange={handleChange}
                rows={4}
                placeholder="أضف ملاحظة..."
                className="w-full resize-none rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none transition focus:border-[#D4A017] focus:ring-2 focus:ring-[#D4A017]/10"
              />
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
