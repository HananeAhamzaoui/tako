import { useEffect, useState } from "react";

import {
  BedDouble,
  Building2,
  Users,
  FileText,
  X,
  Plus,
  Loader2,
  Check,
  Pencil,
  Hash,
} from "lucide-react";

import { swalError } from "../../utils/swal";
import api from "../../api";

export default function RoomModal({
  hotel,
  tripId,
  room: editingRoom = null,
  mode = "add",
  close,
  refresh,
}) {
  const isEditMode = mode === "edit" && !!editingRoom?._id;

  // =========================================================
  // HELPERS
  // =========================================================

  const normalizeNotes = (notes) => {
    if (Array.isArray(notes)) {
      return notes
        .map((note) => String(note ?? "").trim())
        .filter(Boolean)
        .join("\n");
    }

    return typeof notes === "string" ? notes : "";
  };

  // =========================================================
  // STATE
  // =========================================================

  const [room, setRoom] = useState({
    type: editingRoom?.type || "رجال",
    capacity: String(editingRoom?.capacity || "1"),
    note: normalizeNotes(editingRoom?.note),
  });

  const [saving, setSaving] = useState(false);

  // =========================================================
  // SYNC EDITING ROOM
  // =========================================================

  useEffect(() => {
    if (isEditMode && editingRoom) {
      setRoom({
        type: editingRoom.type || "رجال",
        capacity: String(editingRoom.capacity || "1"),
        note: normalizeNotes(editingRoom.note),
      });
    } else {
      setRoom({
        type: "رجال",
        capacity: "1",
        note: "",
      });
    }
  }, [editingRoom, isEditMode]);

  // =========================================================
  // UPDATE ROOM STATE
  // =========================================================

  const updateRoom = (field, value) => {
    setRoom((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  // =========================================================
  // CLOSE MODAL
  // =========================================================

  const handleClose = () => {
    if (saving) return;
    close?.();
  };

  // =========================================================
  // SAVE
  // =========================================================

  const save = async (e) => {
    e?.preventDefault();

    if (saving) return;

    if (!isEditMode) {
      if (!tripId) {
        await swalError(
          "الرحلة غير موجودة",
          "الرحلة غير موجودة."
        );
        return;
      }

      if (!hotel?._id) {
        await swalError(
          "الفندق غير موجود",
          "يرجى اختيار الفندق أولاً."
        );
        return;
      }
    }

    if (isEditMode && !editingRoom?._id) {
      await swalError(
        "الغرفة غير موجودة",
        "تعذر العثور على الغرفة المطلوب تعديلها."
      );
      return;
    }

    const capacity = Number(room.capacity);

    if (
      !Number.isInteger(capacity) ||
      capacity < 1 ||
      capacity > 5
    ) {
      await swalError(
        "سعة الغرفة غير صحيحة",
        "اختر سعة الغرفة من 1 إلى 5 أشخاص."
      );
      return;
    }

    const allowedTypes = ["رجال", "نساء", "عائلة"];

    if (!allowedTypes.includes(room.type)) {
      await swalError(
        "نوع الغرفة غير صحيح",
        "يرجى اختيار نوع غرفة صحيح."
      );
      return;
    }

    // Always send note as a string.
    const note = String(room.note ?? "").trim();

    try {
      setSaving(true);

      if (isEditMode) {
        await api.put(`/ rooms / ${editingRoom._id} `, {
          type: room.type,
          capacity,
          note,
        });
      } else {
        await api.post("/rooms", {
          tripId,
          hotelId: hotel._id,
          type: room.type,
          capacity,
          note,
        });
      }

      await refresh?.();
      close?.();
    } catch (error) {
      await swalError(
        "تعذر حفظ الغرفة",
        error.response?.data?.message ||
        (isEditMode
          ? "حدث خطأ أثناء تعديل الغرفة."
          : "حدث خطأ أثناء إضافة الغرفة.")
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
    {
      value: "عائلة",
      label: "عائلة",
      description: "غرفة مناسبة للعائلات",
      icon: Users,
    },
  ];

  // =========================================================
  // CAPACITIES
  // =========================================================

  const capacities = [
    { value: "1", label: "1", text: "شخص واحد" },
    { value: "2", label: "2", text: "شخصان" },
    { value: "3", label: "3", text: "أشخاص" },
    { value: "4", label: "4", text: "أشخاص" },
    { value: "5", label: "5", text: "أشخاص" },
  ];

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
      onMouseDown={(e) => {
        if (
          e.target === e.currentTarget &&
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
          {/* DECORATION */}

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
                {isEditMode ? (
                  <Pencil size={21} strokeWidth={1.8} />
                ) : (
                  <BedDouble size={22} strokeWidth={1.8} />
                )}
              </div>

              <div className="min-w-0">
                <h2 className="text-sm font-bold text-white">
                  {isEditMode ? "تعديل الغرفة" : "إضافة غرفة جديدة"}
                </h2>

                <p className="mt-1 text-[10px] leading-4 text-blue-100">
                  {isEditMode
                    ? "تعديل نوع الغرفة وسعتها وملاحظاتها"
                    : "أضف غرفة إلى الفندق وحدد نوعها وسعتها"}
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
          onSubmit={save}
          className="flex min-h-0 flex-col overflow-hidden"
        >
          <div className="space-y-4 overflow-y-auto p-5">
            {/* HOTEL */}

            <div>
              <label className="mb-2 flex items-center gap-2 text-xs font-bold text-slate-700">
                <span className="h-4 w-1 rounded-full bg-[#D17146]" />
                <Building2
                  size={15}
                  className="text-[#2E72A8]"
                />
                الفندق
              </label>

              <div
                className="
                  flex min-h-[46px] items-center gap-2.5
                  rounded-xl
                  border border-slate-200
                  bg-slate-50/80
                  px-3.5 py-3
                  text-xs font-semibold text-slate-700
                "
              >
                <Building2
                  size={15}
                  className="shrink-0 text-[#2E72A8]"
                />

                <span className="min-w-0 truncate">
                  {hotel?.name || "فندق غير محدد"}
                </span>
              </div>

              <p className="mt-1.5 text-[10px] text-slate-400">
                {isEditMode
                  ? "الفندق المرتبطة به الغرفة لا يمكن تغييره"
                  : "سيتم إضافة الغرفة إلى هذا الفندق"}
              </p>
            </div>

            {/* ROOM NUMBER */}

            {isEditMode && (
              <div>
                <label className="mb-2 flex items-center gap-2 text-xs font-bold text-slate-700">
                  <span className="h-4 w-1 rounded-full bg-[#D17146]" />
                  <Hash
                    size={15}
                    className="text-[#2E72A8]"
                  />
                  رقم الغرفة
                </label>

                <div
                  className="
                    flex min-h-[46px] items-center justify-between
                    rounded-xl
                    border border-slate-200
                    bg-slate-50/80
                    px-3.5 py-3
                  "
                >
                  <span className="text-xs font-bold text-slate-700">
                    غرفة {editingRoom?.number || "-"}
                  </span>

                  <span
                    className="
                      rounded-md
                      border border-slate-200
                      bg-white
                      px-2 py-1
                      text-[9px] font-semibold
                      text-slate-400
                    "
                  >
                    ثابت
                  </span>
                </div>
              </div>
            )}

            {/* ROOM TYPE */}

            <div>
              <label className="mb-2 flex items-center gap-2 text-xs font-bold text-slate-700">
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
                  const selected = room.type === item.value;

                  return (
                    <button
                      key={item.value}
                      type="button"
                      disabled={saving}
                      onClick={() => updateRoom("type", item.value)}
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
              <label className="mb-2 flex items-center gap-2 text-xs font-bold text-slate-700">
                <span className="h-4 w-1 rounded-full bg-[#D17146]" />
                <BedDouble
                  size={15}
                  className="text-[#2E72A8]"
                />
                سعة الغرفة
              </label>

              <p className="mb-2 text-[10px] text-slate-400">
                حدد عدد المعتمرين المسموح بهم في الغرفة
              </p>

              <div className="grid grid-cols-5 gap-2">
                {capacities.map((item) => {
                  const selected = room.capacity === item.value;

                  return (
                    <button
                      key={item.value}
                      type="button"
                      disabled={saving}
                      onClick={() =>
                        updateRoom("capacity", item.value)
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
                        {item.label}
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
                        {item.value === "1" ? "شخص" : "أشخاص"}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* ROOM NOTES */}

            <div>
              <label
                htmlFor="room-note"
                className="mb-2 flex items-center gap-2 text-xs font-bold text-slate-700"
              >
                <span className="h-4 w-1 rounded-full bg-[#D17146]" />
                <FileText
                  size={15}
                  className="text-[#2E72A8]"
                />
                ملاحظات الغرفة
                <span className="mr-auto text-[10px] font-normal text-slate-400">
                  اختياري
                </span>
              </label>

              <textarea
                id="room-note"
                value={room.note}
                onChange={(e) =>
                  updateRoom("note", e.target.value)
                }
                disabled={saving}
                rows={3}
                placeholder="أضف ملاحظات الغرفة إن وجدت..."
                className="
                  w-full resize-none rounded-xl
                  border border-slate-200
                  bg-slate-50/80
                  px-3.5 py-3
                  text-xs leading-6 font-semibold text-slate-700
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

            {/* INFORMATION */}

            <div
              className="
                flex items-start gap-2.5
                rounded-xl
                border border-amber-200/80
                bg-amber-50/80
                px-3.5 py-3
              "
            >
              <FileText
                size={16}
                className="mt-0.5 shrink-0 text-[#D17146]"
              />

              <p className="text-[11px] leading-5 text-amber-800">
                {isEditMode
                  ? "يمكنك تعديل نوع الغرفة وسعتها وملاحظاتها. رقم الغرفة والفندق لا يتغيران."
                  : "سيتم إنشاء رقم الغرفة تلقائياً عند إضافتها إلى الفندق."}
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
                    {isEditMode
                      ? "جاري حفظ التعديلات..."
                      : "جاري إضافة الغرفة..."}
                  </>
                ) : (
                  <>
                    {isEditMode ? (
                      <Pencil size={15} />
                    ) : (
                      <Plus size={15} />
                    )}

                    {isEditMode
                      ? "حفظ التعديلات"
                      : "إضافة الغرفة"}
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