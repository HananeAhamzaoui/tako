import { useMemo, useState } from "react";
import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useNavigate, useParams } from "react-router-dom";

import {
  AlertCircle,
  CalendarDays,
  ChevronLeft,
  FileText,
  Loader2,
  Plus,
  RefreshCw,
  Route,
  Users,
} from "lucide-react";

import Swal from "sweetalert2";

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
      typeof item === "string"
        ? item === key
        : item?.key === key,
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

    return trips.find(
      (trip) => String(trip?._id) === String(tripId),
    );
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
      const programs = Array.isArray(trip?.programs)
        ? trip.programs
        : [];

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
          date.getFullYear() === selectedYear &&
          date.getMonth() + 1 === month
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
      const response = await api.put(`/ trips / ${ id } `, data);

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
      const response = await api.delete(`/ trips / ${ id } `);

      return response.data;
    },

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["trips"],
      });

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

  const handleDeleteTrip = async (trip) => {
    if (!canDeleteTrips) {
      return;
    }

    if (!trip?._id) {
      return;
    }

    const result = await Swal.fire({
      icon: "warning",
      title: "حذف الرحلة؟",
      text: `هل أنت متأكد من حذف "${trip.name || "هذه الرحلة"}"؟`,
      showCancelButton: true,
      confirmButtonText: "نعم، حذف",
      cancelButtonText: "إلغاء",
      confirmButtonColor: "#dc2626",
      cancelButtonColor: "#6b7280",
      reverseButtons: true,
    });

    if (!result.isConfirmed) {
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

    navigate(`/ trips / ${ trip._id } `);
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

  const isSaving =
    createTripMutation.isPending ||
    updateTripMutation.isPending;

  // =====================================================
  // NO READ PERMISSION
  // =====================================================

  if (!canReadTrips) {
    return (
      <div
        dir="rtl"
        className="min-h-full bg-[#f7f8fa] p-5 sm:p-6"
      >
        <div className="flex min-h-[300px] items-center justify-center rounded-[24px] border border-red-100 bg-white p-6 shadow-sm">
          <div className="text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-red-500">
              <AlertCircle size={25} />
            </div>

            <p className="mt-4 text-sm font-bold text-red-600">
              ليس لديك صلاحية لعرض الرحلات
            </p>
          </div>
        </div>
      </div>
    );
  }

  // =====================================================
  // LOADING
  // =====================================================

  if (tripsLoading) {
    return (
      <div
        dir="rtl"
        className="flex min-h-full items-center justify-center bg-[#f7f8fa] p-6"
      >
        <div className="flex items-center gap-3 rounded-2xl bg-white px-6 py-4 text-sm font-bold text-gray-600 shadow-sm">
          <Loader2
            size={19}
            className="animate-spin text-[#D4A017]"
          />
          جاري تحميل الرحلات...
        </div>
      </div>
    );
  }

  // =====================================================
  // ERROR
  // =====================================================

  if (tripsError) {
    return (
      <div
        dir="rtl"
        className="min-h-full bg-[#f7f8fa] p-5 sm:p-6"
      >
        <div className="flex items-start gap-3 rounded-[20px] border border-red-100 bg-red-50 p-5 text-red-600">
          <AlertCircle size={20} className="mt-0.5 shrink-0" />

          <div>
            <p className="text-sm font-bold">
              حدث خطأ أثناء تحميل الرحلات
            </p>

            <p className="mt-1 text-xs text-red-400">
              {tripsErrorData?.response?.data?.message ||
                tripsErrorData?.message ||
                "فشل تحميل الرحلات"}
            </p>
          </div>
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

        {/* EDIT MODAL */}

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

        {/* ERROR */}

        {(createTripMutation.isError ||
          updateTripMutation.isError ||
          deleteTripMutation.isError) && (
          <div className="fixed bottom-5 left-5 z-[60] flex max-w-sm items-start gap-3 rounded-2xl border border-red-100 bg-white px-4 py-3 text-sm text-red-600 shadow-xl">
            <AlertCircle
              size={18}
              className="mt-0.5 shrink-0"
            />

            <span>
              {createTripMutation.error?.response?.data
                ?.message ||
                updateTripMutation.error?.response?.data
                  ?.message ||
                deleteTripMutation.error?.response?.data
                  ?.message ||
                "حدث خطأ ما"}
            </span>
          </div>
        )}
      </>
    );
  }

  // =====================================================
  // TRIPS PAGE
  // =====================================================

  return (
    <div
      dir="rtl"
      className="min-h-full bg-[#f7f8fa] px-4 py-5 sm:px-6 lg:px-8"
    >
      {/* HEADER */}

      <div className="mb-7">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#D4A017]/10 text-[#D4A017]">
              <Route size={21} />
            </div>

            <div>
              <h1 className="text-xl font-bold text-gray-900">
                الرحلات
              </h1>

              <p className="mt-1 text-xs text-gray-400">
                إدارة رحلاتك حسب السنة والشهر
              </p>
            </div>
          </div>

          {canCreateTrips && (
            <button
              type="button"
              onClick={handleAddTrip}
              className="flex items-center justify-center gap-2 rounded-xl bg-[#D4A017] px-5 py-3 text-xs font-bold text-white shadow-sm shadow-[#D4A017]/20 transition hover:bg-[#bd8e0d] hover:shadow-md active:scale-[0.98]"
            >
              <Plus size={17} />
              إضافة رحلة
            </button>
          )}
        </div>
      </div>

      {/* GLOBAL STATISTICS */}

      <section className="mb-8">
        <div className="mb-4 flex items-center gap-2">
          <div className="h-1.5 w-1.5 rounded-full bg-[#D4A017]" />

          <h2 className="text-sm font-bold text-gray-800">
            الإحصائيات
          </h2>
        </div>

        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {/* TOTAL TRIPS */}

          <div className="rounded-[20px] border border-gray-200 bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-medium text-gray-400">
                مجموع الرحلات
              </p>

              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#D4A017]/10 text-[#D4A017]">
                <Route size={17} />
              </div>
            </div>

            <div className="mt-3 flex items-baseline gap-1">
              <p className="text-2xl font-bold text-gray-900">
                {statistics.totalTrips}
              </p>

              <span className="text-[10px] font-medium text-gray-400">
                {getTripLabel(statistics.totalTrips)}
              </span>
            </div>
          </div>

          {/* WITHOUT PROGRAMS */}

          <div className="rounded-[20px] border border-gray-200 bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-medium text-gray-400">
                رحلات بدون برامج
              </p>

              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gray-50 text-gray-500">
                <CalendarDays size={17} />
              </div>
            </div>

            <div className="mt-3 flex items-baseline gap-1">
              <p className="text-2xl font-bold text-gray-900">
                {statistics.tripsWithoutPrograms}
              </p>

              <span className="text-[10px] font-medium text-gray-400">
                {getTripLabel(
                  statistics.tripsWithoutPrograms,
                )}
              </span>
            </div>
          </div>

          {/* WITH PROGRAMS */}

          <div className="rounded-[20px] border border-gray-200 bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-medium text-gray-400">
                رحلات ببرامج
              </p>

              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-green-50 text-green-600">
                <FileText size={17} />
              </div>
            </div>

            <div className="mt-3 flex items-baseline gap-1">
              <p className="text-2xl font-bold text-gray-900">
                {statistics.tripsWithPrograms}
              </p>

              <span className="text-[10px] font-medium text-gray-400">
                {getTripLabel(
                  statistics.tripsWithPrograms,
                )}
              </span>
            </div>
          </div>

          {/* TOTAL PROGRAMS */}

          <div className="rounded-[20px] border border-gray-200 bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-medium text-gray-400">
                مجموع البرامج
              </p>

              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                <FileText size={17} />
              </div>
            </div>

            <div className="mt-3 flex items-baseline gap-1">
              <p className="text-2xl font-bold text-gray-900">
                {statistics.totalPrograms}
              </p>

              <span className="text-[10px] font-medium text-gray-400">
                {getProgramLabel(statistics.totalPrograms)}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* YEARS */}

      <section className="rounded-[24px] border border-gray-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-5 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#D4A017]/10 text-[#D4A017]">
            <CalendarDays size={19} />
          </div>

          <div>
            <h2 className="text-base font-bold text-gray-900">
              السنوات
            </h2>

            <p className="mt-1 text-[11px] text-gray-400">
              اختر سنة لعرض الأشهر
            </p>
          </div>
        </div>

        {years.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-gray-200 bg-gray-50 p-10 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-white text-gray-300">
              <CalendarDays size={22} />
            </div>

            <p className="mt-3 text-xs text-gray-500">
              لا توجد رحلات بعد
            </p>

            {canCreateTrips && (
              <button
                type="button"
                onClick={handleAddTrip}
                className="mt-4 inline-flex items-center gap-2 text-xs font-bold text-[#D4A017] transition hover:text-[#bd8e0d]"
              >
                <Plus size={14} />
                أضف أول رحلة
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

      {/* MONTHS */}

      {selectedYear && (
        <section className="rounded-[24px] border border-gray-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="mb-5 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#D4A017]/10 text-[#D4A017]">
                <CalendarDays size={19} />
              </div>

              <div>
                <h2 className="text-base font-bold text-gray-900">
                  {selectedYear}
                </h2>

                <p className="mt-1 text-[11px] text-gray-400">
                  اختر شهرًا
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setSelectedYear(null);
                setSelectedMonth(null);
              }}
              className="flex items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-bold text-gray-500 transition hover:bg-gray-50 hover:text-gray-800"
            >
              <ChevronLeft size={15} />
              رجوع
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

      {/* TRIPS */}

      {selectedYear && selectedMonth && (
        <section className="rounded-[24px] border border-gray-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#D4A017]/10 text-[#D4A017]">
                <Route size={19} />
              </div>

              <div>
                <h2 className="text-base font-bold text-gray-900">
                  {months[selectedMonth - 1]} {selectedYear}
                </h2>

                <p className="mt-1 text-[11px] text-gray-400">
                  {selectedTrips.length}{" "}
                  {getTripLabel(selectedTrips.length)}
                </p>
              </div>
            </div>

            {canCreateTrips && (
              <button
                type="button"
                onClick={handleAddTrip}
                className="flex items-center justify-center gap-2 rounded-xl bg-[#D4A017] px-5 py-2.5 text-xs font-bold text-white shadow-sm shadow-[#D4A017]/20 transition hover:bg-[#bd8e0d] hover:shadow-md active:scale-[0.98]"
              >
                <Plus size={16} />
                إضافة رحلة
              </button>
            )}
          </div>

          {selectedTrips.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-gray-200 bg-gray-50 p-10 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-white text-gray-300">
                <Route size={22} />
              </div>

              <p className="mt-3 text-xs text-gray-500">
                لا توجد رحلات في{" "}
                {months[selectedMonth - 1]}.
              </p>

              {canCreateTrips && (
                <button
                  type="button"
                  onClick={handleAddTrip}
                  className="mt-4 inline-flex items-center gap-2 text-xs font-bold text-[#D4A017] transition hover:text-[#bd8e0d]"
                >
                  <Plus size={14} />
                  إضافة رحلة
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
                  onEdit={
                    canUpdateTrips
                      ? handleEditTrip
                      : undefined
                  }
                  onDelete={
                    canDeleteTrips
                      ? handleDeleteTrip
                      : undefined
                  }
                  canEdit={canUpdateTrips}
                  canDelete={canDeleteTrips}
                />
              ))}
            </div>
          )}
        </section>
      )}

      {/* TRIP MODAL */}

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

      {/* ERROR */}

      {(createTripMutation.isError ||
        updateTripMutation.isError ||
        deleteTripMutation.isError) && (
        <div className="fixed bottom-5 left-5 z-[60] flex max-w-sm items-start gap-3 rounded-2xl border border-red-100 bg-white px-4 py-3 text-sm text-red-600 shadow-xl">
          <AlertCircle
            size={18}
            className="mt-0.5 shrink-0"
          />

          <span>
            {createTripMutation.error?.response?.data?.message ||
              updateTripMutation.error?.response?.data?.message ||
              deleteTripMutation.error?.response?.data?.message ||
              "حدث خطأ ما"}
          </span>
        </div>
      )}
    </div>
  );
}