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
  Check,
  Pencil,
} from "lucide-react";

import {
  swalError,
  swalSuccess,
  swalWarning,
} from "../../utils/swal";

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
      (hotel) =>
        String(hotel._id) === String(reservationData.hotelId)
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

      const number =
        reservation?.room?.number ??
        reservation?.number ??
        "";

      const type =
        reservation?.room?.type ||
        reservation?.type ||
        "عائلة";

      const capacity =
        reservation?.room?.capacity ??
        reservation?.capacity ??
        1;

      const rawNote =
        reservation?.room?.note ??
        reservation?.note ??
        "";

      const note = Array.isArray(rawNote)
        ? rawNote
          .map((item) => String(item ?? "").trim())
          .filter(Boolean)
          .join("\n")
        : typeof rawNote === "string"
          ? rawNote
          : "";

      setReservationData({
        hotelId: hotelId ? String(hotelId) : "",
        number: String(number),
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
  // CLOSE
  // =========================================================

  const handleClose = () => {
    if (saving) return;
    close?.();
  };

  // =========================================================
  // SUBMIT
  // =========================================================

  const handleSubmit = async (event) => {
    event?.preventDefault();

    if (saving) return;

    if (!tripId) {
      await swalWarning(
        "اختر الرحلة",
        "يجب اختيار رحلة أولاً."
      );
      return;
    }

    if (!reservationData.hotelId) {
      await swalWarning(
        "الفندق مطلوب",
        "اختر الفندق الذي تم حجز الغرفة فيه."
      );
      return;
    }

    const number = String(
      reservationData.number ?? ""
    ).trim();

    const capacity = Number(reservationData.capacity);

    if (!number) {
      await swalWarning(
        "رقم الغرفة مطلوب",
        "أدخل رقم أو رمز الغرفة."
      );
      return;
    }

    if (
      !Number.isInteger(capacity) ||
      capacity < 1 ||
      capacity > 5
    ) {
      await swalWarning(
        "السعة غير صحيحة",
        "سعة الغرفة يجب أن تكون بين 1 و5."
      );
      return;
    }

    if (
      !["عائلة", "رجال", "نساء"].includes(
        reservationData.type
      )
    ) {
      await swalWarning(
        "نوع الغرفة غير صحيح",
        "يرجى اختيار نوع غرفة صحيح."
      );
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
        note: String(
          reservationData.note ?? ""
        ).trim(),
      };

      let response;

      if (isEditing) {
        response = await api.put(
          `/reservations/${reservation._id}`,
          payload
        );
      } else {
        response = await api.post(
          "/reservations",
          payload
        );
      }

      if (!response?.data) {
        throw new Error("Invalid server response");
      }

      await refresh?.();

      await swalSuccess(
        isEditing
          ? "تم تحديث الغرفة المحجوزة بنجاح"
          : "تم إنشاء الغرفة المحجوزة بنجاح"
      );

      close?.();
    } catch (error) {
      await swalError(
        "تعذر حفظ الحجز",
        error.response?.data?.message ||
        "حدث خطأ أثناء حفظ الحجز."
      );
    } finally {
      setSaving(false);
    }
  };

  // =========================================================
  // ROOM TYPES
  // =========================================================

  const roomTypes = [
    {
      value: "عائلة",
      label: "عائلة",
      description: "غرفة مناسبة للعائلات",
      icon: Users,
    },
    {
      value: "رجال",
      label: "رجال",
      description: "غرفة مخصصة للرجال",
      icon: Users,
    },
    {
      value: "نساء",
      label: "نساء",
      description: "غرفة مخصصة للنساء",
      icon: Users,
    },
  ];

  // =========================================================
  // CAPACITIES
  // =========================================================

  const capacities = [1, 2, 3, 4, 5];

  // =========================================================
  // RENDER
  // =========================================================

  return (
    <div
      dir="rtl"
      className="
        fixed inset-0 z-[80]
        flex items-center justify-center
        bg-slate-950/45
        p-4
        backdrop-blur-sm
      "
      onMouseDown={(event) => {
        if (
          event.target === event.currentTarget &&
          !saving
        ) {
          handleClose();
        }
      }}
    >
      <div
        className="
          flex max-h-[92vh] w-full max-w-md
          flex-col overflow-hidden
          rounded-2xl
          border border-slate-100
          bg-white
          shadow-2xl shadow-slate-900/20
        "
      >
        {/* HEADER */}

        <div
          className="
            relative overflow-hidden
            bg-gradient-to-l
            from-[#2E72A8] to-[#245A87]
            px-5 py-4
          "
        >
          <div
            className="
              pointer-events-none absolute
              -left-8 -top-10
              h-28 w-28
              rounded-full
              border-[18px] border-white/5
            "
          />

          <div
            className="
              pointer-events-none absolute
              -left-2 -bottom-12
              h-24 w-24
              rounded-full bg-white/5
            "
          />

          <div className="relative flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <div
                className="
                  flex h-11 w-11 shrink-0
                  items-center justify-center
                  rounded-xl
                  border border-white/15
                  bg-white/10
                  text-white
                "
              >
                {isEditing ? (
                  <Pencil size={21} strokeWidth={1.8} />
                ) : (
                  <Hotel size={22} strokeWidth={1.8} />
                )}
              </div>

              <div className="min-w-0">
                <h2 className="text-sm font-bold text-white">
                  {isEditing
                    ? "تعديل الحجز الفعلي"
                    : "إضافة حجز فعلي"}
                </h2>

                <p className="mt-1 text-[10px] leading-4 text-blue-100">
                  {isEditing
                    ? "تعديل بيانات الغرفة المحجوزة في الفندق"
                    : "تسجيل الغرفة التي تم حجزها فعلياً"}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleClose}
              disabled={saving}
              aria-label="إغلاق"
              className="
                flex h-8 w-8 shrink-0
                items-center justify-center
                rounded-lg
                border border-white/15
                bg-white/10
                text-white/80
                transition-all duration-200
                hover:bg-white/20 hover:text-white
                disabled:cursor-not-allowed
                disabled:opacity-50
              "
            >
              <X size={16} />
            </button>
          </div>

          <div className="relative mt-4 flex items-center gap-2">
            <span className="h-1 w-8 rounded-full bg-[#D17146]" />
            <span className="h-1 w-2 rounded-full bg-white/40" />
            <span className="h-1 w-2 rounded-full bg-white/25" />
          </div>
        </div>

        {/* FORM */}

        <form
          id="reservation-form"
          onSubmit={handleSubmit}
          className="flex min-h-0 flex-col overflow-hidden"
        >
          <div className="space-y-4 overflow-y-auto p-5">
            {/* INFORMATION */}

            <div
              className="
                flex items-start gap-2.5
                rounded-xl
                border border-blue-100
                bg-blue-50/70
                px-3.5 py-3
              "
            >
              <AlertCircle
                size={16}
                className="mt-0.5 shrink-0 text-[#2E72A8]"
              />

              <div>
                <p className="text-[11px] font-bold text-[#245A87]">
                  الحجز الفعلي
                </p>

                <p className="mt-1 text-[10px] leading-5 text-slate-600">
                  سجّل بيانات الغرفة التي تم حجزها في الفندق.
                  يمكنك تعديل هذه البيانات لاحقاً.
                </p>
              </div>
            </div>

            {/* HOTEL */}

            <div>
              <label
                htmlFor="reservation-hotel"
                className="
                  mb-2 flex items-center gap-2
                  text-xs font-bold text-slate-700
                "
              >
                <span className="h-4 w-1 rounded-full bg-[#D17146]" />

                <Hotel
                  size={15}
                  className="text-[#2E72A8]"
                />

                الفندق المحجوز
              </label>

              <div className="relative">
                <Hotel
                  size={15}
                  className="
                    pointer-events-none absolute
                    right-3 top-1/2
                    -translate-y-1/2
                    text-[#2E72A8]
                  "
                />

                <select
                  id="reservation-hotel"
                  value={reservationData.hotelId}
                  onChange={(event) =>
                    handleChange("hotelId", event.target.value)
                  }
                  disabled={saving}
                  className="
                    h-11 w-full appearance-none
                    rounded-xl
                    border border-slate-200
                    bg-slate-50/80
                    px-3.5 py-3
                    pr-10 pl-4
                    text-xs font-semibold text-slate-700
                    outline-none
                    transition-all duration-200
                    hover:border-slate-300
                    focus:border-[#2E72A8]
                    focus:bg-white
                    focus:ring-4 focus:ring-[#2E72A8]/10
                    disabled:cursor-not-allowed
                    disabled:opacity-60
                  "
                >
                  <option value="">اختر الفندق</option>

                  {normalizedHotels.map((hotel) => (
                    <option
                      key={hotel._id}
                      value={hotel._id}
                    >
                      {hotel.name}
                      {hotel.city ? ` — ${hotel.city}` : ""}
                    </option>
                  ))}
                </select>
              </div>

              {selectedHotel && (
                <p className="mt-1.5 text-[10px] text-slate-400">
                  الفندق المختار:{" "}
                  <span className="font-bold text-slate-600">
                    {selectedHotel.name}
                  </span>
                </p>
              )}
            </div>

            {/* ROOM NUMBER */}

            <div>
              <label
                htmlFor="reservation-number"
                className="
                  mb-2 flex items-center gap-2
                  text-xs font-bold text-slate-700
                "
              >
                <span className="h-4 w-1 rounded-full bg-[#D17146]" />

                <DoorOpen
                  size={15}
                  className="text-[#2E72A8]"
                />

                رقم الغرفة
              </label>

              <div className="relative">
                <DoorOpen
                  size={15}
                  className="
                    pointer-events-none absolute
                    right-3 top-1/2
                    -translate-y-1/2
                    text-[#2E72A8]
                  "
                />

                <input
                  id="reservation-number"
                  type="text"
                  value={reservationData.number}
                  onChange={(event) =>
                    handleChange("number", event.target.value)
                  }
                  disabled={saving}
                  placeholder="أدخل رقم أو رمز الغرفة"
                  className="
                    h-11 w-full
                    rounded-xl
                    border border-slate-200
                    bg-slate-50/80
                    px-3.5 py-3
                    pr-10 pl-4
                    text-xs font-semibold text-slate-700
                    placeholder:font-normal
                    placeholder:text-slate-400
                    outline-none
                    transition-all duration-200
                    hover:border-slate-300
                    focus:border-[#2E72A8]
                    focus:bg-white
                    focus:ring-4 focus:ring-[#2E72A8]/10
                    disabled:cursor-not-allowed
                    disabled:opacity-60
                  "
                />
              </div>
            </div>

            {/* ROOM TYPE */}

            <div>
              <label
                className="
                  mb-2 flex items-center gap-2
                  text-xs font-bold text-slate-700
                "
              >
                <span className="h-4 w-1 rounded-full bg-[#D17146]" />

                <Users
                  size={15}
                  className="text-[#2E72A8]"
                />

                نوع الغرفة
              </label>

              <div className="grid grid-cols-3 gap-2">
                {roomTypes.map((item) => {
                  const Icon = item.icon;
                  const selected =
                    reservationData.type === item.value;

                  return (
                    <button
                      key={item.value}
                      type="button"
                      disabled={saving}
                      onClick={() =>
                        handleChange("type", item.value)
                      }
                      className={`
                        relative flex min-w-0 flex-col
                        items-center justify-center gap-2
                        rounded-xl border px-2 py-3
                        text-center
                        transition-all duration-200
                        disabled:cursor-not-allowed
                        disabled:opacity-60
                        ${selected
                          ? "border-[#2E72A8] bg-[#2E72A8]/[0.07] text-[#2E72A8] ring-2 ring-[#2E72A8]/10"
                          : "border-slate-200 bg-white text-slate-500 hover:border-[#2E72A8]/40 hover:bg-slate-50"
                        }
                      `}
                    >
                      {selected && (
                        <span className="absolute left-1.5 top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-[#2E72A8] text-white">
                          <Check size={10} strokeWidth={3} />
                        </span>
                      )}

                      <span
                        className={`
                          flex h-8 w-8 items-center justify-center
                          rounded-lg transition-colors
                          ${selected
                            ? "bg-[#2E72A8] text-white"
                            : "bg-slate-100 text-slate-500"
                          }
                        `}
                      >
                        <Icon size={16} />
                      </span>

                      <span className="text-[11px] font-bold">
                        {item.label}
                      </span>

                      <span className="text-[9px] leading-4 text-slate-400">
                        {item.description}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* CAPACITY */}

            <div>
              <label
                className="
                  mb-2 flex items-center gap-2
                  text-xs font-bold text-slate-700
                "
              >
                <span className="h-4 w-1 rounded-full bg-[#D17146]" />

                <Users
                  size={15}
                  className="text-[#2E72A8]"
                />

                سعة الغرفة
              </label>

              <p className="mb-2 text-[10px] text-slate-400">
                حدد عدد المعتمرين المسموح بهم في الغرفة
              </p>

              <div className="grid grid-cols-5 gap-2">
                {capacities.map((value) => {
                  const selected =
                    Number(reservationData.capacity) === value;

                  return (
                    <button
                      key={value}
                      type="button"
                      disabled={saving}
                      onClick={() =>
                        handleChange("capacity", value)
                      }
                      className={`
                        flex min-h-[62px] flex-col
                        items-center justify-center gap-1
                        rounded-xl border
                        transition-all duration-200
                        disabled:cursor-not-allowed
                        disabled:opacity-60
                        ${selected
                          ? "border-[#2E72A8] bg-[#2E72A8] text-white shadow-sm shadow-[#2E72A8]/20"
                          : "border-slate-200 bg-white text-slate-500 hover:border-[#2E72A8]/40 hover:bg-[#2E72A8]/5"
                        }
                      `}
                    >
                      <span className="text-lg font-extrabold">
                        {value}
                      </span>

                      <span
                        className={`
                          text-[9px] font-medium
                          ${selected
                            ? "text-blue-100"
                            : "text-slate-400"
                          }
                        `}
                      >
                        {value === 1 ? "شخص" : "أشخاص"}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* NOTES */}

            <div>
              <label
                htmlFor="reservation-note"
                className="
                  mb-2 flex items-center gap-2
                  text-xs font-bold text-slate-700
                "
              >
                <span className="h-4 w-1 rounded-full bg-[#D17146]" />

                <FileText
                  size={15}
                  className="text-[#2E72A8]"
                />

                ملاحظة

                <span className="mr-auto text-[10px] font-normal text-slate-400">
                  اختياري
                </span>
              </label>

              <textarea
                id="reservation-note"
                value={reservationData.note}
                onChange={(event) =>
                  handleChange("note", event.target.value)
                }
                disabled={saving}
                rows={3}
                placeholder="أضف ملاحظات الحجز إن وجدت..."
                className="
                  w-full resize-none
                  rounded-xl
                  border border-slate-200
                  bg-slate-50/80
                  px-3.5 py-3
                  text-xs font-semibold leading-6 text-slate-700
                  placeholder:font-normal
                  placeholder:text-slate-400
                  outline-none
                  transition-all duration-200
                  hover:border-slate-300
                  focus:border-[#2E72A8]
                  focus:bg-white
                  focus:ring-4 focus:ring-[#2E72A8]/10
                  disabled:cursor-not-allowed
                  disabled:opacity-60
                "
              />
            </div>

            {/* FINAL INFORMATION */}

            <div
              className="
                flex items-start gap-2.5
                rounded-xl
                border border-amber-200/80
                bg-amber-50/80
                px-3.5 py-3
              "
            >
              <AlertCircle
                size={16}
                className="mt-0.5 shrink-0 text-[#D17146]"
              />

              <p className="text-[11px] leading-5 text-amber-800">
                {isEditing
                  ? "يمكنك تعديل بيانات الغرفة المحجوزة مع الحفاظ على ارتباطها بالرحلة."
                  : "تأكد من رقم الغرفة والفندق والسعة قبل إنشاء الحجز الفعلي."}
              </p>
            </div>
          </div>

          {/* ACTIONS */}

          <div className="border-t border-slate-100 bg-white p-5 pt-4">
            <div className="flex gap-3">
              <button
                type="button"
                onClick={handleClose}
                disabled={saving}
                className="
                  flex-1 rounded-xl
                  border border-slate-200
                  bg-white
                  px-4 py-3
                  text-xs font-bold text-slate-600
                  transition-all duration-200
                  hover:border-slate-300
                  hover:bg-slate-50
                  disabled:cursor-not-allowed
                  disabled:opacity-50
                "
              >
                إلغاء
              </button>

              <button
                type="submit"
                disabled={saving}
                className="
                  flex flex-1 items-center justify-center gap-2
                  rounded-xl
                  bg-[#2E72A8]
                  px-4 py-3
                  text-xs font-bold text-white
                  shadow-sm shadow-[#2E72A8]/20
                  transition-all duration-200
                  hover:bg-[#245A87]
                  hover:shadow-md
                  active:scale-[0.98]
                  disabled:cursor-not-allowed
                  disabled:opacity-60
                  disabled:shadow-none
                "
              >
                {saving ? (
                  <>
                    <Loader2
                      size={15}
                      className="animate-spin"
                    />
                    جاري الحفظ...
                  </>
                ) : (
                  <>
                    {isEditing ? (
                      <Pencil size={15} />
                    ) : (
                      <Save size={15} />
                    )}

                    {isEditing
                      ? "حفظ التعديلات"
                      : "إنشاء الحجز"}
                  </>
                )}
              </button>
            </div>
          </div>
        </form>

        {/* FOOTER ACCENT */}

        <div className="h-1 w-full bg-gradient-to-l from-[#D17146] via-[#2E72A8] to-[#2E72A8]" />
      </div>
    </div>
  );
}
