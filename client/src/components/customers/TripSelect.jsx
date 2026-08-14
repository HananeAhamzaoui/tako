import { useEffect, useMemo, useRef, useState } from "react";
import api from "../../api";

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

export default function TripSelect({ setTripId }) {
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);

  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");

  const [selectedTrip, setSelectedTrip] = useState(null);

  const containerRef = useRef(null);

  // =====================================================
  // LOAD TRIPS
  // =====================================================

  useEffect(() => {
    let mounted = true;

    const loadTrips = async () => {
      try {
        setLoading(true);

        const res = await api.get("/trips");

        if (!mounted) {
          return;
        }

        const responseTrips = Array.isArray(res.data) ? res.data : [];

        // =====================================================
        // SORT BY START DATE
        // NEWEST FIRST
        // =====================================================

        const sortedTrips = [...responseTrips].sort((a, b) => {
          const dateA = a?.startDate ? new Date(a.startDate).getTime() : 0;

          const dateB = b?.startDate ? new Date(b.startDate).getTime() : 0;

          return dateB - dateA;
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
  // CLOSE WHEN CLICKING OUTSIDE
  // =====================================================

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target)
      ) {
        setOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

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

      const date = trip?.startDate ? new Date(trip.startDate) : null;

      const monthName =
        date && !Number.isNaN(date.getTime())
          ? months[date.getMonth()].toLowerCase()
          : "";

      const year =
        date && !Number.isNaN(date.getTime()) ? String(date.getFullYear()) : "";

      return (
        name.includes(query) ||
        monthName.includes(query) ||
        year.includes(query)
      );
    });
  }, [trips, search]);

  // =====================================================
  // DATE GROUPS
  // =====================================================

  const groups = useMemo(() => {
    const now = new Date();

    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth();

    const currentMonthTrips = [];
    const futureGroups = [];
    const pastTrips = [];

    const groupMap = new Map();

    filteredTrips.forEach((trip) => {
      if (!trip?.startDate) {
        pastTrips.push(trip);
        return;
      }

      const date = new Date(trip.startDate);

      if (Number.isNaN(date.getTime())) {
        pastTrips.push(trip);
        return;
      }

      const year = date.getFullYear();
      const month = date.getMonth();

      // =====================================================
      // CURRENT MONTH
      // =====================================================

      if (year === currentYear && month === currentMonth) {
        currentMonthTrips.push(trip);
        return;
      }

      // =====================================================
      // FUTURE
      // =====================================================

      const isFuture =
        year > currentYear || (year === currentYear && month > currentMonth);

      if (isFuture) {
        const key = `${year}-${month}`;

        if (!groupMap.has(key)) {
          groupMap.set(key, {
            year,
            month,
            trips: [],
          });
        }

        groupMap.get(key).trips.push(trip);

        return;
      }

      // =====================================================
      // PAST
      // =====================================================

      pastTrips.push(trip);
    });

    const sortedFutureGroups = Array.from(groupMap.values()).sort((a, b) => {
      if (a.year !== b.year) {
        return a.year - b.year;
      }

      return a.month - b.month;
    });

    return {
      currentMonthTrips,
      futureGroups: sortedFutureGroups,
      pastTrips,
    };
  }, [filteredTrips]);

  // =====================================================
  // SELECT TRIP
  // =====================================================

  const handleSelectTrip = (trip) => {
    setSelectedTrip(trip);

    setTripId(trip?._id || null);

    setOpen(false);
    setSearch("");
  };

  // =====================================================
  // FORMAT DATE
  // =====================================================

  const formatTripDate = (dateValue) => {
    if (!dateValue) {
      return "";
    }

    const date = new Date(dateValue);

    if (Number.isNaN(date.getTime())) {
      return "";
    }

    return `${String(date.getDate()).padStart(2, "0")}/${String(
      date.getMonth() + 1,
    ).padStart(2, "0")}/${date.getFullYear()}`;
  };

  // =====================================================
  // TRIP ITEM
  // =====================================================

  const TripItem = ({ trip }) => {
    const selected = String(selectedTrip?._id) === String(trip?._id);

    return (
      <button
        type="button"
        onClick={() => handleSelectTrip(trip)}
        className={`w-full rounded-xl px-3 py-2.5 text-right transition ${
          selected ? "bg-gray-900 text-white" : "text-gray-700 hover:bg-gray-50"
        }`}
      >
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p
              className={`truncate text-xs font-semibold ${
                selected ? "text-white" : "text-gray-800"
              }`}
            >
              {trip?.name || "رحلة بدون اسم"}
            </p>

            {trip?.startDate && (
              <p
                className={`mt-0.5 text-[10px] ${
                  selected ? "text-gray-300" : "text-gray-400"
                }`}
              >
                {formatTripDate(trip.startDate)}
              </p>
            )}
          </div>

          {selected && <span className="shrink-0 text-sm">✓</span>}
        </div>
      </button>
    );
  };

  // =====================================================
  // EMPTY SEARCH
  // =====================================================

  const noResults = filteredTrips.length === 0;

  // =====================================================
  // UI
  // =====================================================

  return (
    <div ref={containerRef} className="relative w-full sm:w-auto">
      {/* =====================================================
          SELECTED TRIP BUTTON
          ===================================================== */}

      <button
        type="button"
        onClick={() => {
          if (!loading) {
            setOpen((previous) => !previous);
          }
        }}
        disabled={loading}
        className="flex min-w-[210px] items-center justify-between gap-3 rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-right shadow-sm outline-none transition hover:border-gray-300 focus:border-gray-400 disabled:bg-gray-50"
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-gray-100 text-xs">
            📅
          </div>

          <div className="min-w-0">
            {loading ? (
              <p className="text-xs font-medium text-gray-400">
                جاري تحميل الرحلات...
              </p>
            ) : selectedTrip ? (
              <>
                <p className="max-w-[145px] truncate text-xs font-semibold text-gray-800">
                  {selectedTrip.name || "رحلة بدون اسم"}
                </p>

                {selectedTrip.startDate && (
                  <p className="mt-0.5 text-[10px] text-gray-400">
                    {formatTripDate(selectedTrip.startDate)}
                  </p>
                )}
              </>
            ) : (
              <p className="text-xs font-medium text-gray-600">اختر الرحلة</p>
            )}
          </div>
        </div>

        <span
          className={`shrink-0 text-[10px] text-gray-400 transition ${
            open ? "rotate-180" : ""
          }`}
        >
          ▼
        </span>
      </button>

      {/* =====================================================
          DROPDOWN
          ===================================================== */}

      {open && !loading && (
        <div className="absolute right-0 top-full z-50 mt-2 w-[320px] overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-xl">
          {/* =================================================
              SEARCH
              ================================================= */}

          <div className="border-b border-gray-100 p-3">
            <div className="relative">
              <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-400">
                🔎
              </span>

              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                autoFocus
                placeholder="ابحث عن رحلة..."
                className="w-full rounded-xl border border-gray-200 bg-gray-50 py-2.5 pr-9 pl-3 text-xs text-gray-700 outline-none transition placeholder:text-gray-400 focus:border-gray-300 focus:bg-white"
              />
            </div>
          </div>

          {/* =================================================
              LIST
              ================================================= */}

          <div className="max-h-[420px] overflow-y-auto p-2">
            {noResults ? (
              <div className="px-4 py-10 text-center">
                <div className="text-2xl">🔎</div>

                <p className="mt-2 text-xs font-medium text-gray-600">
                  لا توجد رحلات
                </p>

                <p className="mt-1 text-[10px] text-gray-400">
                  جرّب البحث باسم آخر
                </p>
              </div>
            ) : (
              <>
                {/* =========================================
                    CURRENT MONTH
                    ========================================= */}

                {groups.currentMonthTrips.length > 0 && (
                  <div className="mb-3">
                    <div className="px-2 pb-1.5 pt-1">
                      <p className="text-[10px] font-bold text-[#D4A017]">
                        هذا الشهر
                      </p>

                      <p className="mt-0.5 text-[10px] text-gray-400">
                        {months[new Date().getMonth()]}{" "}
                        {new Date().getFullYear()}
                      </p>
                    </div>

                    <div className="space-y-0.5">
                      {groups.currentMonthTrips.map((trip) => (
                        <TripItem key={trip._id} trip={trip} />
                      ))}
                    </div>
                  </div>
                )}

                {/* =========================================
                    FUTURE
                    ========================================= */}

                {groups.futureGroups.map((group) => (
                  <div key={`${group.year}-${group.month}`} className="mb-3">
                    <div className="px-2 pb-1.5 pt-1">
                      <p className="text-[10px] font-bold text-gray-500">
                        {months[group.month]} {group.year}
                      </p>
                    </div>

                    <div className="space-y-0.5">
                      {group.trips.map((trip) => (
                        <TripItem key={trip._id} trip={trip} />
                      ))}
                    </div>
                  </div>
                ))}

                {/* =========================================
                    PAST
                    ========================================= */}

                {groups.pastTrips.length > 0 && (
                  <details className="mt-2 border-t border-gray-100 pt-2">
                    <summary className="cursor-pointer rounded-xl px-3 py-2 text-[10px] font-bold text-gray-400 transition hover:bg-gray-50 hover:text-gray-600">
                      الرحلات السابقة ({groups.pastTrips.length})
                    </summary>

                    <div className="mt-1 space-y-0.5">
                      {groups.pastTrips.map((trip) => (
                        <TripItem key={trip._id} trip={trip} />
                      ))}
                    </div>
                  </details>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
