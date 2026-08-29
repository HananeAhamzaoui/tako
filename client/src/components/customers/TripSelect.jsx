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

export default function TripSelect({ tripId, setTripId }) {
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);

  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");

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
  // SELECTED TRIP
  // =====================================================

  const selectedTrip = useMemo(() => {
    if (!tripId) {
      return null;
    }

    return trips.find((trip) => String(trip?._id) === String(tripId)) || null;
  }, [trips, tripId]);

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

      const validDate = date && !Number.isNaN(date.getTime());

      const monthName = validDate ? months[date.getMonth()].toLowerCase() : "";

      const year = validDate ? String(date.getFullYear()) : "";

      const formattedDate = validDate
        ? `${String(date.getDate()).padStart(2, "0")}/${String(
            date.getMonth() + 1,
          ).padStart(2, "0")}/${date.getFullYear()}`
        : "";

      return (
        name.includes(query) ||
        monthName.includes(query) ||
        year.includes(query) ||
        formattedDate.includes(query)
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

      // Current month
      if (year === currentYear && month === currentMonth) {
        currentMonthTrips.push(trip);
        return;
      }

      // Future month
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

      // Past
      pastTrips.push(trip);
    });

    const sortedFutureGroups = Array.from(groupMap.values()).sort((a, b) => {
      if (a.year !== b.year) {
        return a.year - b.year;
      }

      return a.month - b.month;
    });

    // Keep trips inside each group sorted by date
    currentMonthTrips.sort((a, b) => {
      return new Date(a.startDate).getTime() - new Date(b.startDate).getTime();
    });

    sortedFutureGroups.forEach((group) => {
      group.trips.sort((a, b) => {
        return (
          new Date(a.startDate).getTime() - new Date(b.startDate).getTime()
        );
      });
    });

    pastTrips.sort((a, b) => {
      const dateA = a?.startDate ? new Date(a.startDate).getTime() : 0;

      const dateB = b?.startDate ? new Date(b.startDate).getTime() : 0;

      return dateB - dateA;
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
    const id = trip?._id || null;

    setTripId(id);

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
    const selected = String(tripId) === String(trip?._id);

    return (
      <button
        type="button"
        onClick={() => handleSelectTrip(trip)}
        className={`group w-full rounded-xl px-3 py-2.5 text-right transition-all duration-150 ${
          selected
            ? "bg-gray-900 text-white shadow-sm"
            : "text-gray-700 hover:bg-gray-50"
        }`}
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2.5">
            {/* ICON */}

            <div
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs transition ${
                selected
                  ? "bg-white/10 text-white"
                  : "bg-gray-100 text-gray-500 group-hover:bg-white"
              }`}
            >
              📅
            </div>

            {/* INFO */}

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
          </div>

          {/* SELECTED */}

          {selected && (
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white/10 text-[10px] text-white">
              ✓
            </span>
          )}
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
    <div ref={containerRef} className="relative w-full sm:w-auto" dir="rtl">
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
        className={`flex min-w-[220px] items-center justify-between gap-3 rounded-xl border px-3 py-2.5 text-right outline-none transition-all duration-150 ${
          open
            ? "border-gray-300 bg-white shadow-sm"
            : "border-gray-200 bg-white shadow-sm hover:border-gray-300"
        } ${loading ? "cursor-not-allowed bg-gray-50" : ""}`}
      >
        <div className="flex min-w-0 items-center gap-2.5">
          {/* ICON */}

          <div
            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs transition ${
              selectedTrip
                ? "bg-gray-900 text-white"
                : "bg-gray-100 text-gray-500"
            }`}
          >
            📅
          </div>

          {/* TEXT */}

          <div className="min-w-0">
            {loading ? (
              <div className="flex items-center gap-2">
                <span className="h-3 w-3 animate-spin rounded-full border-2 border-gray-200 border-t-gray-700" />

                <p className="text-xs font-medium text-gray-400">
                  جاري تحميل الرحلات...
                </p>
              </div>
            ) : selectedTrip ? (
              <>
                <p className="max-w-[150px] truncate text-xs font-semibold text-gray-800">
                  {selectedTrip.name || "رحلة بدون اسم"}
                </p>

                {selectedTrip.startDate && (
                  <p className="mt-0.5 text-[10px] text-gray-400">
                    {formatTripDate(selectedTrip.startDate)}
                  </p>
                )}
              </>
            ) : (
              <>
                <p className="text-xs font-semibold text-gray-700">
                  اختر الرحلة
                </p>

                <p className="mt-0.5 text-[10px] text-gray-400">
                  تحديد رحلة لإظهار المعتمرين
                </p>
              </>
            )}
          </div>
        </div>

        {/* ARROW */}

        {!loading && (
          <div
            className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[9px] text-gray-400 transition ${
              open ? "bg-gray-100 text-gray-700" : ""
            }`}
          >
            <span
              className={`transition-transform duration-200 ${
                open ? "rotate-180" : ""
              }`}
            >
              ▼
            </span>
          </div>
        )}
      </button>

      {/* =====================================================
          DROPDOWN
      ===================================================== */}

      {open && !loading && (
        <div className="absolute right-0 top-full z-50 mt-2 w-[330px] overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl">
          {/* HEADER */}

          <div className="border-b border-gray-100 bg-white p-3">
            <div className="mb-2 flex items-center justify-between">
              <div>
                <p className="text-xs font-bold text-gray-800">اختر الرحلة</p>

                <p className="mt-0.5 text-[10px] text-gray-400">
                  {trips.length} رحلة
                </p>
              </div>

              {selectedTrip && (
                <span className="rounded-full bg-green-50 px-2 py-1 text-[9px] font-medium text-green-600">
                  محددة
                </span>
              )}
            </div>

            {/* SEARCH */}

            <div className="relative">
              <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-400">
                🔎
              </span>

              <input
                type="text"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                autoFocus
                placeholder="ابحث عن رحلة أو سنة..."
                className="w-full rounded-xl border border-gray-200 bg-gray-50 py-2.5 pr-9 pl-3 text-xs text-gray-700 outline-none transition placeholder:text-gray-400 focus:border-gray-300 focus:bg-white"
              />
            </div>
          </div>

          {/* LIST */}

          <div className="max-h-[420px] overflow-y-auto p-2">
            {noResults ? (
              <div className="px-4 py-10 text-center">
                <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-gray-50 text-lg">
                  🔎
                </div>

                <p className="mt-3 text-xs font-semibold text-gray-600">
                  لا توجد رحلات
                </p>

                <p className="mt-1 text-[10px] text-gray-400">
                  جرّب البحث باسم آخر
                </p>
              </div>
            ) : (
              <>
                {/* CURRENT MONTH */}

                {groups.currentMonthTrips.length > 0 && (
                  <div className="mb-3">
                    <div className="mb-1 flex items-center justify-between px-2 py-1">
                      <div>
                        <p className="text-[10px] font-bold text-[#D4A017]">
                          هذا الشهر
                        </p>

                        <p className="mt-0.5 text-[9px] text-gray-400">
                          {months[new Date().getMonth()]}{" "}
                          {new Date().getFullYear()}
                        </p>
                      </div>

                      <span className="rounded-full bg-yellow-50 px-2 py-0.5 text-[9px] font-medium text-yellow-600">
                        {groups.currentMonthTrips.length}
                      </span>
                    </div>

                    <div className="space-y-0.5">
                      {groups.currentMonthTrips.map((trip) => (
                        <TripItem key={trip._id} trip={trip} />
                      ))}
                    </div>
                  </div>
                )}

                {/* FUTURE */}

                {groups.futureGroups.map((group) => (
                  <div key={`${group.year}-${group.month}`} className="mb-3">
                    <div className="mb-1 flex items-center justify-between px-2 py-1">
                      <p className="text-[10px] font-bold text-gray-500">
                        {months[group.month]} {group.year}
                      </p>

                      <span className="text-[9px] text-gray-300">
                        {group.trips.length}
                      </span>
                    </div>

                    <div className="space-y-0.5">
                      {group.trips.map((trip) => (
                        <TripItem key={trip._id} trip={trip} />
                      ))}
                    </div>
                  </div>
                ))}

                {/* PAST */}

                {groups.pastTrips.length > 0 && (
                  <details className="mt-2 border-t border-gray-100 pt-2">
                    <summary className="cursor-pointer rounded-xl px-3 py-2.5 text-[10px] font-bold text-gray-400 transition hover:bg-gray-50 hover:text-gray-600">
                      <span>الرحلات السابقة</span>

                      <span className="mr-1 text-gray-300">
                        ({groups.pastTrips.length})
                      </span>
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
