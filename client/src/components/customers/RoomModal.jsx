import { useState } from "react";

import {
  BedDouble,
  Building2,
  Users,
  FileText,
  X,
  Plus,
  Loader2,
  Check,
} from "lucide-react";

import api from "../../api";

export default function RoomModal({ hotel, tripId, close, refresh }) {
  const [room, setRoom] = useState({
    type: "رجال",
    capacity: "1",
    note: "",
  });

  const [saving, setSaving] = useState(false);

  // =====================================================
  // UPDATE
  // =====================================================

  const updateRoom = (field, value) => {
    setRoom((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  // =====================================================
  // SAVE
  // =====================================================

  const save = async () => {
    if (saving) return;

    if (!tripId) {
      alert("الرحلة غير موجودة");
      return;
    }

    if (!hotel?._id) {
      alert("الفندق غير موجود");
      return;
    }

    const capacity = Number(room.capacity);

    if (!Number.isInteger(capacity) || capacity < 1 || capacity > 5) {
      alert("اختر سعة الغرفة بشكل صحيح");
      return;
    }

    try {
      setSaving(true);

      await api.post("/rooms", {
        tripId,
        hotelId: hotel._id,
        type: room.type,
        capacity,
        note: room.note.trim(),
      });

      await refresh();

      close();
    } catch (error) {
      alert(error.response?.data?.message || "حدث خطأ أثناء إضافة الغرفة");
    } finally {
      setSaving(false);
    }
  };

  // =====================================================
  // ROOM TYPES
  // =====================================================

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

  // =====================================================
  // CAPACITIES
  // =====================================================

  const capacities = [
    {
      value: "1",
      label: "1",
      text: "شخص واحد",
    },
    {
      value: "2",
      label: "2",
      text: "شخصان",
    },
    {
      value: "3",
      label: "3",
      text: "أشخاص",
    },
    {
      value: "4",
      label: "4",
      text: "أشخاص",
    },
    {
      value: "5",
      label: "5",
      text: "أشخاص",
    },
  ];

  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
      onClick={close}
    >
      <div
        onClick={(event) => event.stopPropagation()}
        className="relative flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-[28px] border border-white/70 bg-white shadow-[0_25px_80px_rgba(15,23,42,0.25)]"
      >
        {/* =================================================
            TOP ACCENT
        ================================================= */}

        <div className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-l from-orange-500 via-orange-400 to-blue-500" />

        {/* =================================================
            HEADER
        ================================================= */}

        <div className="border-b border-slate-100 bg-gradient-to-br from-white via-white to-blue-50/40 px-6 pb-5 pt-7 sm:px-7">
          <div className="flex items-start justify-between gap-4">
            {/* TITLE */}

            <div className="flex items-center gap-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-blue-700 text-white shadow-lg shadow-blue-200">
                <BedDouble size={27} strokeWidth={2.2} />
              </div>

              <div>
                <h2 className="text-xl font-extrabold tracking-tight text-slate-900">
                  إضافة غرفة جديدة
                </h2>

                <p className="mt-1 text-xs font-medium text-slate-400">
                  أضف غرفة إلى الفندق وحدد نوعها وسعتها
                </p>
              </div>
            </div>

            {/* CLOSE */}

            <button
              type="button"
              onClick={close}
              disabled={saving}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-400 shadow-sm transition-all hover:border-red-200 hover:bg-red-50 hover:text-red-500 disabled:cursor-not-allowed disabled:opacity-50"
              title="إغلاق"
            >
              <X size={18} />
            </button>
          </div>

          {/* =================================================
              HOTEL
          ================================================= */}

          <div className="mt-5 flex items-center gap-3 rounded-2xl border border-blue-100 bg-blue-50/70 px-4 py-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-blue-600 shadow-sm">
              <Building2 size={18} />
            </div>

            <div className="min-w-0 flex-1">
              <p className="text-[10px] font-bold text-blue-400">الفندق</p>

              <p className="mt-0.5 truncate text-sm font-bold text-slate-800">
                {hotel?.name || "فندق غير محدد"}
              </p>
            </div>

            <div className="hidden items-center gap-1.5 rounded-lg bg-white px-2.5 py-1.5 text-[9px] font-semibold text-slate-400 shadow-sm sm:flex">
              <BedDouble size={13} />

              <span>غرفة جديدة</span>
            </div>
          </div>

          {/* =================================================
              INFO
          ================================================= */}

          <div className="mt-3 flex items-center gap-2 text-[10px] text-slate-400">
            <span className="h-1.5 w-1.5 rounded-full bg-orange-400" />

            <span>رقم الغرفة سيتم إنشاؤه تلقائياً</span>
          </div>
        </div>

        {/* =================================================
            CONTENT
        ================================================= */}

        <div className="overflow-y-auto px-6 py-6 sm:px-7">
          {/* =================================================
              ROOM TYPE
          ================================================= */}

          <section>
            <div className="mb-3 flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-orange-50 text-orange-500">
                <Users size={14} />
              </div>

              <div>
                <h3 className="text-sm font-extrabold text-slate-800">
                  نوع الغرفة
                </h3>

                <p className="text-[10px] text-slate-400">
                  اختر الفئة المناسبة للغرفة
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              {roomTypes.map((item) => {
                const Icon = item.icon;
                const selected = room.type === item.value;

                return (
                  <button
                    key={item.value}
                    type="button"
                    disabled={saving}
                    onClick={() => updateRoom("type", item.value)}
                    className={`relative overflow-hidden rounded-2xl border p-3 text-right transition-all ${
                      selected
                        ? "border-orange-300 bg-gradient-to-br from-orange-50 to-white shadow-md shadow-orange-100"
                        : "border-slate-200 bg-white hover:border-blue-200 hover:bg-blue-50/40"
                    } disabled:cursor-not-allowed disabled:opacity-60`}
                  >
                    {selected && (
                      <div className="absolute left-2 top-2 flex h-5 w-5 items-center justify-center rounded-full bg-orange-500 text-white">
                        <Check size={11} strokeWidth={3} />
                      </div>
                    )}

                    <div
                      className={`mb-2 flex h-9 w-9 items-center justify-center rounded-xl ${
                        selected
                          ? "bg-orange-500 text-white"
                          : "bg-slate-100 text-slate-500"
                      }`}
                    >
                      <Icon size={17} />
                    </div>

                    <p
                      className={`text-xs font-bold ${
                        selected ? "text-orange-700" : "text-slate-700"
                      }`}
                    >
                      {item.label}
                    </p>

                    <p className="mt-1 text-[9px] leading-4 text-slate-400">
                      {item.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>

          {/* =================================================
              DIVIDER
          ================================================= */}

          <div className="my-6 h-px bg-slate-100" />

          {/* =================================================
              CAPACITY
          ================================================= */}

          <section>
            <div className="mb-3 flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                <BedDouble size={14} />
              </div>

              <div>
                <h3 className="text-sm font-extrabold text-slate-800">
                  سعة الغرفة
                </h3>

                <p className="text-[10px] text-slate-400">
                  عدد المعتمرين المسموح بهم
                </p>
              </div>
            </div>

            <div className="grid grid-cols-5 gap-2">
              {capacities.map((item) => {
                const selected = room.capacity === item.value;

                return (
                  <button
                    key={item.value}
                    type="button"
                    disabled={saving}
                    onClick={() => updateRoom("capacity", item.value)}
                    className={`flex min-h-[78px] flex-col items-center justify-center rounded-2xl border transition-all ${
                      selected
                        ? "border-blue-400 bg-blue-600 text-white shadow-lg shadow-blue-100"
                        : "border-slate-200 bg-white text-slate-500 hover:border-blue-200 hover:bg-blue-50"
                    } disabled:cursor-not-allowed disabled:opacity-60`}
                  >
                    <span className="text-xl font-extrabold">{item.label}</span>

                    <span
                      className={`mt-1 text-[8px] font-medium ${
                        selected ? "text-blue-100" : "text-slate-400"
                      }`}
                    >
                      {item.value === "1" ? "شخص" : "أشخاص"}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* =================================================
              NOTE
          ================================================= */}

          <section className="mt-6">
            <div className="mb-3 flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-100 text-slate-500">
                <FileText size={14} />
              </div>

              <div>
                <h3 className="text-sm font-extrabold text-slate-800">
                  ملاحظات الغرفة
                </h3>

                <p className="text-[10px] text-slate-400">
                  معلومات إضافية اختيارية
                </p>
              </div>

              <span className="mr-auto rounded-full bg-slate-100 px-2 py-1 text-[8px] font-semibold text-slate-400">
                اختياري
              </span>
            </div>

            <textarea
              placeholder="اكتب أي ملاحظة خاصة بالغرفة..."
              value={room.note}
              onChange={(e) => updateRoom("note", e.target.value)}
              disabled={saving}
              rows={4}
              className="w-full resize-none rounded-2xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-xs leading-6 text-slate-700 outline-none transition-all placeholder:text-slate-400 focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-50 disabled:cursor-not-allowed disabled:bg-slate-100"
            />
          </section>
        </div>

        {/* =================================================
            FOOTER
        ================================================= */}

        <div className="border-t border-slate-100 bg-slate-50/70 px-6 py-4 sm:px-7">
          <div className="flex flex-col-reverse gap-2.5 sm:flex-row">
            {/* CANCEL */}

            <button
              type="button"
              onClick={close}
              disabled={saving}
              className="flex h-12 flex-1 items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-5 text-xs font-bold text-slate-600 transition-all hover:border-slate-300 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <X size={16} />

              <span>إلغاء</span>
            </button>

            {/* SAVE */}

            <button
              type="button"
              onClick={save}
              disabled={saving}
              className="group flex h-12 flex-[1.5] items-center justify-center gap-2 rounded-2xl bg-gradient-to-l from-orange-500 to-orange-600 px-5 text-xs font-extrabold text-white shadow-lg shadow-orange-200 transition-all hover:-translate-y-0.5 hover:from-orange-600 hover:to-orange-700 hover:shadow-xl disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
            >
              {saving ? (
                <>
                  <Loader2 size={17} className="animate-spin" />

                  <span>جاري إضافة الغرفة...</span>
                </>
              ) : (
                <>
                  <Plus size={17} strokeWidth={2.5} />

                  <span>إضافة الغرفة</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
