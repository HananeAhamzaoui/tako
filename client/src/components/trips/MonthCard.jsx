
import {
  CalendarDays,
  ChevronLeft,
  CircleDot,
  Route,
} from "lucide-react";

// =====================================================
// TRIP LABEL
// =====================================================

const getTripLabel = (count) => {
  if (count === 0) return "رحلات";
  if (count === 1) return "رحلة";
  if (count === 2) return "رحلتان";
  if (count >= 3 && count <= 10) return "رحلات";

  return "رحلة";
};

// =====================================================
// MONTH CARD
// =====================================================

export default function MonthCard({
  month,
  tripCount,
  selected,
  onClick,
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      dir="rtl"
      aria-pressed={selected}
      className={`group relative w-full overflow-hidden rounded-[22px] border p-5 text-right transition-all duration-200 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#2E72A8]/15 ${selected
          ? "border-[#2E72A8] bg-[#2E72A8]/[0.045] shadow-md shadow-[#2E72A8]/10"
          : "border-gray-200 bg-white hover:-translate-y-1 hover:border-[#2E72A8]/50 hover:shadow-lg hover:shadow-gray-200/60"
        } `}
    >
      {/* TOP ACCENT */}

      <div
        className={`absolute inset-x-0 top-0 h-[3px] transition-colors ${selected
            ? "bg-[#2E72A8]"
            : "bg-transparent group-hover:bg-[#2E72A8]/40"
          } `}
      />

      {/* HEADER */}

      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span
              className={`h-1.5 w-1.5 rounded-full ${selected ? "bg-[#2E72A8]" : "bg-[#D17146]"
                } `}
            />

            <span className="text-[10px] font-bold tracking-wide text-gray-400">
              الشهر
            </span>
          </div>

          <h3
            className={`mt-3 text-xl font-extrabold tracking-tight transition-colors ${selected
                ? "text-[#245D87]"
                : "text-gray-900 group-hover:text-[#2E72A8]"
              } `}
          >
            {month}
          </h3>

          <p className="mt-2 text-[11px] font-medium text-gray-400">
            {tripCount} {getTripLabel(tripCount)}
          </p>
        </div>

        <div
          className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-[16px] transition-all duration-200 ${selected
              ? "bg-[#2E72A8] text-white shadow-md shadow-[#2E72A8]/20"
              : "bg-[#2E72A8]/[0.07] text-[#2E72A8] group-hover:bg-[#2E72A8] group-hover:text-white"
            } `}
        >
          <CalendarDays size={23} strokeWidth={1.8} />
        </div>
      </div>

      {/* TRIP COUNT INDICATOR */}

      <div className="mt-5">
        <div className="mb-2 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-[10px] font-semibold text-gray-400">
            <Route size={13} />
            <span>عدد الرحلات</span>
          </div>

          <span
            className={`text-[10px] font-bold ${selected ? "text-[#2E72A8]" : "text-gray-500"
              } `}
          >
            {tripCount}
          </span>
        </div>

        <div className="h-1.5 overflow-hidden rounded-full bg-gray-100">
          <div
            className={`h-full rounded-full transition-all duration-300 ${selected ? "bg-[#2E72A8]" : "bg-[#D17146]"
              } `}
            style={{
              width: `${tripCount === 0 ? 0 : Math.min(tripCount * 10, 100)
                }% `,
            }}
          />
        </div>
      </div>

      {/* FOOTER */}

      <div className="mt-4 flex items-center justify-between border-t border-gray-100 pt-3">
        <span
          className={`inline-flex items-center gap-1.5 text-[10px] font-bold ${selected ? "text-[#2E72A8]" : "text-gray-400"
            } `}
        >
          {selected ? (
            <>
              <CircleDot size={13} />
              الشهر المحدد
            </>
          ) : (
            <>
              <CalendarDays size={13} />
              عرض الرحلات
            </>
          )}
        </span>

        <span
          className={`flex h-7 w-7 items-center justify-center rounded-lg transition-all ${selected
              ? "bg-[#2E72A8] text-white"
              : "bg-gray-50 text-gray-400 group-hover:bg-[#2E72A8]/10 group-hover:text-[#2E72A8]"
            } `}
        >
          <ChevronLeft size={16} />
        </span>
      </div>
    </button>
  );
}