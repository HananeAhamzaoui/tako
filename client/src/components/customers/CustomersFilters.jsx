import {
  Search,
  Hotel,
  CheckCircle2,
  AlertCircle,
  ListFilter,
} from "lucide-react";

export default function CustomersFilters({
  search,
  setSearch,

  hotelFilter,
  setHotelFilter,

  statusFilter,
  setStatusFilter,

  filterHotels,
}) {
  return (
    <div
      dir="rtl"
      className="
        mb-6
        overflow-hidden
        rounded-2xl
        border border-slate-200/80
        bg-white
        shadow-[0_4px_20px_rgba(15,23,42,0.04)]
        transition-all
      "
    >
      {/* =====================================================
          HEADER
      ===================================================== */}

      <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3 sm:px-5">
        <div className="flex items-center gap-2.5">
          <div
            className="
              flex h-9 w-9 items-center justify-center
              rounded-xl
              bg-blue-50
              text-blue-600
            "
          >
            <ListFilter size={17} strokeWidth={2.2} />
          </div>

          <div>
            <h3 className="text-sm font-bold text-slate-800">البحث والتصفية</h3>

            <p className="mt-0.5 text-[10px] text-slate-400">
              ابحث عن المعتمرين وقم بتصفية النتائج
            </p>
          </div>
        </div>
      </div>

      {/* =====================================================
          FILTER CONTENT
      ===================================================== */}

      <div className="p-3.5 sm:p-4">
        <div className="flex flex-col gap-3 xl:flex-row xl:items-center">
          {/* =================================================
              SEARCH
          ================================================= */}

          <div className="relative min-w-0 flex-1">
            <Search
              size={17}
              strokeWidth={2}
              className="
                pointer-events-none
                absolute
                right-3.5
                top-1/2
                -translate-y-1/2
                text-slate-400
              "
            />

            <input
              type="text"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="ابحث عن اسم المعتمر، رقم الجواز أو الفندق..."
              className="
                h-11
                w-full
                rounded-xl
                border
                border-slate-200
                bg-slate-50/70
                pr-10
                pl-4
                text-xs
                font-medium
                text-slate-700
                outline-none
                transition-all
                duration-200

                placeholder:text-slate-400

                hover:border-slate-300
                hover:bg-slate-50

                focus:border-blue-400
                focus:bg-white
                focus:ring-4
                focus:ring-blue-500/10
              "
            />

            {/* Search result indicator */}

            {search.trim() && (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="
                  absolute
                  left-3
                  top-1/2
                  flex
                  h-6
                  w-6
                  -translate-y-1/2
                  items-center
                  justify-center
                  rounded-lg
                  text-slate-400
                  transition
                  hover:bg-slate-100
                  hover:text-slate-600
                "
                title="مسح البحث"
              >
                ×
              </button>
            )}
          </div>

          {/* =================================================
              HOTEL FILTER
          ================================================= */}

          <div className="relative w-full xl:w-[230px]">
            <Hotel
              size={16}
              strokeWidth={2}
              className="
                pointer-events-none
                absolute
                right-3
                top-1/2
                -translate-y-1/2
                text-blue-500
              "
            />

            <select
              value={hotelFilter}
              onChange={(event) => setHotelFilter(event.target.value)}
              className="
                h-11
                w-full
                appearance-none
                rounded-xl
                border
                border-slate-200
                bg-slate-50/70
                pr-10
                pl-9
                text-xs
                font-medium
                text-slate-700
                outline-none
                transition-all
                duration-200

                hover:border-slate-300
                hover:bg-slate-50

                focus:border-blue-400
                focus:bg-white
                focus:ring-4
                focus:ring-blue-500/10
              "
            >
              <option value="all">جميع الفنادق</option>

              {filterHotels.map((hotel) => (
                <option key={hotel.hotel?._id} value={hotel.hotel?._id}>
                  {hotel.hotel?.name}
                </option>
              ))}
            </select>

            {/* Custom arrow */}

            <span
              className="
                pointer-events-none
                absolute
                left-3
                top-1/2
                -translate-y-1/2
                text-[10px]
                text-slate-400
              "
            >
              ▼
            </span>
          </div>

          {/* =================================================
              STATUS FILTER
          ================================================= */}

          <div
            className="
              flex
              w-full
              rounded-xl
              border
              border-slate-200
              bg-slate-50
              p-1
              xl:w-auto
            "
          >
            {/* =================================================
                ALL
            ================================================= */}

            <button
              type="button"
              onClick={() => setStatusFilter("all")}
              className={`
                flex
                h-9
                flex-1
                items-center
                justify-center
                gap-1.5
                rounded-lg
                px-3
                text-[11px]
                font-semibold
                transition-all
                duration-200
                xl:flex-none

                ${
                  statusFilter === "all"
                    ? `
                      bg-white
                      text-slate-800
                      shadow-sm
                      ring-1
                      ring-slate-200
                    `
                    : `
                      text-slate-500
                      hover:bg-white/70
                      hover:text-slate-700
                    `
                }
              `}
            >
              <ListFilter size={13} strokeWidth={2.2} />

              <span>الكل</span>
            </button>

            {/* =================================================
                MISSING
            ================================================= */}

            <button
              type="button"
              onClick={() => setStatusFilter("missing")}
              className={`
                flex
                h-9
                flex-1
                items-center
                justify-center
                gap-1.5
                rounded-lg
                px-3
                text-[11px]
                font-semibold
                transition-all
                duration-200
                xl:flex-none

                ${
                  statusFilter === "missing"
                    ? `
                      bg-orange-50
                      text-orange-600
                      shadow-sm
                      ring-1
                      ring-orange-100
                    `
                    : `
                      text-slate-500
                      hover:bg-orange-50/60
                      hover:text-orange-600
                    `
                }
              `}
            >
              <AlertCircle size={13} strokeWidth={2.2} />

              <span>ناقص</span>
            </button>

            {/* =================================================
                COMPLETE
            ================================================= */}

            <button
              type="button"
              onClick={() => setStatusFilter("complete")}
              className={`
                flex
                h-9
                flex-1
                items-center
                justify-center
                gap-1.5
                rounded-lg
                px-3
                text-[11px]
                font-semibold
                transition-all
                duration-200
                xl:flex-none

                ${
                  statusFilter === "complete"
                    ? `
                      bg-emerald-50
                      text-emerald-600
                      shadow-sm
                      ring-1
                      ring-emerald-100
                    `
                    : `
                      text-slate-500
                      hover:bg-emerald-50/60
                      hover:text-emerald-600
                    `
                }
              `}
            >
              <CheckCircle2 size={13} strokeWidth={2.2} />

              <span>مكتمل</span>
            </button>
          </div>
        </div>

        {/* =====================================================
            ACTIVE FILTERS
        ===================================================== */}

        {(search.trim() || hotelFilter !== "all" || statusFilter !== "all") && (
          <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
            <span className="text-[10px] font-semibold text-slate-400">
              التصفية الحالية:
            </span>

            {/* SEARCH CHIP */}

            {search.trim() && (
              <div
                className="
                  inline-flex
                  items-center
                  gap-1.5
                  rounded-lg
                  border
                  border-blue-100
                  bg-blue-50
                  px-2.5
                  py-1.5
                  text-[10px]
                  font-medium
                  text-blue-600
                "
              >
                <Search size={11} />

                <span className="max-w-[180px] truncate">{search}</span>
              </div>
            )}

            {/* HOTEL CHIP */}

            {hotelFilter !== "all" && (
              <div
                className="
                  inline-flex
                  items-center
                  gap-1.5
                  rounded-lg
                  border
                  border-blue-100
                  bg-blue-50
                  px-2.5
                  py-1.5
                  text-[10px]
                  font-medium
                  text-blue-600
                "
              >
                <Hotel size={11} />

                <span>
                  {
                    filterHotels.find(
                      (hotel) =>
                        String(hotel.hotel?._id) === String(hotelFilter),
                    )?.hotel?.name
                  }
                </span>
              </div>
            )}

            {/* STATUS CHIP */}

            {statusFilter === "missing" && (
              <div
                className="
                  inline-flex
                  items-center
                  gap-1.5
                  rounded-lg
                  border
                  border-orange-100
                  bg-orange-50
                  px-2.5
                  py-1.5
                  text-[10px]
                  font-medium
                  text-orange-600
                "
              >
                <AlertCircle size={11} />

                <span>وثائق ناقصة</span>
              </div>
            )}

            {statusFilter === "complete" && (
              <div
                className="
                  inline-flex
                  items-center
                  gap-1.5
                  rounded-lg
                  border
                  border-emerald-100
                  bg-emerald-50
                  px-2.5
                  py-1.5
                  text-[10px]
                  font-medium
                  text-emerald-600
                "
              >
                <CheckCircle2 size={11} />

                <span>الوثائق مكتملة</span>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
