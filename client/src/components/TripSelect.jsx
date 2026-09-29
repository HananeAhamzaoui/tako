import { useEffect, useMemo, useRef, useState } from "react";
import {
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  Check,
  Search,
  X,
  Layers3,
} from "lucide-react";

import api from "../api";

const months = [
  "يناير",
  "فبراير",
  "مارس",
  "أبريل",
  "ماي",
  "يونيو",
  "يوليوز",
  "غشت",
  "شتنبر",
  "أكتوبر",
  "نونبر",
  "دجنبر",
];

const PRIMARY_ORANGE = "#D17146";
const PRIMARY_BLUE = "#2E72A8";

export default function TripSelect({ tripId, setTripId }) {
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);

  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");

  const [openYears, setOpenYears] = useState(new Set());
  const [openMonths, setOpenMonths] = useState(new Set());

  const containerRef = useRef(null);
  const searchInputRef = useRef(null);

  // =====================================================
  // LOAD TRIPS
  // =====================================================

  useEffect(() => {
    let mounted = true;

    const loadTrips = async () => {
      try {
        setLoading(true);

        const res = await api.get("/trips");

        if (!mounted) return;

        const responseTrips = Array.isArray(res.data) ? res.data : [];

        const sortedTrips = [...responseTrips].sort((a, b) => {
          const dateA = a?.startDate ? new Date(a.startDate).getTime() : 0;

          const dateB = b?.startDate ? new Date(b.startDate).getTime() : 0;

          return dateA - dateB;
        });

        setTrips(sortedTrips);
      } catch (error) {
        console.error(
          "LOAD TRIPS ERROR:",
          error.response?.data || error.message,
        );

        if (mounted) {
          setTrips([]);
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    loadTrips();

    return () => {
      mounted = false;
    };
  }, []);

  // =====================================================
  // CLOSE WHEN CLICKING OUTSIDE MODAL
  // =====================================================

  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };

    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  // =====================================================
  // FOCUS SEARCH
  // =====================================================

  useEffect(() => {
    if (open) {
      requestAnimationFrame(() => {
        searchInputRef.current?.focus();
      });
    }
  }, [open]);

  // =====================================================
  // DATE HELPERS
  // =====================================================

  const getDate = (value) => {
    if (!value) return null;

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      return null;
    }

    return date;
  };

  const formatDate = (value) => {
    const date = getDate(value);

    if (!date) return "";

    return `${String(date.getDate()).padStart(2, "0")}/${String(
      date.getMonth() + 1,
    ).padStart(2, "0")}/${date.getFullYear()}`;
  };

  const getMonthKey = (year, month) => {
    return `${year}-${month}`;
  };

  // =====================================================
  // SELECTED TRIP
  // =====================================================

  const selectedTrip = useMemo(() => {
    if (!tripId) return null;

    return trips.find((trip) => String(trip?._id) === String(tripId)) || null;
  }, [trips, tripId]);

  // =====================================================
  // INITIAL OPEN STATE
  //
  // Current year open
  // Current month open
  // =====================================================

  useEffect(() => {
    if (!trips.length) return;

    const now = new Date();

    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth();

    const hasCurrentYearTrip = trips.some((trip) => {
      const date = getDate(trip?.startDate);

      return date && date.getFullYear() === currentYear;
    });

    const hasCurrentMonthTrip = trips.some((trip) => {
      const date = getDate(trip?.startDate);

      return (
        date &&
        date.getFullYear() === currentYear &&
        date.getMonth() === currentMonth
      );
    });

    setOpenYears((previous) => {
      const next = new Set(previous);

      if (hasCurrentYearTrip) {
        next.add(currentYear);
      }

      return next;
    });

    setOpenMonths((previous) => {
      const next = new Set(previous);

      if (hasCurrentMonthTrip) {
        next.add(getMonthKey(currentYear, currentMonth));
      }

      return next;
    });
  }, [trips]);

  // =====================================================
  // SEARCH
  // =====================================================

  const filteredTrips = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) {
      return trips;
    }

    return trips.filter((trip) => {
      const name = String(trip?.name || "").toLowerCase();

      const date = getDate(trip?.startDate);

      if (!date) {
        return name.includes(query);
      }

      const year = String(date.getFullYear());

      const month = months[date.getMonth()].toLowerCase();

      const day = String(date.getDate());

      const formattedDate = formatDate(trip.startDate);

      return (
        name.includes(query) ||
        year.includes(query) ||
        month.includes(query) ||
        day.includes(query) ||
        formattedDate.includes(query)
      );
    });
  }, [trips, search]);

  // =====================================================
  // GROUP BY YEAR → MONTH
  // =====================================================

  const yearGroups = useMemo(() => {
    const map = new Map();

    filteredTrips.forEach((trip) => {
      const date = getDate(trip?.startDate);

      // ===================================================
      // WITHOUT DATE
      // ===================================================

      if (!date) {
        const noDateYear = "no-date";

        if (!map.has(noDateYear)) {
          map.set(noDateYear, {
            year: null,
            months: new Map(),
          });
        }

        const yearGroup = map.get(noDateYear);

        if (!yearGroup.months.has("no-date")) {
          yearGroup.months.set("no-date", {
            month: null,
            trips: [],
          });
        }

        yearGroup.months.get("no-date").trips.push(trip);

        return;
      }

      // ===================================================
      // YEAR
      // ===================================================

      const year = date.getFullYear();

      const month = date.getMonth();

      if (!map.has(year)) {
        map.set(year, {
          year,
          months: new Map(),
        });
      }

      const yearGroup = map.get(year);

      // ===================================================
      // MONTH
      // ===================================================

      if (!yearGroup.months.has(month)) {
        yearGroup.months.set(month, {
          month,
          trips: [],
        });
      }

      yearGroup.months.get(month).trips.push(trip);
    });

    // =====================================================
    // SORT TRIPS INSIDE MONTH
    // =====================================================

    map.forEach((yearGroup) => {
      yearGroup.months.forEach((monthGroup) => {
        monthGroup.trips.sort((a, b) => {
          const dateA = getDate(a?.startDate);

          const dateB = getDate(b?.startDate);

          if (!dateA && !dateB) {
            return 0;
          }

          if (!dateA) {
            return 1;
          }

          if (!dateB) {
            return -1;
          }

          return dateA.getTime() - dateB.getTime();
        });
      });
    });

    // =====================================================
    // SORT YEARS
    //
    // Current year FIRST
    // Then other years HIGH → LOW
    // =====================================================

    const currentYear = new Date().getFullYear();

    return Array.from(map.values()).sort((a, b) => {
      // No-date always goes last
      if (a.year === null) {
        return 1;
      }

      if (b.year === null) {
        return -1;
      }

      // Current year always first
      if (a.year === currentYear && b.year !== currentYear) {
        return -1;
      }

      if (b.year === currentYear && a.year !== currentYear) {
        return 1;
      }

      // All other years:
      // highest → lowest
      return b.year - a.year;
    });
  }, [filteredTrips]);

  // =====================================================
  // SEARCH AUTO OPEN
  //
  // When searching, open matching years/months
  // =====================================================

  useEffect(() => {
    if (!search.trim()) return;

    const years = new Set();
    const monthKeys = new Set();

    filteredTrips.forEach((trip) => {
      const date = getDate(trip?.startDate);

      if (!date) return;

      const year = date.getFullYear();

      const month = date.getMonth();

      years.add(year);

      monthKeys.add(getMonthKey(year, month));
    });

    setOpenYears(years);
    setOpenMonths(monthKeys);
  }, [search, filteredTrips]);

  // =====================================================
  // SELECT TRIP
  // =====================================================

  const handleSelectTrip = (trip) => {
    const id = trip?._id || null;

    const date = getDate(trip?.startDate);

    // ===================================================
    // OPEN SELECTED YEAR + MONTH
    // ===================================================

    if (date) {
      const year = date.getFullYear();

      const month = date.getMonth();

      setOpenYears((previous) => {
        const next = new Set(previous);

        next.add(year);

        return next;
      });

      setOpenMonths((previous) => {
        const next = new Set(previous);

        next.add(getMonthKey(year, month));

        return next;
      });
    }

    setTripId(id);

    setOpen(false);
    setSearch("");
  };

  // =====================================================
  // CLEAR
  // =====================================================

  const handleClear = (event) => {
    event.stopPropagation();

    setTripId(null);
    setSearch("");
  };

  // =====================================================
  // TOGGLE YEAR
  // =====================================================

  const toggleYear = (year) => {
    setOpenYears((previous) => {
      const next = new Set(previous);

      if (next.has(year)) {
        next.delete(year);
      } else {
        next.add(year);
      }

      return next;
    });
  };

  // =====================================================
  // TOGGLE MONTH
  // =====================================================

  const toggleMonth = (year, month) => {
    const key = getMonthKey(year, month);

    setOpenMonths((previous) => {
      const next = new Set(previous);

      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }

      return next;
    });
  };

  // =====================================================
  // TRIP ITEM
  // =====================================================

  const TripItem = ({ trip }) => {
    const selected = String(tripId) === String(trip?._id);

    const date = getDate(trip?.startDate);

    const day = date ? String(date.getDate()).padStart(2, "0") : "--";

    const month = date ? months[date.getMonth()] : "";

    return (
      <button
        type="button"
        onClick={() => handleSelectTrip(trip)}
        className={`
          group flex w-full items-center
          gap-3 rounded-2xl border
          px-3 py-3 text-right
          transition-all duration-150

          ${
            selected
              ? "border-[#2E72A8] bg-[#2E72A8] text-white shadow-md shadow-[#2E72A8]/20"
              : "border-gray-100 bg-white hover:border-[#D17146]/30 hover:bg-[#fffaf7]"
          }
        `}
      >
        {/* DATE */}

        <div
          className={`
            flex h-11 w-11 shrink-0
            flex-col items-center justify-center rounded-xl

            ${selected ? "bg-white/15" : "bg-[#2E72A8]/10 text-[#2E72A8]"}
          `}
        >
          <span
            className={`
              text-xs font-bold leading-none

              ${selected ? "text-white" : "text-[#2E72A8]"}
            `}
          >
            {day}
          </span>

          {month && (
            <span
              className={`
                mt-1 text-[7px]

                ${selected ? "text-white/70" : "text-[#2E72A8]/60"}
              `}
            >
              {month}
            </span>
          )}
        </div>

        {/* INFO */}

        <div className="min-w-0 flex-1">
          <p
            className={`
              truncate text-[10px]
              font-bold

              ${selected ? "text-white" : "text-gray-800"}
            `}
          >
            {trip?.name || "رحلة بدون اسم"}
          </p>

          <p
            className={`
              mt-1 text-[8px]

              ${selected ? "text-white/70" : "text-gray-400"}
            `}
          >
            {date ? formatDate(trip.startDate) : "بدون تاريخ"}
          </p>
        </div>

        {/* SELECTED */}

        {selected && (
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/15">
            <Check size={14} strokeWidth={2.8} />
          </div>
        )}
      </button>
    );
  };

  // =====================================================
  // MONTH
  // =====================================================

  const MonthGroup = ({ year, monthGroup }) => {
    const month = monthGroup.month;

    const key = month === null ? "no-date" : getMonthKey(year, month);

    const isOpen = openMonths.has(key);

    const currentDate = new Date();

    const isCurrentMonth =
      year === currentDate.getFullYear() && month === currentDate.getMonth();

    return (
      <div className="mb-1.5">
        {/* MONTH BUTTON */}

        <button
          type="button"
          onClick={() => {
            if (month !== null) {
              toggleMonth(year, month);
            }
          }}
          className={`
            group flex w-full
            items-center justify-between
            rounded-xl px-3 py-2.5
            text-right transition

            ${isCurrentMonth ? "bg-[#D17146]/5" : "hover:bg-gray-50"}
          `}
        >
          <div className="flex items-center gap-2.5">
            <ChevronLeft
              size={13}
              className={`
                text-gray-300
                transition-transform
                duration-200

                ${isOpen ? "-rotate-90" : ""}
              `}
            />

            <div>
              <div className="flex items-center gap-2">
                {isCurrentMonth && (
                  <span className="relative flex h-1.5 w-1.5">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#D17146] opacity-50" />

                    <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-[#D17146]" />
                  </span>
                )}

                <span
                  className={`
                    text-[10px] font-bold

                    ${isCurrentMonth ? "text-[#D17146]" : "text-gray-600"}
                  `}
                >
                  {month === null ? "بدون تاريخ" : months[month]}
                </span>
              </div>
            </div>
          </div>

          {/* COUNT */}

          <span
            className={`
              min-w-[24px]
              rounded-full px-1.5 py-0.5
              text-center text-[8px]
              font-semibold

              ${
                isCurrentMonth
                  ? "bg-[#D17146]/10 text-[#D17146]"
                  : "bg-gray-100 text-gray-400"
              }
            `}
          >
            {monthGroup.trips.length}
          </span>
        </button>

        {/* TRIPS */}

        {isOpen && (
          <div className="mr-3 mt-1 space-y-1.5 border-r border-gray-100 pr-2">
            {monthGroup.trips.map((trip) => (
              <TripItem key={trip._id} trip={trip} />
            ))}
          </div>
        )}
      </div>
    );
  };

  // =====================================================
  // YEAR
  // =====================================================

  const YearGroup = ({ group }) => {
    const year = group.year;

    const isNoDate = year === null;

    const isOpen = isNoDate ? true : openYears.has(year);

    const now = new Date();

    const isCurrentYear = year === now.getFullYear();

    const totalTrips = Array.from(group.months.values()).reduce(
      (total, month) => total + month.trips.length,
      0,
    );

    return (
      <div className="mb-2">
        {/* YEAR HEADER */}

        <button
          type="button"
          onClick={() => {
            if (!isNoDate) {
              toggleYear(year);
            }
          }}
          className={`
            flex w-full items-center
            justify-between rounded-2xl
            border px-3.5 py-3
            text-right transition-all

            ${
              isCurrentYear
                ? "border-[#2E72A8]/20 bg-[#2E72A8]/5"
                : "border-transparent bg-white hover:border-gray-200 hover:bg-gray-50"
            }
          `}
        >
          <div className="flex items-center gap-3">
            {/* ICON */}

            <div
              className={`
                flex h-10 w-10
                items-center justify-center
                rounded-xl

                ${
                  isCurrentYear
                    ? "bg-[#2E72A8] text-white shadow-sm shadow-[#2E72A8]/20"
                    : "bg-gray-100 text-gray-500"
                }
              `}
            >
              {isNoDate ? <Layers3 size={15} /> : <CalendarDays size={15} />}
            </div>

            {/* YEAR */}

            <div>
              <div className="flex items-center gap-2">
                <span
                  className={`
                    text-[12px] font-bold

                    ${isCurrentYear ? "text-[#2E72A8]" : "text-gray-700"}
                  `}
                >
                  {isNoDate ? "بدون تاريخ" : year}
                </span>

                {isCurrentYear && (
                  <span className="rounded-full bg-[#D17146]/10 px-2 py-0.5 text-[7px] font-semibold text-[#D17146]">
                    السنة الحالية
                  </span>
                )}
              </div>

              <p className="mt-0.5 text-[8px] text-gray-400">
                {group.months.size} {group.months.size === 1 ? "شهر" : "أشهر"} •{" "}
                {totalTrips} رحلة
              </p>
            </div>
          </div>

          {/* ARROW */}

          {!isNoDate && (
            <div
              className={`
                flex h-7 w-7
                items-center justify-center
                rounded-lg
                transition

                ${
                  isOpen ? "bg-white text-[#2E72A8] shadow-sm" : "text-gray-400"
                }
              `}
            >
              <ChevronDown
                size={15}
                className={`
                  transition-transform
                  duration-200

                  ${isOpen ? "rotate-180" : ""}
                `}
              />
            </div>
          )}
        </button>

        {/* MONTHS */}

        {isOpen && (
          <div className="mt-1.5 mr-3 border-r border-gray-100 pr-2">
            {Array.from(group.months.values())
              .sort((a, b) => {
                if (a.month === null) {
                  return 1;
                }

                if (b.month === null) {
                  return -1;
                }

                return a.month - b.month;
              })
              .map((monthGroup) => (
                <MonthGroup
                  key={
                    monthGroup.month === null
                      ? "no-date"
                      : `${year}-${monthGroup.month}`
                  }
                  year={year}
                  monthGroup={monthGroup}
                />
              ))}
          </div>
        )}
      </div>
    );
  };

  // =====================================================
  // EMPTY
  // =====================================================

  const noResults = filteredTrips.length === 0;

  // =====================================================
  // UI
  // =====================================================

  return (
    <div ref={containerRef} className="relative w-full sm:w-auto" dir="rtl">
      {/* =================================================
          MAIN TRIP BUTTON
      ================================================= */}

      <button
        type="button"
        disabled={loading}
        onClick={() => {
          if (!loading) {
            setOpen(true);
          }
        }}
        className={`
          group flex min-w-[270px]
          items-center justify-between
          gap-3 rounded-2xl
          border bg-white px-3 py-2.5
          text-right outline-none
          transition-all duration-200

          ${
            open
              ? "border-[#2E72A8]/40 shadow-lg shadow-[#2E72A8]/10"
              : "border-gray-200 shadow-sm hover:border-[#2E72A8]/30 hover:shadow-md"
          }

          ${loading ? "cursor-not-allowed bg-gray-50" : ""}
        `}
      >
        <div className="flex min-w-0 items-center gap-3">
          <div
            className={`
              flex h-9 w-9 shrink-0
              items-center justify-center
              rounded-xl

              ${
                selectedTrip
                  ? "bg-[#2E72A8] text-white"
                  : "bg-[#2E72A8]/10 text-[#2E72A8]"
              }
            `}
          >
            <CalendarDays size={17} strokeWidth={1.8} />
          </div>

          <div className="min-w-0">
            {loading ? (
              <div className="flex items-center gap-2">
                <span className="h-3 w-3 animate-spin rounded-full border-2 border-gray-200 border-t-[#2E72A8]" />

                <span className="text-[10px] font-medium text-gray-400">
                  جاري تحميل الرحلات...
                </span>
              </div>
            ) : selectedTrip ? (
              <>
                <p className="max-w-[180px] truncate text-[11px] font-bold text-gray-800">
                  {selectedTrip.name || "رحلة بدون اسم"}
                </p>

                <div className="mt-0.5 flex items-center gap-1.5">
                  <span className="text-[9px] text-gray-400">
                    {selectedTrip.startDate
                      ? formatDate(selectedTrip.startDate)
                      : "بدون تاريخ"}
                  </span>

                  <span className="h-1 w-1 rounded-full bg-gray-300" />

                  <span className="text-[9px] font-medium text-[#D17146]">
                    محددة
                  </span>
                </div>
              </>
            ) : (
              <>
                <p className="text-[11px] font-bold text-gray-800">
                  اختر الرحلة
                </p>

                <p className="mt-0.5 text-[9px] text-gray-400">
                  اختر رحلة لعرض بياناتها
                </p>
              </>
            )}
          </div>
        </div>

        {!loading && (
          <div className="flex items-center gap-1">
            {selectedTrip && (
              <span
                role="button"
                tabIndex={0}
                onClick={handleClear}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    handleClear(event);
                  }
                }}
                className="flex h-6 w-6 items-center justify-center rounded-lg text-gray-300 transition hover:bg-[#D17146]/10 hover:text-[#D17146]"
              >
                <X size={13} />
              </span>
            )}

            <div
              className={`
                flex h-7 w-7
                items-center justify-center
                rounded-lg

                ${open ? "bg-[#2E72A8]/10 text-[#2E72A8]" : "text-gray-400"}
              `}
            >
              <ChevronDown
                size={15}
                className={`
                  transition-transform
                  duration-200

                  ${open ? "rotate-180" : ""}
                `}
              />
            </div>
          </div>
        )}
      </button>

      {/* =================================================
          MODAL
      ================================================= */}

      {open && !loading && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-gray-900/45 p-4 backdrop-blur-[2px]"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setOpen(false);
            }
          }}
        >
          <div
            className="
              flex w-full max-w-[520px]
              max-h-[85vh]
              flex-col
              overflow-hidden
              rounded-3xl
              border border-gray-200
              bg-white
              shadow-2xl
            "
            onMouseDown={(event) => event.stopPropagation()}
          >
            {/* =================================================
                MODAL HEADER
            ================================================= */}

            <div className="shrink-0 border-b border-gray-100 bg-white px-5 py-4">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#2E72A8] text-white shadow-sm shadow-[#2E72A8]/20">
                    <CalendarDays size={19} strokeWidth={1.8} />
                  </div>

                  <div>
                    <h2 className="text-sm font-bold text-gray-900">
                      اختيار الرحلة
                    </h2>

                    <p className="mt-1 text-[9px] text-gray-400">
                      اختر السنة ثم الشهر ثم الرحلة
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="
                    flex h-9 w-9
                    items-center justify-center
                    rounded-xl
                    text-gray-400
                    transition
                    hover:bg-[#D17146]/10
                    hover:text-[#D17146]
                  "
                >
                  <X size={17} />
                </button>
              </div>

              {/* =================================================
                  SELECTED TRIP SUMMARY
              ================================================= */}

              {selectedTrip && (
                <div className="mt-4 flex items-center gap-3 rounded-2xl border border-[#2E72A8]/15 bg-[#2E72A8]/5 px-3.5 py-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#2E72A8] text-white">
                    <Check size={15} strokeWidth={2.7} />
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="text-[8px] font-semibold text-[#2E72A8]">
                      الرحلة المحددة حالياً
                    </p>

                    <p className="mt-0.5 truncate text-[10px] font-bold text-gray-800">
                      {selectedTrip.name || "رحلة بدون اسم"}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleClear}
                    className="shrink-0 rounded-lg px-2 py-1 text-[8px] font-semibold text-gray-400 transition hover:bg-[#D17146]/10 hover:text-[#D17146]"
                  >
                    إزالة
                  </button>
                </div>
              )}

              {/* =================================================
                  SEARCH
              ================================================= */}

              <div className="relative mt-4">
                <Search
                  size={15}
                  className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400"
                />

                <input
                  ref={searchInputRef}
                  type="text"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="ابحث عن رحلة، سنة أو شهر..."
                  className="
                    w-full
                    rounded-2xl
                    border border-gray-200
                    bg-gray-50
                    py-3
                    pr-10
                    pl-10
                    text-[10px]
                    text-gray-700
                    outline-none
                    transition
                    placeholder:text-gray-400
                    focus:border-[#2E72A8]/40
                    focus:bg-white
                    focus:ring-4
                    focus:ring-[#2E72A8]/5
                  "
                />

                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch("")}
                    className="
                      absolute left-2.5 top-1/2
                      flex h-6 w-6
                      -translate-y-1/2
                      items-center justify-center
                      rounded-lg
                      text-gray-400
                      transition
                      hover:bg-[#D17146]/10
                      hover:text-[#D17146]
                    "
                  >
                    <X size={11} />
                  </button>
                )}
              </div>

              {search && (
                <p className="mt-2 text-[8px] text-gray-400">
                  تم العثور على{" "}
                  <span className="font-bold text-[#2E72A8]">
                    {filteredTrips.length}
                  </span>{" "}
                  رحلة
                </p>
              )}
            </div>

            {/* =================================================
                LIST
            ================================================= */}

            <div
              className="
                min-h-0
                flex-1
                overflow-y-auto
                bg-[#fafafa]
                p-3
              "
            >
              {noResults ? (
                <div className="px-4 py-16 text-center">
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-gray-300 shadow-sm">
                    <Search size={21} />
                  </div>

                  <p className="mt-4 text-[11px] font-bold text-gray-600">
                    لا توجد رحلات
                  </p>

                  <p className="mt-1 text-[9px] text-gray-400">
                    جرّب البحث باسم أو سنة أو شهر مختلف
                  </p>
                </div>
              ) : (
                <>
                  {yearGroups.map((group) => (
                    <YearGroup
                      key={group.year === null ? "no-date" : group.year}
                      group={group}
                    />
                  ))}
                </>
              )}
            </div>

            {/* =================================================
                FOOTER
            ================================================= */}

            {!noResults && (
              <div className="shrink-0 border-t border-gray-100 bg-white px-4 py-3">
                <div className="flex items-center justify-between">
                  <p className="text-[8px] text-gray-400">
                    {trips.length} رحلة متاحة
                  </p>

                  <p className="text-[8px] font-medium text-[#2E72A8]">
                    السنة ← الشهر ← الرحلة
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
