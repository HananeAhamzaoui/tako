import {
  Search,
  Hotel,
  CheckCircle2,
  AlertCircle,
  ListFilter,
  X,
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
  const hasSearch = Boolean(search?.trim());
  const hasHotel = Boolean(hotelFilter);
  const hasStatus = statusFilter !== "all";

  const clearSearch = () => setSearch("");

  return (
    <div dir="rtl">
      <div className="grid gap-3 lg:grid-cols-[minmax(280px,1.5fr)_minmax(220px,1fr)_auto]">
        {/* Search */}
        <div className="relative">
          <Search
            size={18}
            className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400"
          />

          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ابحث عن اسم المعتمر، رقم الجواز أو الفندق..."
            className="
              h-11 w-full rounded-xl
              border border-slate-200
              bg-slate-50/70
              pr-10 pl-10
              text-[12px] font-medium text-slate-800
              outline-none
              transition-all
              placeholder:text-slate-400
              focus:border-blue-400
              focus:bg-white
              focus:ring-4
              focus:ring-blue-500/10
            "
          />

          {hasSearch && (
            <button
              type="button"
              onClick={clearSearch}
              className="
                absolute left-3 top-1/2 -translate-y-1/2
                flex h-6 w-6 items-center justify-center
                rounded-lg
                text-slate-400
                transition-colors
                hover:bg-slate-100
                hover:text-slate-700
              "
            >
              <X size={14} />
            </button>
          )}
        </div>

        {/* Hotel */}
        <div className="relative">
          <Hotel
            size={17}
            className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400"
          />

          <select
            value={hotelFilter}
            onChange={(e) => setHotelFilter(e.target.value)}
            className="
              h-11 w-full appearance-none rounded-xl
              border border-slate-200
              bg-slate-50/70
              px-10
              text-[12px] font-semibold text-slate-700
              outline-none
              transition-all
              focus:border-blue-400
              focus:bg-white
              focus:ring-4
              focus:ring-blue-500/10
            "
          >
            <option value="">جميع الفنادق</option>

            {filterHotels?.map((hotelGroup, index) => (
              <option
                key={
                  hotelGroup?.hotel?._id ||
                  `hotel-${index}`
                }
                value={hotelGroup?.hotel?._id || ""}
              >
                {hotelGroup?.hotel?.name || "فندق بدون اسم"}
              </option>
            ))}
          </select>
        </div>

        {/* Status */}
        <div className="flex h-11 rounded-xl border border-slate-200 bg-slate-50/70 p-1">
          <button
            type="button"
            onClick={() => setStatusFilter("all")}
            className={`
              flex min-w-[70px] flex-1 items-center justify-center gap-1.5
              rounded-lg px-3
              text-[11px] font-bold
              transition-all
              ${statusFilter === "all"
                ? "bg-white text-slate-800 shadow-sm"
                : "text-slate-400 hover:text-slate-600"
              }
            `}
          >
            <ListFilter size={14} />
            الكل
          </button>

          <button
            type="button"
            onClick={() => setStatusFilter("missing")}
            className={`
              flex min-w-[70px] flex-1 items-center justify-center gap-1.5
              rounded-lg px-3
              text-[11px] font-bold
              transition-all
              ${statusFilter === "missing"
                ? "bg-red-50 text-red-600 shadow-sm"
                : "text-slate-400 hover:text-slate-600"
              }
            `}
          >
            <AlertCircle size={14} />
            ناقص
          </button>

          <button
            type="button"
            onClick={() => setStatusFilter("complete")}
            className={`
              flex min-w-[70px] flex-1 items-center justify-center gap-1.5
              rounded-lg px-3
              text-[11px] font-bold
              transition-all
              ${statusFilter === "complete"
                ? "bg-emerald-50 text-emerald-600 shadow-sm"
                : "text-slate-400 hover:text-slate-600"
              }
            `}
          >
            <CheckCircle2 size={14} />
            مكتمل
          </button>
        </div>
      </div>

      {/* Active filters */}
      {(hasSearch || hasHotel || hasStatus) && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="text-[10px] font-semibold text-slate-400">
            الفلاتر الحالية:
          </span>

          {hasSearch && (
            <span className="rounded-full bg-blue-50 px-2.5 py-1 text-[10px] font-semibold text-blue-600">
              البحث: {search}
            </span>
          )}

          {hasHotel && (
            <span className="rounded-full bg-sky-50 px-2.5 py-1 text-[10px] font-semibold text-sky-600">
              فندق محدد
            </span>
          )}

          {hasStatus && (
            <span
              className={`
                rounded-full px-2.5 py-1 text-[10px] font-semibold
                ${statusFilter === "missing"
                  ? "bg-red-50 text-red-600"
                  : "bg-emerald-50 text-emerald-600"
                }
              `}
            >
              {statusFilter === "missing" ? "وثائق ناقصة" : "مكتمل"}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
