import { useState } from "react";
import { Armchair, Loader2, X, Plus } from "lucide-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import Swal from "sweetalert2";
import api from "../../api";

export default function ReserveSeatsModal({ tripId, onClose, onSaved }) {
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
  // SOURCES
  // =========================================================

  const { data: sources = [], isLoading: sourcesLoading } = useQuery({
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
      await Swal.fire({
        icon: "warning",
        title: "اسم العميل مطلوب",
        text: "يرجى إدخال اسم العميل.",
      });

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

      const createdSource = res.data?.source || res.data?.data || res.data;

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
      console.error("CREATE SOURCE ERROR:", error);

      await Swal.fire({
        icon: "error",
        title: "خطأ",
        text: error.response?.data?.message || "حدث خطأ أثناء إنشاء العميل.",
      });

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
      await Swal.fire({
        icon: "warning",
        title: "اختر رحلة",
        text: "يجب اختيار رحلة أولاً.",
      });

      return;
    }

    if (!Number.isInteger(seatCount) || seatCount < 1) {
      await Swal.fire({
        icon: "warning",
        title: "عدد المقاعد غير صحيح",
        text: "أدخل عدداً صحيحاً أكبر من صفر.",
      });

      return;
    }

    let finalSourceId = sourceId;

    // =======================================================
    // CREATE SOURCE IF NEEDED
    // =======================================================

    if (sourceMode === "new") {
      finalSourceId = await createSource();

      if (!finalSourceId) {
        return;
      }
    }

    // =======================================================
    // SOURCE REQUIRED
    // =======================================================

    if (!finalSourceId) {
      await Swal.fire({
        icon: "warning",
        title: "العميل مطلوب",
        text: "يرجى اختيار عميل أو إنشاء عميل جديد.",
      });

      return;
    }

    try {
      setLoading(true);

      await api.post("/customers/reserve", {
        tripId,
        quantity: seatCount,
        sourceId: finalSourceId,
      });

      await Swal.fire({
        icon: "success",
        title: "تم حجز المقاعد",
        text: `تم حجز ${seatCount} مقعد.`,
        timer: 1500,
        showConfirmButton: false,
      });

      onSaved?.();
      onClose();
    } catch (error) {
      console.error("RESERVE SEATS ERROR:", error);

      await Swal.fire({
        icon: "error",
        title: "حدث خطأ",
        text: error?.response?.data?.message || "تعذر حجز المقاعد.",
      });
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
        bg-black/40
        p-4
      "
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !loading) {
          onClose();
        }
      }}
    >
      <div
        className="
          w-full max-w-md
          overflow-hidden
          rounded-2xl
          bg-white
          shadow-2xl
        "
      >
        {/* =================================================
            HEADER
        ================================================= */}

        <div
          className="
            flex items-center justify-between
            border-b border-slate-100
            px-5 py-4
          "
        >
          <div className="flex items-center gap-3">
            <div
              className="
                flex h-10 w-10
                items-center justify-center
                rounded-xl
                bg-blue-50
                text-blue-600
              "
            >
              <Armchair size={20} />
            </div>

            <div>
              <h2 className="text-sm font-bold text-slate-800">حجز مقاعد</h2>

              <p className="mt-0.5 text-[10px] text-slate-400">
                حجز مقاعد مؤقتة للمعتمرين
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="
              rounded-lg
              p-2
              text-slate-400
              transition
              hover:bg-slate-100
              hover:text-slate-600
              disabled:opacity-40
            "
          >
            <X size={18} />
          </button>
        </div>

        {/* =================================================
            FORM
        ================================================= */}

        <form onSubmit={handleReserve} className="space-y-5 p-5">
          {/* TRIP */}

          <div>
            <label className="mb-1.5 block text-[10px] font-bold text-slate-600">
              الرحلة
            </label>

            <div
              className="
                rounded-xl
                border border-slate-200
                bg-slate-50
                px-3 py-2.5
                text-xs
                font-semibold
                text-slate-600
              "
            >
              {tripId}
            </div>

            <p className="mt-1 text-[9px] text-slate-400">
              الرحلة المحددة حالياً
            </p>
          </div>

          {/* NUMBER OF SEATS */}

          <div>
            <label
              htmlFor="reserve-count"
              className="
                mb-1.5
                block
                text-[10px]
                font-bold
                text-slate-600
              "
            >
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
                w-full
                rounded-xl
                border border-slate-200
                bg-white
                px-3 py-2.5
                text-xs
                font-semibold
                text-slate-700
                outline-none
                transition
                focus:border-blue-400
                focus:ring-2
                focus:ring-blue-100
                disabled:bg-slate-50
              "
            />
          </div>

          {/* =================================================
              SOURCE
          ================================================= */}

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label
                htmlFor="reserve-source"
                className="
                  block
                  text-[10px]
                  font-bold
                  text-slate-600
                "
              >
                العميل
              </label>

              <button
                type="button"
                onClick={() => {
                  setSourceMode(sourceMode === "existing" ? "new" : "existing");
                }}
                disabled={loading || creatingSource}
                className="
                  flex items-center gap-1
                  text-[10px]
                  font-bold
                  text-blue-600
                  transition
                  hover:text-blue-700
                  disabled:opacity-40
                "
              >
                <Plus size={12} />

                {sourceMode === "existing" ? "عميل جديد" : "اختيار عميل"}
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
                  w-full
                  rounded-xl
                  border border-slate-200
                  bg-white
                  px-3 py-2.5
                  text-xs
                  font-semibold
                  text-slate-700
                  outline-none
                  transition
                  focus:border-blue-400
                  focus:ring-2
                  focus:ring-blue-100
                  disabled:bg-slate-50
                "
              >
                <option value="">
                  {sourcesLoading ? "جاري تحميل العملاء..." : "اختر العميل"}
                </option>

                {sources.map((source) => (
                  <option key={source._id} value={source._id}>
                    {source.name}
                    {source.type === "agency" ? " — وكالة" : " — شخص"}
                  </option>
                ))}
              </select>
            ) : (
              <div className="space-y-3">
                {/* SOURCE TYPE */}

                <select
                  value={newSource.type}
                  onChange={(e) => updateNewSource("type", e.target.value)}
                  disabled={loading || creatingSource}
                  className="
                    w-full
                    rounded-xl
                    border border-slate-200
                    bg-white
                    px-3 py-2.5
                    text-xs
                    font-semibold
                    text-slate-700
                    outline-none
                    focus:border-blue-400
                    focus:ring-2
                    focus:ring-blue-100
                  "
                >
                  <option value="person">شخص</option>

                  <option value="agency">وكالة</option>
                </select>

                {/* NAME */}

                <input
                  type="text"
                  value={newSource.name}
                  onChange={(e) => updateNewSource("name", e.target.value)}
                  disabled={loading || creatingSource}
                  placeholder="اسم العميل"
                  className="
                    w-full
                    rounded-xl
                    border border-slate-200
                    bg-white
                    px-3 py-2.5
                    text-xs
                    font-semibold
                    text-slate-700
                    outline-none
                    focus:border-blue-400
                    focus:ring-2
                    focus:ring-blue-100
                  "
                />

                {/* PHONE */}

                <input
                  type="text"
                  value={newSource.phone}
                  onChange={(e) => updateNewSource("phone", e.target.value)}
                  disabled={loading || creatingSource}
                  placeholder="الهاتف (اختياري)"
                  className="
                    w-full
                    rounded-xl
                    border border-slate-200
                    bg-white
                    px-3 py-2.5
                    text-xs
                    font-semibold
                    text-slate-700
                    outline-none
                    focus:border-blue-400
                    focus:ring-2
                    focus:ring-blue-100
                  "
                />

                {/* NOTE */}

                <textarea
                  value={newSource.note}
                  onChange={(e) => updateNewSource("note", e.target.value)}
                  disabled={loading || creatingSource}
                  placeholder="ملاحظة (اختياري)"
                  rows={2}
                  className="
                    w-full
                    resize-none
                    rounded-xl
                    border border-slate-200
                    bg-white
                    px-3 py-2.5
                    text-xs
                    font-semibold
                    text-slate-700
                    outline-none
                    focus:border-blue-400
                    focus:ring-2
                    focus:ring-blue-100
                  "
                />
              </div>
            )}
          </div>

          {/* INFO */}

          <div
            className="
              rounded-xl
              border border-amber-100
              bg-amber-50
              px-3 py-2.5
              text-[10px]
              leading-5
              text-amber-700
            "
          >
            سيتم إنشاء سجلات معتمرين فارغة بالمقاعد المحجوزة. يمكنك لاحقاً تعديل
            كل سجل وإضافة بيانات المعتمر.
          </div>

          {/* ACTIONS */}

          <div className="flex items-center gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              disabled={loading || creatingSource}
              className="
                flex-1
                rounded-xl
                border border-slate-200
                bg-white
                px-4 py-2.5
                text-xs
                font-bold
                text-slate-600
                transition
                hover:bg-slate-50
                disabled:opacity-40
              "
            >
              إلغاء
            </button>

            <button
              type="submit"
              disabled={loading || creatingSource || sourcesLoading}
              className="
                flex flex-1
                items-center justify-center
                gap-2
                rounded-xl
                bg-blue-600
                px-4 py-2.5
                text-xs
                font-bold
                text-white
                transition
                hover:bg-blue-700
                disabled:cursor-not-allowed
                disabled:opacity-50
              "
            >
              {loading || creatingSource ? (
                <>
                  <Loader2 size={15} className="animate-spin" />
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
      </div>
    </div>
  );
}
