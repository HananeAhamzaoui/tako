
import { useState } from "react";
import {
  Armchair,
  Loader2,
  X,
  Plus,
  CalendarDays,
  Users,
  UserRound,
  Building2,
  Phone,
  StickyNote,
  ShieldCheck,
} from "lucide-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  swalWarning,
  swalError,
  swalSuccess,
} from "../../utils/swal";
import api from "../../api";

export default function ReserveSeatsModal({
  tripId,
  onClose,
  onSaved,
}) {
  const queryClient = useQueryClient();

  const [count, setCount] = useState(1);
  const [sourceMode, setSourceMode] = useState("existing");
  const [sourceId, setSourceId] = useState("");
  const [loading, setLoading] = useState(false);
  const [creatingSource, setCreatingSource] = useState(false);

  const [newSource, setNewSource] = useState({
    type: "person",
    name: "",
    phone: "",
    note: "",
  });

  // =========================================================
  // TRIP DETAILS
  // =========================================================

  const { data: trip, isLoading: tripLoading } = useQuery({
    queryKey: ["trip", tripId],
    queryFn: async () => {
      const res = await api.get(`/trips/${tripId}`);
      return res.data?.trip || res.data?.data || res.data;
    },
    enabled: !!tripId,
  });

  const tripName =
    trip?.name ||
    trip?.tripName ||
    trip?.destination ||
    trip?.title ||
    (tripLoading
      ? "جاري تحميل معلومات الرحلة..."
      : "الرحلة المحددة");

  // =========================================================
  // SOURCES
  // =========================================================

  const {
    data: sources = [],
    isLoading: sourcesLoading,
  } = useQuery({
    queryKey: ["sources"],
    queryFn: async () => {
      const res = await api.get("/sources");

      if (Array.isArray(res.data)) {
        return res.data;
      }

      return res.data?.sources || res.data?.data || [];
    },
  });

  // =========================================================
  // NEW SOURCE
  // =========================================================

  const updateNewSource = (field, value) => {
    setNewSource((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const createSource = async () => {
    if (creatingSource) return null;

    const name = newSource.name.trim();

    if (!name) {
      await swalWarning(
        "اسم العميل مطلوب",
        "يرجى إدخال اسم العميل."
      );

      return null;
    }

    try {
      setCreatingSource(true);

      const res = await api.post("/sources", {
        type: newSource.type,
        name,
        phone: newSource.phone.trim(),
        note: newSource.note.trim(),
      });

      const createdSource =
        res.data?.source || res.data?.data || res.data;

      const createdId = createdSource?._id;

      if (!createdId) {
        throw new Error("Source ID was not returned.");
      }

      await queryClient.invalidateQueries({
        queryKey: ["sources"],
      });

      setSourceId(createdId);
      setSourceMode("existing");

      setNewSource({
        type: "person",
        name: "",
        phone: "",
        note: "",
      });

      return createdId;
    } catch (error) {
      await swalError(
        "خطأ",
        error.response?.data?.message ||
        "حدث خطأ أثناء إنشاء العميل."
      );

      return null;
    } finally {
      setCreatingSource(false);
    }
  };

  // =========================================================
  // RESERVE
  // =========================================================

  const handleReserve = async (e) => {
    e.preventDefault();

    const seatCount = Number(count);

    if (!tripId) {
      await swalWarning(
        "اختر رحلة",
        "يجب اختيار رحلة أولاً."
      );

      return;
    }

    if (!Number.isInteger(seatCount) || seatCount < 1) {
      await swalWarning(
        "عدد المقاعد غير صحيح",
        "أدخل عدداً صحيحاً أكبر من صفر."
      );

      return;
    }

    let finalSourceId = sourceId;

    if (sourceMode === "new") {
      finalSourceId = await createSource();

      if (!finalSourceId) {
        return;
      }
    }

    if (!finalSourceId) {
      await swalWarning(
        "العميل مطلوب",
        "يرجى اختيار عميل أو إنشاء عميل جديد."
      );

      return;
    }

    try {
      setLoading(true);

      await api.post("/customers/reserve", {
        tripId,
        quantity: seatCount,
        sourceId: finalSourceId,
      });

      await swalSuccess(`تم حجز ${seatCount} مقعد.`);

      onSaved?.();
      onClose();
    } catch (error) {
      await swalError(
        "حدث خطأ",
        error?.response?.data?.message ||
        "تعذر حجز المقاعد."
      );
    } finally {
      setLoading(false);
    }
  };

  // =========================================================
  // RENDER
  // =========================================================

  return (
    <div
      dir="rtl"
      className="
        fixed inset-0 z-50
        flex items-center justify-center
        bg-slate-950/45
        p-4
        backdrop-blur-sm
      "
      onMouseDown={(e) => {
        if (
          e.target === e.currentTarget &&
          !loading &&
          !creatingSource
        ) {
          onClose();
        }
      }}
    >
      <div
        className="
          w-full max-w-md
          overflow-hidden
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
                <Armchair size={22} strokeWidth={1.8} />
              </div>

              <div className="min-w-0">
                <h2 className="text-sm font-bold text-white">
                  حجز مقاعد
                </h2>

                <p className="mt-1 text-[10px] leading-4 text-blue-100">
                  حجز مقاعد مؤقتة للمعتمرين
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              disabled={loading || creatingSource}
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

        <form onSubmit={handleReserve} className="space-y-4 p-5">
          {/* TRIP */}

          <div>
            <label className="mb-2 flex items-center gap-2 text-xs font-bold text-slate-700">
              <span className="h-4 w-1 rounded-full bg-[#D17146]" />
              <CalendarDays
                size={15}
                className="text-[#2E72A8]"
              />
              الرحلة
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
              {tripLoading ? (
                <>
                  <Loader2
                    size={15}
                    className="shrink-0 animate-spin text-[#2E72A8]"
                  />
                  <span>جاري تحميل معلومات الرحلة...</span>
                </>
              ) : (
                <>
                  <Armchair
                    size={15}
                    className="shrink-0 text-[#2E72A8]"
                  />
                  <span>{tripName}</span>
                </>
              )}
            </div>

            <p className="mt-1.5 text-[10px] text-slate-400">
              اسم الرحلة المحددة حالياً
            </p>
          </div>

          {/* NUMBER OF SEATS */}

          <div>
            <label
              htmlFor="reserve-count"
              className="mb-2 flex items-center gap-2 text-xs font-bold text-slate-700"
            >
              <span className="h-4 w-1 rounded-full bg-[#D17146]" />
              <Users size={15} className="text-[#2E72A8]" />
              عدد المقاعد
            </label>

            <input
              id="reserve-count"
              type="number"
              min="1"
              step="1"
              value={count}
              onChange={(e) => setCount(e.target.value)}
              disabled={loading}
              className="
                w-full rounded-xl
                border border-slate-200
                bg-slate-50/80
                px-3.5 py-3
                text-sm font-semibold text-slate-700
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

          {/* SOURCE */}

          <div>
            <div className="mb-2 flex items-center justify-between gap-3">
              <label
                htmlFor="reserve-source"
                className="flex items-center gap-2 text-xs font-bold text-slate-700"
              >
                <span className="h-4 w-1 rounded-full bg-[#D17146]" />
                <UserRound
                  size={15}
                  className="text-[#2E72A8]"
                />
                العميل
              </label>

              <button
                type="button"
                onClick={() => {
                  setSourceMode(
                    sourceMode === "existing"
                      ? "new"
                      : "existing"
                  );
                }}
                disabled={loading || creatingSource}
                className="
                  flex items-center gap-1.5
                  rounded-lg px-2.5 py-1.5
                  text-[10px] font-bold
                  text-[#2E72A8]
                  transition-all duration-200
                  hover:bg-[#2E72A8]/10
                  disabled:cursor-not-allowed
                  disabled:opacity-40
                "
              >
                <Plus size={13} />
                {sourceMode === "existing"
                  ? "عميل جديد"
                  : "اختيار عميل"}
              </button>
            </div>

            {/* EXISTING SOURCE */}

            {sourceMode === "existing" ? (
              <select
                id="reserve-source"
                value={sourceId}
                onChange={(e) => setSourceId(e.target.value)}
                disabled={loading || sourcesLoading}
                className="
                  w-full rounded-xl
                  border border-slate-200
                  bg-slate-50/80
                  px-3.5 py-3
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
                <option value="">
                  {sourcesLoading
                    ? "جاري تحميل العملاء..."
                    : "اختر العميل"}
                </option>

                {sources.map((source) => (
                  <option key={source._id} value={source._id}>
                    {source.name}
                    {source.type === "agency"
                      ? " — وكالة"
                      : " — شخص"}
                  </option>
                ))}
              </select>
            ) : (
              <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/60 p-3">
                {/* SOURCE TYPE */}

                <div>
                  <label className="mb-1.5 flex items-center gap-2 text-[11px] font-semibold text-slate-600">
                    <Building2
                      size={13}
                      className="text-[#2E72A8]"
                    />
                    نوع العميل
                  </label>

                  <select
                    value={newSource.type}
                    onChange={(e) =>
                      updateNewSource("type", e.target.value)
                    }
                    disabled={loading || creatingSource}
                    className="
                      w-full rounded-xl
                      border border-slate-200
                      bg-white
                      px-3.5 py-2.5
                      text-xs font-semibold text-slate-700
                      outline-none
                      transition-all duration-200
                      focus:border-[#2E72A8]
                      focus:ring-4 focus:ring-[#2E72A8]/10
                      disabled:cursor-not-allowed
                      disabled:opacity-60
                    "
                  >
                    <option value="person">شخص</option>
                    <option value="agency">وكالة</option>
                  </select>
                </div>

                {/* NAME */}

                <div>
                  <label className="mb-1.5 block text-[11px] font-semibold text-slate-600">
                    اسم العميل
                  </label>

                  <input
                    type="text"
                    value={newSource.name}
                    onChange={(e) =>
                      updateNewSource("name", e.target.value)
                    }
                    disabled={loading || creatingSource}
                    placeholder="أدخل اسم العميل"
                    className="
                      w-full rounded-xl
                      border border-slate-200
                      bg-white
                      px-3.5 py-2.5
                      text-xs font-semibold text-slate-700
                      placeholder:font-normal
                      placeholder:text-slate-400
                      outline-none
                      transition-all duration-200
                      focus:border-[#2E72A8]
                      focus:ring-4 focus:ring-[#2E72A8]/10
                      disabled:cursor-not-allowed
                      disabled:opacity-60
                    "
                  />
                </div>

                {/* PHONE */}

                <div>
                  <label className="mb-1.5 flex items-center gap-2 text-[11px] font-semibold text-slate-600">
                    <Phone
                      size={13}
                      className="text-[#2E72A8]"
                    />
                    رقم الهاتف
                    <span className="font-normal text-slate-400">
                      (اختياري)
                    </span>
                  </label>

                  <input
                    type="text"
                    value={newSource.phone}
                    onChange={(e) =>
                      updateNewSource("phone", e.target.value)
                    }
                    disabled={loading || creatingSource}
                    placeholder="أدخل رقم الهاتف"
                    className="
                      w-full rounded-xl
                      border border-slate-200
                      bg-white
                      px-3.5 py-2.5
                      text-xs font-semibold text-slate-700
                      placeholder:font-normal
                      placeholder:text-slate-400
                      outline-none
                      transition-all duration-200
                      focus:border-[#2E72A8]
                      focus:ring-4 focus:ring-[#2E72A8]/10
                      disabled:cursor-not-allowed
                      disabled:opacity-60
                    "
                  />
                </div>

                {/* NOTE */}

                <div>
                  <label className="mb-1.5 flex items-center gap-2 text-[11px] font-semibold text-slate-600">
                    <StickyNote
                      size={13}
                      className="text-[#2E72A8]"
                    />
                    ملاحظة
                    <span className="font-normal text-slate-400">
                      (اختياري)
                    </span>
                  </label>

                  <textarea
                    value={newSource.note}
                    onChange={(e) =>
                      updateNewSource("note", e.target.value)
                    }
                    disabled={loading || creatingSource}
                    placeholder="أضف ملاحظة إن وجدت"
                    rows={2}
                    className="
                      w-full resize-none rounded-xl
                      border border-slate-200
                      bg-white
                      px-3.5 py-2.5
                      text-xs font-semibold text-slate-700
                      placeholder:font-normal
                      placeholder:text-slate-400
                      outline-none
                      transition-all duration-200
                      focus:border-[#2E72A8]
                      focus:ring-4 focus:ring-[#2E72A8]/10
                      disabled:cursor-not-allowed
                      disabled:opacity-60
                    "
                  />
                </div>
              </div>
            )}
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
            <ShieldCheck
              size={16}
              className="mt-0.5 shrink-0 text-[#D17146]"
            />

            <p className="text-[11px] leading-5 text-amber-800">
              سيتم إنشاء سجلات معتمرين فارغة بالمقاعد المحجوزة.
              يمكنك لاحقاً تعديل كل سجل وإضافة بيانات المعتمر.
            </p>
          </div>

          {/* ACTIONS */}

          <div className="flex gap-3 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={loading || creatingSource}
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
              disabled={
                loading ||
                creatingSource ||
                sourcesLoading ||
                tripLoading
              }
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
              {loading || creatingSource ? (
                <>
                  <Loader2
                    size={15}
                    className="animate-spin"
                  />
                  جاري الحجز...
                </>
              ) : (
                <>
                  <Armchair size={15} />
                  حجز المقاعد
                </>
              )}
            </button>
          </div>
        </form>

        {/* FOOTER ACCENT */}

        <div className="h-1 w-full bg-gradient-to-l from-[#D17146] via-[#2E72A8] to-[#2E72A8]" />
      </div>
    </div>
  );
}
