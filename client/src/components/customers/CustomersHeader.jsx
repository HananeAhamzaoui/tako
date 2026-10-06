import { Armchair, LayoutGrid, List } from "lucide-react";

import TripSelect from "../TripSelect";
import CustomersFilters from "./CustomersFilters";

export default function CustomersHeader({
  tripId,
  onTripChange,
  viewMode,
  onViewChange,
  onReserve,

  // Filters
  search,
  setSearch,
  hotelFilter,
  setHotelFilter,
  statusFilter,
  setStatusFilter,
  filterHotels,
}) {
  return (
    <div dir="rtl" className="space-y-5">
      {/* =================================================
          TOP ROW
      ================================================= */}

      <div
        className="
          flex
          flex-col
          gap-4
          xl:flex-row
          xl:items-center
          xl:justify-between
        "
      >
        {/* =================================================
            TRIP SELECT
        ================================================= */}

        <div
          className="
            flex
            min-w-0
            flex-col
            gap-2.5
            sm:flex-row
            sm:items-center
            sm:gap-4
          "
        >
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <div className="h-1.5 w-1.5 rounded-full bg-blue-500" />

              <p className="text-[10px] font-black text-slate-700">
                الرحلة الحالية
              </p>
            </div>

            <p className="mt-1 text-[9px] leading-4 text-slate-400">
              اختر الرحلة لعرض بيانات المعتمرين
            </p>
          </div>

          <div
            className="
              w-full
              sm:w-[270px]
              [&>div]:w-full
            "
          >
            <TripSelect
              tripId={tripId}
              setTripId={onTripChange}
            />
          </div>
        </div>

        {/* =================================================
            ACTIONS
        ================================================= */}

        <div className="flex flex-wrap items-center gap-2">
          {/* =================================================
              RESERVE SEATS
          ================================================= */}

          <button
            type="button"
            onClick={onReserve}
            disabled={!tripId}
            title={tripId ? "حجز مقاعد" : "اختر رحلة أولاً"}
            className="
              group
              inline-flex
              h-10
              items-center
              justify-center
              gap-2
              rounded-xl
              bg-gradient-to-l
              from-blue-600
              to-indigo-700
              px-4
              text-[10px]
              font-black
              text-white
              shadow-md
              shadow-blue-200/60
              transition-all
              duration-200
              hover:-translate-y-0.5
              hover:shadow-lg
              hover:shadow-blue-200
              active:translate-y-0
              disabled:cursor-not-allowed
              disabled:opacity-40
              disabled:hover:translate-y-0
            "
          >
            <span
              className="
                flex
                h-5
                w-5
                items-center
                justify-center
                rounded-md
                bg-white/15
                transition-transform
                duration-200
                group-hover:scale-110
              "
            >
              <Armchair className="h-3.5 w-3.5" />
            </span>

            <span>حجز مقاعد</span>
          </button>

          {/* =================================================
              VIEW SWITCHER
          ================================================= */}

          <div
            className="
              flex
              h-10
              items-center
              gap-0.5
              rounded-xl
              border
              border-slate-200
              bg-slate-100
              p-1
              shadow-sm
            "
          >
            {/* CARDS */}

            <button
              type="button"
              onClick={() => onViewChange("cards")}
              title="عرض البطاقات"
              aria-pressed={viewMode === "cards"}
              className={`
                group
                inline-flex
                h-8
                items-center
                justify-center
                gap-1.5
                rounded-lg
                px-3
                text-[10px]
                font-black
                transition-all
                duration-200
                ${viewMode === "cards"
                  ? `
                      bg-white
                      text-blue-600
                      shadow-sm
                      ring-1
                      ring-slate-200/70
                    `
                  : `
                      text-slate-400
                      hover:bg-white/70
                      hover:text-slate-600
                    `
                }
              `}
            >
              <LayoutGrid
                className={`
                  h-3.5
                  w-3.5
                  transition-transform
                  duration-200
                  ${viewMode === "cards"
                    ? "scale-105"
                    : "group-hover:scale-105"
                  }
                `}
              />

              <span>بطاقات</span>
            </button>

            {/* TABLE */}

            <button
              type="button"
              onClick={() => onViewChange("table")}
              title="عرض الجدول"
              aria-pressed={viewMode === "table"}
              className={`
                group
                inline-flex
                h-8
                items-center
                justify-center
                gap-1.5
                rounded-lg
                px-3
                text-[10px]
                font-black
                transition-all
                duration-200
                ${viewMode === "table"
                  ? `
                      bg-white
                      text-blue-600
                      shadow-sm
                      ring-1
                      ring-slate-200/70
                    `
                  : `
                      text-slate-400
                      hover:bg-white/70
                      hover:text-slate-600
                    `
                }
              `}
            >
              <List
                className={`
                  h-3.5
                  w-3.5
                  transition-transform
                  duration-200
                  ${viewMode === "table"
                    ? "scale-105"
                    : "group-hover:scale-105"
                  }
                `}
              />

              <span>جدول</span>
            </button>
          </div>
        </div>
      </div>

      {/* =================================================
          FILTERS
      ================================================= */}

      <div
        className="
          border-t
          border-slate-100
          pt-5
        "
      >
        <CustomersFilters
          search={search}
          setSearch={setSearch}
          hotelFilter={hotelFilter}
          setHotelFilter={setHotelFilter}
          statusFilter={statusFilter}
          setStatusFilter={setStatusFilter}
          filterHotels={filterHotels}
        />
      </div>
    </div>
  );
}