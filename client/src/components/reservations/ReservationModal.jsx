import { useEffect, useMemo, useState } from "react";
import {
  X,
  Hotel,
  DoorOpen,
  Users,
  FileText,
  Save,
  Loader2,
  AlertCircle,
} from "lucide-react";

import Swal from "sweetalert2";
import api from "../../api";

export default function ReservationModal({
  tripId,
  hotels = [],
  reservation,
  close,
  refresh,
}) {
  const isEditing = Boolean(reservation?._id);

  // =========================================================
  // FORM
  // =========================================================

  const [reservationData, setReservationData] = useState({
    hotelId: "",
    number: "",
    type: "عائلة",
    capacity: 1,
    note: "",
  });

  const [saving, setSaving] = useState(false);

  // =========================================================
  // NORMALIZE HOTELS
  // =========================================================

  const normalizedHotels = useMemo(() => {
    return hotels
      .map((item) => item?.hotel || item)
      .filter((hotel) => hotel?._id);
  }, [hotels]);

  // =========================================================
  // SELECTED HOTEL
  // =========================================================

  const selectedHotel = useMemo(() => {
    return normalizedHotels.find(
      (hotel) => String(hotel._id) === String(reservationData.hotelId),
    );
  }, [normalizedHotels, reservationData.hotelId]);

  // =========================================================
  // INITIALIZE
  // =========================================================

  useEffect(() => {
    if (reservation) {
      const hotelId =
        reservation?.hotel?._id ||
        reservation?.hotelId?._id ||
        reservation?.hotelId ||
        "";

      const number = reservation?.room?.number ?? reservation?.number ?? "";

      const type = reservation?.room?.type || reservation?.type || "عائلة";

      const capacity =
        reservation?.room?.capacity ?? reservation?.capacity ?? 1;

      const note = reservation?.room?.note ?? reservation?.note ?? "";

      setReservationData({
        hotelId: hotelId ? String(hotelId) : "",
        number,
        type,
        capacity: Number(capacity) || 1,
        note,
      });
    } else {
      setReservationData({
        hotelId: "",
        number: "",
        type: "عائلة",
        capacity: 1,
        note: "",
      });
    }
  }, [reservation]);

  // =========================================================
  // CHANGE
  // =========================================================

  const handleChange = (field, value) => {
    setReservationData((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  // =========================================================
  // SUBMIT
  // =========================================================

  const handleSubmit = async (event) => {
    event?.preventDefault();

    if (!tripId) {
      Swal.fire({
        icon: "warning",
        title: "اختر الرحلة",
        text: "يجب اختيار رحلة أولاً.",
        confirmButtonText: "حسنًا",
      });

      return;
    }

    if (!reservationData.hotelId) {
      Swal.fire({
        icon: "warning",
        title: "الفندق مطلوب",
        text: "اختر الفندق الذي تم حجز الغرفة فيه.",
        confirmButtonText: "حسنًا",
      });

      return;
    }

    const number = Number(reservationData.number);

    const capacity = Number(reservationData.capacity);

    if (!Number.isInteger(number) || number < 1) {
      Swal.fire({
        icon: "warning",
        title: "رقم الغرفة غير صحيح",
        text: "يجب أن يكون رقم الغرفة رقمًا صحيحًا أكبر من صفر.",
        confirmButtonText: "حسنًا",
      });

      return;
    }

    if (!Number.isInteger(capacity) || capacity < 1 || capacity > 5) {
      Swal.fire({
        icon: "warning",
        title: "السعة غير صحيحة",
        text: "سعة الغرفة يجب أن تكون بين 1 و5.",
        confirmButtonText: "حسنًا",
      });

      return;
    }

    if (!["عائلة", "رجال", "نساء"].includes(reservationData.type)) {
      Swal.fire({
        icon: "warning",
        title: "نوع الغرفة غير صحيح",
        confirmButtonText: "حسنًا",
      });

      return;
    }

    try {
      setSaving(true);

      const payload = {
        tripId,
        hotelId: reservationData.hotelId,
        number,
        type: reservationData.type,
        capacity,
        note: reservationData.note?.trim() || "",
      };

      let response;

      if (isEditing) {
        response = await api.put(`/reservations/${reservation._id}`, payload);
      } else {
        response = await api.post("/reservations", payload);
      }

      if (!response?.data) {
        throw new Error("Invalid server response");
      }

      await refresh?.();

      await Swal.fire({
        icon: "success",
        title: isEditing ? "تم تحديث الحجز" : "تم إنشاء الحجز",
        text: isEditing
          ? "تم تحديث الغرفة المحجوزة بنجاح."
          : "تم إنشاء الغرفة المحجوزة بنجاح.",
        confirmButtonText: "حسنًا",
        timer: 1500,
        timerProgressBar: true,
      });

      close();
    } catch (error) {
      console.error(
        "SAVE RESERVATION ERROR:",
        error.response?.data || error.message,
      );

      Swal.fire({
        icon: "error",
        title: "تعذر حفظ الحجز",
        text: error.response?.data?.message || "حدث خطأ أثناء حفظ الحجز.",
        confirmButtonText: "حسنًا",
      });
    } finally {
      setSaving(false);
    }
  };

  // =========================================================
  // UI
  // =========================================================

  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm"
    >
      <div className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl">
        {/* HEADER */}
        <div className="flex items-center justify-between border-b border-gray-100 px-6 py-5">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <Hotel size={20} />
            </div>

            <div>
              <h2 className="text-sm font-bold text-gray-900">
                {isEditing ? "تعديل الحجز" : "إضافة حجز فعلي"}
              </h2>

              <p className="mt-1 text-[9px] text-gray-400">
                تسجيل الغرفة التي تم حجزها فعليًا
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={close}
            disabled={saving}
            className="flex h-9 w-9 items-center justify-center rounded-xl text-gray-400 transition hover:bg-gray-100 hover:text-gray-700 disabled:opacity-40"
          >
            <X size={17} />
          </button>
        </div>

        {/* FORM */}
        <form
          id="reservation-form"
          onSubmit={handleSubmit}
          className="flex-1 overflow-y-auto p-6"
        >
          <div className="space-y-5">
            {/* EXPLANATION */}
            <div className="flex gap-3 rounded-2xl border border-blue-100 bg-blue-50/60 p-4">
              <AlertCircle
                size={17}
                className="mt-0.5 shrink-0 text-blue-500"
              />

              <div>
                <p className="text-[10px] font-bold text-blue-800">
                  الحجز الفعلي
                </p>

                <p className="mt-1 text-[9px] leading-5 text-blue-600">
                  هذه البيانات تمثل الغرفة التي حجزتها فعليًا في الفندق. لا
                  يشترط أن تكون نفس الفندق أو الغرفة التي تم تسجيل المسافر فيها.
                </p>
              </div>
            </div>

            {/* HOTEL */}
            <div>
              <label className="mb-2 block text-[10px] font-bold text-gray-600">
                الفندق المحجوز
              </label>

              <div className="relative">
                <Hotel
                  size={15}
                  className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
                />

                <select
                  value={reservationData.hotelId}
                  onChange={(event) =>
                    handleChange("hotelId", event.target.value)
                  }
                  disabled={saving}
                  className="h-11 w-full rounded-xl border border-gray-200 bg-white pr-10 pl-4 text-xs font-medium text-gray-700 outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100 disabled:bg-gray-50"
                >
                  <option value="">اختر الفندق</option>

                  {normalizedHotels.map((hotel) => (
                    <option key={hotel._id} value={hotel._id}>
                      {hotel.name}
                      {hotel.city ? ` — ${hotel.city}` : ""}
                    </option>
                  ))}
                </select>
              </div>

              {selectedHotel && (
                <p className="mt-2 text-[8px] text-gray-400">
                  الفندق المختار:{" "}
                  <span className="font-bold text-gray-600">
                    {selectedHotel.name}
                  </span>
                </p>
              )}
            </div>

            {/* ROOM + TYPE */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-2 block text-[10px] font-bold text-gray-600">
                  رقم الغرفة
                </label>

                <div className="relative">
                  <DoorOpen
                    size={15}
                    className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
                  />

                  <input
                    type="number"
                    min="1"
                    step="1"
                    value={reservationData.number}
                    onChange={(event) =>
                      handleChange("number", event.target.value)
                    }
                    disabled={saving}
                    placeholder="مثال: 301"
                    className="h-11 w-full rounded-xl border border-gray-200 pr-10 pl-4 text-xs outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100 disabled:bg-gray-50"
                  />
                </div>
              </div>

              <div>
                <label className="mb-2 block text-[10px] font-bold text-gray-600">
                  نوع الغرفة
                </label>

                <div className="relative">
                  <Users
                    size={15}
                    className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
                  />

                  <select
                    value={reservationData.type}
                    onChange={(event) =>
                      handleChange("type", event.target.value)
                    }
                    disabled={saving}
                    className="h-11 w-full rounded-xl border border-gray-200 bg-white pr-10 pl-4 text-xs font-medium text-gray-700 outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100 disabled:bg-gray-50"
                  >
                    <option value="عائلة">عائلة</option>

                    <option value="رجال">رجال</option>

                    <option value="نساء">نساء</option>
                  </select>
                </div>
              </div>
            </div>

            {/* CAPACITY */}
            <div>
              <label className="mb-2 block text-[10px] font-bold text-gray-600">
                سعة الغرفة
              </label>

              <div className="grid grid-cols-5 gap-2">
                {[1, 2, 3, 4, 5].map((value) => (
                  <button
                    key={value}
                    type="button"
                    disabled={saving}
                    onClick={() => handleChange("capacity", value)}
                    className={`h-11 rounded-xl border text-xs font-bold transition ${
                      Number(reservationData.capacity) === value
                        ? "border-blue-500 bg-blue-50 text-blue-600"
                        : "border-gray-200 bg-white text-gray-500 hover:border-gray-300"
                    } disabled:opacity-40`}
                  >
                    {value}
                  </button>
                ))}
              </div>
            </div>

            {/* NOTE */}
            <div>
              <label className="mb-2 flex items-center gap-1.5 text-[10px] font-bold text-gray-600">
                <FileText size={13} />
                ملاحظة
              </label>

              <textarea
                value={reservationData.note}
                onChange={(event) => handleChange("note", event.target.value)}
                disabled={saving}
                rows={4}
                placeholder="ملاحظات الحجز..."
                className="w-full resize-none rounded-xl border border-gray-200 px-4 py-3 text-xs outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100 disabled:bg-gray-50"
              />
            </div>
          </div>
        </form>

        {/* FOOTER */}
        <div className="flex items-center justify-between border-t border-gray-100 bg-gray-50/70 px-6 py-4">
          <button
            type="button"
            onClick={close}
            disabled={saving}
            className="rounded-xl px-4 py-2.5 text-[10px] font-bold text-gray-500 transition hover:bg-gray-100 disabled:opacity-40"
          >
            إلغاء
          </button>

          <button
            type="submit"
            form="reservation-form"
            disabled={saving}
            className="flex min-w-[130px] items-center justify-center gap-2 rounded-xl bg-gray-900 px-5 py-2.5 text-[10px] font-bold text-white transition hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving ? (
              <>
                <Loader2 size={13} className="animate-spin" />
                جاري الحفظ...
              </>
            ) : (
              <>
                <Save size={13} />

                {isEditing ? "حفظ التعديل" : "إنشاء الحجز"}
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
