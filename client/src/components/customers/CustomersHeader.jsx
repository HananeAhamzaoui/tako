import { Armchair, LayoutGrid, List } from "lucide-react";
import TripSelect from "../TripSelect";

export default function CustomersHeader({
  tripId,
  onTripChange,
  viewMode,
  onViewChange,
  onReserve,
}) {
  return (
    <div
      dir="rtl"
      className="
        flex
        flex-col
        gap-3
        sm:flex-row
        sm:items-center
        sm:justify-between
      "
    >
      {/* =================================================
          TRIP
      ================================================= */}

      <div className="flex min-w-0 items-center gap-4">
        <div className="hidden min-w-0 sm:block">
          <p className="text-[10px] font-bold text-slate-500">الرحلة الحالية</p>

          <p className="mt-0.5 text-[9px] text-slate-400">
            اختر الرحلة لعرض بيانات المعتمرين
          </p>
        </div>

        <div className="w-full sm:w-[250px]">
          <TripSelect tripId={tripId} setTripId={onTripChange} />
        </div>
      </div>

      {/* =================================================
          ACTIONS
      ================================================= */}

      <div className="flex shrink-0 items-center gap-2">
        {/* =================================================
            RESERVE SEATS
        ================================================= */}

        <button
          type="button"
          onClick={onReserve}
          disabled={!tripId}
          title={tripId ? "حجز مقاعد" : "اختر رحلة أولاً"}
          className="
            flex h-9
            items-center gap-1.5
            rounded-lg
            bg-blue-600
            px-3
            text-[10px]
            font-bold
            text-white
            shadow-sm
            transition-all
            hover:bg-blue-700
            disabled:cursor-not-allowed
            disabled:opacity-40
          "
        >
          <Armchair size={14} />

          <span>حجز مقاعد</span>
        </button>

        {/* =================================================
            VIEW SWITCHER
        ================================================= */}

        <div
          className="
            flex
            items-center
            rounded-xl
            border border-slate-200
            bg-slate-50
            p-1
          "
        >
          {/* CARDS */}

          <button
            type="button"
            onClick={() => onViewChange("cards")}
            title="عرض البطاقات"
            className={`
              flex h-9
              items-center gap-1.5
              rounded-lg
              px-3
              text-[10px]
              font-bold
              transition-all
              ${
                viewMode === "cards"
                  ? "bg-white text-blue-600 shadow-sm"
                  : "text-slate-400 hover:text-slate-600"
              }
            `}
          >
            <LayoutGrid size={14} />

            <span>بطاقات</span>
          </button>

          {/* TABLE */}

          <button
            type="button"
            onClick={() => onViewChange("table")}
            title="عرض الجدول"
            className={`
              flex h-9
              items-center gap-1.5
              rounded-lg
              px-3
              text-[10px]
              font-bold
              transition-all
              ${
                viewMode === "table"
                  ? "bg-white text-blue-600 shadow-sm"
                  : "text-slate-400 hover:text-slate-600"
              }
            `}
          >
            <List size={14} />

            <span>جدول</span>
          </button>
        </div>
      </div>
    </div>
  );
}
