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
  Loader2,
  Plus,
  RefreshCw,
  Route,
  Plane,
} from "lucide-react";

import {
  swalConfirm,
  swalSuccess,
  swalError,
} from "../utils/swal";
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
// COMPONENT
// =====================================================

export default function Trips() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();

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
  // SELECTED TRIPS (SORTED BY NAME)
  // =====================================================

  const selectedTrips = useMemo(() => {
    if (!selectedYear || !selectedMonth) {
      return [];
    }

    return trips
      .filter((trip) => {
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
      })
      .sort((a, b) =>
        (a.name || "").localeCompare(
          b.name || "",
          "en",
          { numeric: true }
        )
      );
  }, [trips, selectedYear, selectedMonth]);

  // =====================================================
  // CREATE
  // =====================================================

  const createTripMutation = useMutation({
    mutationFn: async (data) => {
      const response = await api.post("/trips", data);
      return response.data;
    },

    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ["trips"],
      });

      setShowTripModal(false);
      setEditingTrip(null);

      await swalSuccess("تم إنشاء الرحلة بنجاح");
    },

    onError: (error) => {
      swalError(
        "تعذر إنشاء الرحلة",
        error?.response?.data?.message ||
        error?.message ||
        "حدث خطأ أثناء إنشاء الرحلة.",
      );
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

    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ["trips"],
      });

      setShowTripModal(false);
      setEditingTrip(null);

      await swalSuccess("تم تحديث الرحلة بنجاح");
    },

    onError: (error) => {
      swalError(
        "تعذر تحديث الرحلة",
        error?.response?.data?.message ||
        error?.message ||
        "حدث خطأ أثناء تحديث الرحلة.",
      );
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

    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ["trips"],
      });

      if (tripId) {
        navigate("/trips");
      }

      await swalSuccess("تم حذف الرحلة بنجاح");
    },

    onError: (error) => {
      swalError(
        "تعذر حذف الرحلة",
        error?.response?.data?.message ||
        error?.message ||
        "حدث خطأ أثناء حذف الرحلة.",
      );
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
    if (!canUpdateTrips || !trip) {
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
  // DELETE TRIP HANDLER
  // =====================================================

  const handleDeleteTrip = async (trip) => {
    if (!canDeleteTrips || !trip?._id) {
      return;
    }

    const result = await swalConfirm(
      "حذف الرحلة؟",
      `هل أنت متأكد من حذف "${trip.name || "هذه الرحلة"}"؟`,
    );

    if (!result.isConfirmed) {
      return;
    }

    deleteTripMutation.mutate(trip._id);
  };

  // =====================================================
  // VIEW DETAILS
  // =====================================================

  const handleViewTrip = (trip) => {
    if (!canReadTrips || !trip?._id) {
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

  const isSaving =
    createTripMutation.isPending ||
    updateTripMutation.isPending;

  // =====================================================
  // SHARED ERROR MESSAGE
  // =====================================================

  const mutationError =
    createTripMutation.error?.response?.data?.message ||
    updateTripMutation.error?.response?.data?.message ||
    deleteTripMutation.error?.response?.data?.message ||
    "حدث خطأ ما";

  // =====================================================
  // NO READ PERMISSION
  // =====================================================

  if (!canReadTrips) {
    return (
      <div
        dir="rtl"
        className="min-h-full bg-[#F5F7FA] p-4 sm:p-6 lg:p-8"
      >
        <div className="mx-auto flex min-h-[380px] max-w-5xl items-center justify-center rounded-[28px] border border-red-100 bg-white p-8 shadow-sm">
          <div className="text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-[22px] bg-red-50 text-red-500">
              <AlertCircle size={28} />
            </div>

            <h2 className="mt-5 text-lg font-bold text-gray-900">
              الوصول غير مسموح
            </h2>

            <p className="mt-2 text-sm text-gray-500">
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
        className="flex min-h-[60vh] items-center justify-center bg-[#F5F7FA] p-6"
      >
        <div className="flex flex-col items-center rounded-[28px] border border-gray-100 bg-white px-10 py-9 shadow-sm">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#D17146]/10">
            <Loader2
              size={26}
              className="animate-spin text-[#D17146]"
            />
          </div>

          <p className="mt-4 text-sm font-bold text-gray-800">
            جاري تحميل الرحلات...
          </p>

          <p className="mt-1 text-xs text-gray-400">
            يرجى الانتظار قليلاً
          </p>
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
        className="min-h-full bg-[#F5F7FA] p-4 sm:p-6 lg:p-8"
      >
        <div className="mx-auto flex max-w-5xl items-start gap-4 rounded-[24px] border border-red-100 bg-white p-6 shadow-sm">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-red-50 text-red-500">
            <AlertCircle size={23} />
          </div>

          <div>
            <h2 className="font-bold text-gray-900">
              حدث خطأ أثناء تحميل الرحلات
            </h2>

            <p className="mt-2 text-sm leading-6 text-gray-500">
              {tripsErrorData?.response?.data?.message ||
                tripsErrorData?.message ||
                "فشل تحميل الرحلات"}
            </p>

            <button
              type="button"
              onClick={() =>
                queryClient.invalidateQueries({
                  queryKey: ["trips"],
                })
              }
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#D17146]/10 px-4 py-2.5 text-xs font-bold text-[#B75B35] transition hover:bg-[#D17146]/15"
            >
              <RefreshCw size={15} />
              إعادة المحاولة
            </button>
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

        {(createTripMutation.isError ||
          updateTripMutation.isError ||
          deleteTripMutation.isError) && (
            <div
              dir="rtl"
              className="fixed bottom-5 left-5 z-[60] flex max-w-sm items-start gap-3 rounded-2xl border border-red-100 bg-white p-4 text-sm text-red-600 shadow-xl"
            >
              <AlertCircle
                size={19}
                className="mt-0.5 shrink-0"
              />

              <span>{mutationError}</span>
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
      className="min-h-full bg-[#F5F7FA] px-4 py-5 sm:px-6 sm:py-7 lg:px-8"
    >
      <div className="mx-auto max-w-[1600px] space-y-7">

        {/* HEADER */}

        <header className="relative isolate overflow-hidden rounded-[28px] bg-gradient-to-l from-[#245D87] via-[#2E72A8] to-[#4389B8] px-5 py-7 text-white shadow-lg shadow-[#2E72A8]/10 sm:px-8 sm:py-9">
          <div className="pointer-events-none absolute -left-12 -top-20 h-64 w-64 rounded-full border border-white/10" />

          <div className="pointer-events-none absolute -left-1 top-12 h-40 w-40 rounded-full bg-white/[0.04]" />

          <div className="pointer-events-none absolute bottom-0 right-1/3 h-32 w-32 rounded-full bg-white/[0.04] blur-2xl" />

          <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-[20px] border border-white/15 bg-white/10 shadow-inner backdrop-blur-sm sm:h-16 sm:w-16">
                <Plane size={29} strokeWidth={1.8} />
              </div>

              <div>
                <div className="mb-2 flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#F6C9A4]" />

                  <span className="text-[10px] font-bold tracking-[0.18em] text-white/70">
                    إدارة وتنظيم الرحلات
                  </span>
                </div>

                <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
                  الرحلات
                </h1>

                <p className="mt-2 max-w-md text-xs leading-6 text-white/75 sm:text-sm">
                  نظّم رحلاتك واستعرضها بسهولة حسب السنة والشهر.
                </p>
              </div>
            </div>

            {canCreateTrips && (
              <button
                type="button"
                onClick={handleAddTrip}
                className="group inline-flex min-h-12 items-center justify-center gap-2.5 self-stretch rounded-2xl bg-white px-5 py-3 text-sm font-bold text-[#245D87] shadow-sm transition duration-200 hover:-translate-y-0.5 hover:bg-[#FFF7F2] hover:shadow-lg active:translate-y-0 sm:self-auto"
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#D17146]/10 text-[#D17146] transition group-hover:bg-[#D17146] group-hover:text-white">
                  <Plus size={17} />
                </span>

                إضافة رحلة جديدة
              </button>
            )}
          </div>
        </header>

        {/* YEARS */}

        <section className="overflow-hidden rounded-[26px] border border-gray-200/80 bg-white p-5 shadow-sm sm:p-7">
          <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[16px] bg-[#2E72A8]/10 text-[#2E72A8]">
                <CalendarDays size={22} />
              </div>

              <div>
                <h2 className="text-base font-extrabold text-gray-900">
                  استكشف الرحلات
                </h2>

                <p className="mt-1.5 text-xs leading-5 text-gray-400">
                  اختر السنة أولاً، ثم الشهر لعرض الرحلات.
                </p>
              </div>
            </div>

            {selectedYear && (
              <div className="flex items-center gap-2 self-start rounded-xl bg-[#2E72A8]/5 px-3 py-2 text-xs font-bold text-[#2E72A8] sm:self-center">
                <CalendarDays size={14} />
                السنة المحددة: {selectedYear}
              </div>
            )}
          </div>

          {years.length === 0 ? (
            <div className="rounded-[22px] border border-dashed border-gray-200 bg-[#F8FAFC] px-5 py-12 text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-[22px] bg-white text-[#2E72A8] shadow-sm">
                <Plane size={28} />
              </div>

              <h3 className="mt-5 text-sm font-extrabold text-gray-800">
                لا توجد رحلات بعد
              </h3>

              <p className="mx-auto mt-2 max-w-sm text-xs leading-6 text-gray-400">
                ستظهر الرحلات هنا بعد إضافتها، ويمكنك تنظيمها حسب السنة والشهر.
              </p>

              {canCreateTrips && (
                <button
                  type="button"
                  onClick={handleAddTrip}
                  className="mt-5 inline-flex items-center justify-center gap-2 rounded-xl bg-[#D17146] px-5 py-3 text-xs font-bold text-white shadow-sm transition hover:bg-[#BA6038] active:scale-[0.98]"
                >
                  <Plus size={16} />
                  أضف أول رحلة
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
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
          <section className="overflow-hidden rounded-[26px] border border-gray-200/80 bg-white p-5 shadow-sm sm:p-7">
            <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[16px] bg-[#D17146]/10 text-[#D17146]">
                  <CalendarDays size={22} />
                </div>

                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-extrabold text-gray-900">
                      أشهر سنة {selectedYear}
                    </h2>

                    <span className="rounded-lg bg-[#D17146]/10 px-2 py-1 text-[10px] font-bold text-[#B75B35]">
                      {monthData.reduce(
                        (sum, item) => sum + item.tripCount,
                        0,
                      )}{" "}
                      رحلة
                    </span>
                  </div>

                  <p className="mt-1.5 text-xs leading-5 text-gray-400">
                    حدد الشهر الذي تريد استعراض رحلاته.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  setSelectedYear(null);
                  setSelectedMonth(null);
                }}
                className="inline-flex items-center justify-center gap-2 self-start rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-xs font-bold text-gray-600 transition hover:border-[#2E72A8]/30 hover:bg-[#2E72A8]/5 hover:text-[#2E72A8] sm:self-center"
              >
                <ChevronLeft size={16} />
                جميع السنوات
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {monthData.map((item) => (
                <MonthCard
                  key={item.month}
                  month={item.name}
                  tripCount={item.tripCount}
                  selected={selectedMonth === item.month}
                  onClick={() => setSelectedMonth(item.month)}
                />
              ))}
            </div>
          </section>
        )}

        {/* TRIPS */}

        {selectedYear && selectedMonth && (
          <section className="overflow-hidden rounded-[26px] border border-gray-200/80 bg-white p-5 shadow-sm sm:p-7">
            <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[16px] bg-[#2E72A8]/10 text-[#2E72A8]">
                  <Route size={22} />
                </div>

                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-extrabold text-gray-900">
                      رحلات {months[selectedMonth - 1]} {selectedYear}
                    </h2>

                    <span className="rounded-lg bg-[#2E72A8]/10 px-2 py-1 text-[10px] font-bold text-[#2E72A8]">
                      {selectedTrips.length} رحلة
                    </span>
                  </div>

                  <p className="mt-1.5 text-xs leading-5 text-gray-400">
                    جميع الرحلات المسجلة خلال هذا الشهر.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedMonth(null)}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-xs font-bold text-gray-600 transition hover:border-[#2E72A8]/30 hover:bg-[#2E72A8]/5 hover:text-[#2E72A8]"
                >
                  <ChevronLeft size={15} />
                  الأشهر
                </button>

                {canCreateTrips && (
                  <button
                    type="button"
                    onClick={handleAddTrip}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#D17146] px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#BA6038] active:scale-[0.98]"
                  >
                    <Plus size={16} />
                    إضافة رحلة
                  </button>
                )}
              </div>
            </div>

            {selectedTrips.length === 0 ? (
              <div className="rounded-[22px] border border-dashed border-gray-200 bg-[#F8FAFC] px-5 py-12 text-center">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-[22px] bg-white text-gray-400 shadow-sm">
                  <Route size={27} />
                </div>

                <h3 className="mt-5 text-sm font-extrabold text-gray-800">
                  لا توجد رحلات في هذا الشهر
                </h3>

                <p className="mt-2 text-xs leading-6 text-gray-400">
                  لم تتم إضافة أي رحلات خلال{" "}
                  {months[selectedMonth - 1]} {selectedYear}.
                </p>

                {canCreateTrips && (
                  <button
                    type="button"
                    onClick={handleAddTrip}
                    className="mt-5 inline-flex items-center justify-center gap-2 rounded-xl bg-[#D17146] px-5 py-3 text-xs font-bold text-white shadow-sm transition hover:bg-[#BA6038] active:scale-[0.98]"
                  >
                    <Plus size={16} />
                    إضافة أول رحلة
                  </button>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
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

        {/* MUTATION ERROR */}

        {(createTripMutation.isError ||
          updateTripMutation.isError ||
          deleteTripMutation.isError) && (
            <div
              dir="rtl"
              className="fixed bottom-5 left-5 z-[60] flex max-w-sm items-start gap-3 rounded-2xl border border-red-100 bg-white p-4 text-sm text-red-600 shadow-xl"
            >
              <AlertCircle
                size={19}
                className="mt-0.5 shrink-0"
              />

              <span>{mutationError}</span>
            </div>
          )}
      </div>
    </div>
  );
}