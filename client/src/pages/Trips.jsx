import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate, useParams } from "react-router-dom";

import api from "../api";

import YearCard from "../components/trips/YearCard";
import MonthCard from "../components/trips/MonthCard";
import TripCard from "../components/trips/TripCard";
import TripDetails from "../components/trips/TripDetails";
import TripModal from "../components/trips/TripModal";

// =====================================================
// MONTHS
// =====================================================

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
// PROGRAM LABEL
// =====================================================

const getProgramLabel = (count) => {
  if (count === 0) return "برنامج";
  if (count === 1) return "برنامج";
  if (count === 2) return "برنامجان";
  if (count >= 3 && count <= 10) return "برامج";

  return "برنامج";
};

// =====================================================
// COMPONENT
// =====================================================

export default function Trips() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  // =====================================================
  // IMPORTANT:
  // App.jsx uses /trips/:id
  // Therefore we MUST use "id" here.
  // =====================================================

  const { id: tripId } = useParams();

  // =====================================================
  // PERMISSIONS
  // =====================================================

  const user = (() => {
    try {
      return JSON.parse(localStorage.getItem("user") || "null");
    } catch {
      return null;
    }
  })();

  const permissions = Array.isArray(user?.permissions)
    ? user.permissions
    : Array.isArray(user?.role?.permissions)
      ? user.role.permissions
      : [];

  const hasPermission = (key) =>
    permissions.some((item) =>
      typeof item === "string" ? item === key : item?.key === key,
    );

  const canReadTrips = hasPermission("trips.read");
  const canCreateTrips = hasPermission("trips.create");
  const canUpdateTrips = hasPermission("trips.update");
  const canDeleteTrips = hasPermission("trips.delete");

  // =====================================================
  // UI STATE
  // =====================================================

  const [selectedYear, setSelectedYear] = useState(null);

  const [selectedMonth, setSelectedMonth] = useState(null);

  const [showTripModal, setShowTripModal] = useState(false);

  const [editingTrip, setEditingTrip] = useState(null);

  // =====================================================
  // GET TRIPS
  // =====================================================

  const {
    data: trips = [],
    isLoading: tripsLoading,
    isError: tripsError,
    error: tripsErrorData,
  } = useQuery({
    queryKey: ["trips"],

    queryFn: async () => {
      const response = await api.get("/trips");

      return Array.isArray(response.data) ? response.data : [];
    },

    enabled: canReadTrips,
  });

  // =====================================================
  // CURRENT TRIP
  // =====================================================

  const currentTrip = useMemo(() => {
    if (!tripId) {
      return null;
    }

    return trips.find((trip) => String(trip?._id) === String(tripId));
  }, [trips, tripId]);

  // =====================================================
  // GLOBAL STATISTICS
  // =====================================================

  const statistics = useMemo(() => {
    const totalTrips = trips.length;

    let tripsWithoutPrograms = 0;
    let tripsWithPrograms = 0;
    let totalPrograms = 0;
    let totalBookedSeats = 0;

    trips.forEach((trip) => {
      const programs = Array.isArray(trip?.programs) ? trip.programs : [];

      const programCount = programs.length;

      totalPrograms += programCount;

      if (programCount === 0) {
        tripsWithoutPrograms++;
      } else {
        tripsWithPrograms++;
      }

      totalBookedSeats += Number(trip?.bookedSeats || 0);
    });

    return {
      totalTrips,
      tripsWithoutPrograms,
      tripsWithPrograms,
      totalPrograms,
      totalBookedSeats,
    };
  }, [trips]);

  // =====================================================
  // YEARS
  // =====================================================

  const years = useMemo(() => {
    const yearMap = {};

    trips.forEach((trip) => {
      if (!trip?.startDate) {
        return;
      }

      const date = new Date(trip.startDate);

      if (Number.isNaN(date.getTime())) {
        return;
      }

      const year = date.getFullYear();

      if (!yearMap[year]) {
        yearMap[year] = 0;
      }

      yearMap[year]++;
    });

    return Object.entries(yearMap)
      .map(([year, tripCount]) => ({
        year: Number(year),
        tripCount,
      }))
      .sort((a, b) => b.year - a.year);
  }, [trips]);

  // =====================================================
  // MONTHS
  // =====================================================

  const monthData = useMemo(() => {
    if (!selectedYear) {
      return [];
    }

    return months.map((name, index) => {
      const month = index + 1;

      const tripCount = trips.filter((trip) => {
        if (!trip?.startDate) {
          return false;
        }

        const date = new Date(trip.startDate);

        if (Number.isNaN(date.getTime())) {
          return false;
        }

        return (
          date.getFullYear() === selectedYear && date.getMonth() + 1 === month
        );
      }).length;

      return {
        month,
        name,
        tripCount,
      };
    });
  }, [trips, selectedYear]);

  // =====================================================
  // SELECTED TRIPS
  // =====================================================

  const selectedTrips = useMemo(() => {
    if (!selectedYear || !selectedMonth) {
      return [];
    }

    return trips.filter((trip) => {
      if (!trip?.startDate) {
        return false;
      }

      const date = new Date(trip.startDate);

      if (Number.isNaN(date.getTime())) {
        return false;
      }

      return (
        date.getFullYear() === selectedYear &&
        date.getMonth() + 1 === selectedMonth
      );
    });
  }, [trips, selectedYear, selectedMonth]);

  // =====================================================
  // CREATE
  // =====================================================

  const createTripMutation = useMutation({
    mutationFn: async (data) => {
      const response = await api.post("/trips", data);

      return response.data;
    },

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["trips"],
      });

      setShowTripModal(false);
      setEditingTrip(null);
    },
  });

  // =====================================================
  // UPDATE
  // =====================================================

  const updateTripMutation = useMutation({
    mutationFn: async ({ id, data }) => {
      const response = await api.put(`/trips/${id}`, data);

      return response.data;
    },

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["trips"],
      });

      setShowTripModal(false);
      setEditingTrip(null);
    },
  });

  // =====================================================
  // DELETE
  // =====================================================

  const deleteTripMutation = useMutation({
    mutationFn: async (id) => {
      const response = await api.delete(`/trips/${id}`);

      return response.data;
    },

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["trips"],
      });

      // If we deleted a trip while viewing its details,
      // return to the trips list.
      if (tripId) {
        navigate("/trips");
      }
    },
  });

  // =====================================================
  // ADD
  // =====================================================

  const handleAddTrip = () => {
    if (!canCreateTrips) {
      return;
    }

    setEditingTrip(null);
    setShowTripModal(true);
  };

  // =====================================================
  // EDIT
  // =====================================================

  const handleEditTrip = (trip) => {
    if (!canUpdateTrips) {
      return;
    }

    if (!trip) {
      return;
    }

    setEditingTrip(trip);
    setShowTripModal(true);
  };

  // =====================================================
  // SUBMIT
  // =====================================================

  const handleSubmitTrip = async (data) => {
    if (editingTrip?._id) {
      if (!canUpdateTrips) {
        return;
      }

      updateTripMutation.mutate({
        id: editingTrip._id,
        data,
      });

      return;
    }

    if (!canCreateTrips) {
      return;
    }

    createTripMutation.mutate(data);
  };

  // =====================================================
  // DELETE
  // =====================================================

  const handleDeleteTrip = (trip) => {
    if (!canDeleteTrips) {
      return;
    }

    if (!trip?._id) {
      return;
    }

    const confirmed = window.confirm(
      `هل أنت متأكد من حذف "${trip.name || "هذه الرحلة"}"؟`,
    );

    if (!confirmed) {
      return;
    }

    deleteTripMutation.mutate(trip._id);
  };

  // =====================================================
  // VIEW DETAILS
  // =====================================================

  const handleViewTrip = (trip) => {
    if (!canReadTrips) {
      return;
    }

    if (!trip?._id) {
      return;
    }

    navigate(`/trips/${trip._id}`);
  };

  // =====================================================
  // BACK
  // =====================================================

  const handleBackToTrips = () => {
    navigate("/trips");
  };

  // =====================================================
  // SAVING
  // =====================================================

  const isSaving = createTripMutation.isPending || updateTripMutation.isPending;

  // =====================================================
  // NO READ PERMISSION
  // =====================================================

  if (!canReadTrips) {
    return (
      <div dir="rtl" className="p-6">
        <div className="rounded-2xl border border-red-100 bg-red-50 p-6 text-center">
          <p className="text-sm font-medium text-red-600">
            ليس لديك صلاحية لعرض الرحلات
          </p>
        </div>
      </div>
    );
  }

  // =====================================================
  // LOADING
  // =====================================================

  if (tripsLoading) {
    return (
      <div dir="rtl" className="p-6">
        <p className="text-gray-500">جاري تحميل الرحلات...</p>
      </div>
    );
  }

  // =====================================================
  // ERROR
  // =====================================================

  if (tripsError) {
    return (
      <div dir="rtl" className="p-6">
        <div className="rounded-xl bg-red-50 p-4 text-red-600">
          {tripsErrorData?.response?.data?.message ||
            tripsErrorData?.message ||
            "فشل تحميل الرحلات"}
        </div>
      </div>
    );
  }

  // =====================================================
  // TRIP DETAILS PAGE
  // =====================================================

  if (tripId) {
    return (
      <>
        <TripDetails
          onBack={handleBackToTrips}
          onEdit={handleEditTrip}
          canEdit={canUpdateTrips}
        />

        {/* =================================================
            EDIT MODAL
        ================================================= */}

        <TripModal
          isOpen={showTripModal}
          onClose={() => {
            if (isSaving) {
              return;
            }

            setShowTripModal(false);
            setEditingTrip(null);
          }}
          onSubmit={handleSubmitTrip}
          trip={editingTrip}
          isSaving={isSaving}
        />

        {/* =================================================
            ERROR
        ================================================= */}

        {(createTripMutation.isError ||
          updateTripMutation.isError ||
          deleteTripMutation.isError) && (
          <div className="fixed bottom-5 left-5 z-[60] max-w-sm rounded-xl bg-red-50 px-4 py-3 text-sm text-red-600 shadow-lg">
            {createTripMutation.error?.response?.data?.message ||
              updateTripMutation.error?.response?.data?.message ||
              deleteTripMutation.error?.response?.data?.message ||
              "حدث خطأ ما"}
          </div>
        )}
      </>
    );
  }

  // =====================================================
  // TRIPS PAGE
  // =====================================================

  return (
    <div dir="rtl" className="space-y-8 p-6">
      {/* =================================================
          HEADER
      ================================================= */}

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">الرحلات</h1>

          <p className="mt-1 text-sm text-gray-500">
            إدارة رحلاتك حسب السنة والشهر
          </p>
        </div>

        {canCreateTrips && (
          <button
            type="button"
            onClick={handleAddTrip}
            className="rounded-xl bg-[#D4A017] px-4 py-2.5 text-sm font-medium text-white shadow-sm transition hover:opacity-90"
          >
            + إضافة رحلة
          </button>
        )}
      </div>

      {/* =================================================
          GLOBAL STATISTICS
      ================================================= */}

      <section>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {/* TOTAL TRIPS */}

          <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
            <p className="text-xs text-gray-400">مجموع الرحلات</p>

            <div className="mt-2 flex items-baseline gap-1">
              <p className="text-2xl font-bold text-gray-800">
                {statistics.totalTrips}
              </p>

              <span className="text-xs text-gray-400">
                {getTripLabel(statistics.totalTrips)}
              </span>
            </div>
          </div>

          {/* WITHOUT PROGRAMS */}

          <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
            <p className="text-xs text-gray-400">رحلات بدون برامج</p>

            <div className="mt-2 flex items-baseline gap-1">
              <p className="text-2xl font-bold text-gray-800">
                {statistics.tripsWithoutPrograms}
              </p>

              <span className="text-xs text-gray-400">
                {getTripLabel(statistics.tripsWithoutPrograms)}
              </span>
            </div>
          </div>

          {/* WITH PROGRAMS */}

          <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
            <p className="text-xs text-gray-400">رحلات ببرامج</p>

            <div className="mt-2 flex items-baseline gap-1">
              <p className="text-2xl font-bold text-gray-800">
                {statistics.tripsWithPrograms}
              </p>

              <span className="text-xs text-gray-400">
                {getTripLabel(statistics.tripsWithPrograms)}
              </span>
            </div>
          </div>

          {/* TOTAL PROGRAMS */}

          <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
            <p className="text-xs text-gray-400">مجموع البرامج</p>

            <div className="mt-2 flex items-baseline gap-1">
              <p className="text-2xl font-bold text-gray-800">
                {statistics.totalPrograms}
              </p>

              <span className="text-xs text-gray-400">
                {getProgramLabel(statistics.totalPrograms)}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* =================================================
          YEARS
      ================================================= */}

      <section>
        <div className="mb-4">
          <h2 className="text-lg font-semibold text-gray-800">السنوات</h2>

          <p className="mt-1 text-sm text-gray-500">اختر سنة لعرض الأشهر</p>
        </div>

        {years.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-gray-300 p-10 text-center">
            <p className="text-gray-500">لا توجد رحلات بعد</p>

            {canCreateTrips && (
              <button
                type="button"
                onClick={handleAddTrip}
                className="mt-3 text-sm font-medium text-[#D4A017]"
              >
                + أضف أول رحلة
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {years.map((item) => (
              <YearCard
                key={item.year}
                year={item.year}
                tripCount={item.tripCount}
                selected={selectedYear === item.year}
                onClick={() => {
                  setSelectedYear(item.year);
                  setSelectedMonth(null);
                }}
              />
            ))}
          </div>
        )}
      </section>

      {/* =================================================
          MONTHS
      ================================================= */}

      {selectedYear && (
        <section>
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-gray-800">
                {selectedYear}
              </h2>

              <p className="mt-1 text-sm text-gray-500">اختر شهرًا</p>
            </div>

            <button
              type="button"
              onClick={() => {
                setSelectedYear(null);
                setSelectedMonth(null);
              }}
              className="text-sm font-medium text-gray-500 transition hover:text-gray-800"
            >
              ← رجوع
            </button>
          </div>

          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
            {monthData.map((item) => (
              <MonthCard
                key={item.month}
                month={item.month}
                tripCount={item.tripCount}
                selected={selectedMonth === item.month}
                onClick={() => {
                  setSelectedMonth(item.month);
                }}
              />
            ))}
          </div>
        </section>
      )}

      {/* =================================================
          TRIPS
      ================================================= */}

      {selectedYear && selectedMonth && (
        <section>
          <div className="mb-4 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-lg font-semibold text-gray-800">
                {months[selectedMonth - 1]} {selectedYear}
              </h2>

              <p className="mt-1 text-sm text-gray-500">
                {selectedTrips.length} {getTripLabel(selectedTrips.length)}
              </p>
            </div>

            {canCreateTrips && (
              <button
                type="button"
                onClick={handleAddTrip}
                className="rounded-xl bg-[#D4A017] px-4 py-2.5 text-sm font-medium text-white shadow-sm transition hover:opacity-90"
              >
                + إضافة رحلة
              </button>
            )}
          </div>

          {selectedTrips.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-gray-300 p-10 text-center">
              <p className="text-gray-500">
                لا توجد رحلات في {months[selectedMonth - 1]}.
              </p>

              {canCreateTrips && (
                <button
                  type="button"
                  onClick={handleAddTrip}
                  className="mt-3 text-sm font-medium text-[#D4A017]"
                >
                  + إضافة رحلة
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2 xl:grid-cols-3">
              {selectedTrips.map((trip) => (
                <TripCard
                  key={trip._id}
                  trip={trip}
                  onView={handleViewTrip}
                  onEdit={canUpdateTrips ? handleEditTrip : undefined}
                  onDelete={canDeleteTrips ? handleDeleteTrip : undefined}
                  canEdit={canUpdateTrips}
                  canDelete={canDeleteTrips}
                />
              ))}
            </div>
          )}
        </section>
      )}

      {/* =================================================
          TRIP MODAL
      ================================================= */}

      <TripModal
        isOpen={showTripModal}
        onClose={() => {
          if (isSaving) {
            return;
          }

          setShowTripModal(false);
          setEditingTrip(null);
        }}
        onSubmit={handleSubmitTrip}
        trip={editingTrip}
        isSaving={isSaving}
      />

      {/* =================================================
          ERROR
      ================================================= */}

      {(createTripMutation.isError ||
        updateTripMutation.isError ||
        deleteTripMutation.isError) && (
        <div className="fixed bottom-5 left-5 z-[60] max-w-sm rounded-xl bg-red-50 px-4 py-3 text-sm text-red-600 shadow-lg">
          {createTripMutation.error?.response?.data?.message ||
            updateTripMutation.error?.response?.data?.message ||
            deleteTripMutation.error?.response?.data?.message ||
            "حدث خطأ ما"}
        </div>
      )}
    </div>
  );
}
