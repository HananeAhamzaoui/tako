
import { useMemo, useState } from "react";
import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";

import {
  AlertCircle,
  ArrowRight,
  CalendarDays,
  ChevronDown,
  ChevronUp,
  Eye,
  FileText,
  Loader2,
  Plus,
  X,
  Sparkles,
  Layers3,
  Image as ImageIcon,
} from "lucide-react";

import { swalConfirm } from "../utils/swal";

import ProgramCard from "../components/programs/ProgramCard";
import ProgramModal from "../components/programs/ProgramModal";

import api from "../api";
import TripSelect from "../components/TripSelect";

const MONTHS_AR = [
  "يناير",
  "فبراير",
  "مارس",
  "أبريل",
  "مايو",
  "يونيو",
  "يوليو",
  "أغسطس",
  "سبتمبر",
  "أكتوبر",
  "نوفمبر",
  "ديسمبر",
];

// =====================================================
// SECTION HEADING
// =====================================================

function SectionHeading({
  icon: Icon,
  eyebrow,
  title,
  description,
  action,
}) {
  return (
    <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 items-center gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#2E72A8]/10 text-[#2E72A8]">
          <Icon size={21} />
        </div>

        <div className="min-w-0">
          {eyebrow && (
            <p className="mb-1 text-[10px] font-bold tracking-wide text-gray-400">
              {eyebrow}
            </p>
          )}

          <h2 className="text-base font-extrabold text-gray-900">
            {title}
          </h2>

          {description && (
            <p className="mt-1 text-xs leading-5 text-gray-500">
              {description}
            </p>
          )}
        </div>
      </div>

      {action}
    </div>
  );
}

// =====================================================
// EMPTY STATE
// =====================================================

function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}) {
  return (
    <div className="flex min-h-[300px] flex-col items-center justify-center rounded-[26px] border border-dashed border-gray-200 bg-white px-6 py-10 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-[22px] bg-[#2E72A8]/[0.07] text-[#2E72A8]">
        <Icon size={27} strokeWidth={1.7} />
      </div>

      <h3 className="mt-5 text-base font-extrabold text-gray-800">
        {title}
      </h3>

      <p className="mt-2 max-w-sm text-xs leading-6 text-gray-400">
        {description}
      </p>

      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

// =====================================================
// COUNT BADGE
// =====================================================

function CountBadge({ children }) {
  return (
    <div className="inline-flex items-center gap-2 rounded-xl border border-gray-100 bg-gray-50 px-3 py-2 text-xs font-bold text-gray-600">
      <Layers3
        size={14}
        className="text-[#2E72A8]"
      />
      {children}
    </div>
  );
}

// =====================================================
// PROGRAMS PAGE
// =====================================================

export default function Programs() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  // =====================================================
  // USER + PERMISSIONS
  // =====================================================

  const user = (() => {
    try {
      return JSON.parse(
        localStorage.getItem("user") || "null"
      );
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
        : item?.key === key
    );

  const canReadTrips = hasPermission("trips.read");
  const canCreatePrograms = hasPermission("programs.create");
  const canUpdatePrograms = hasPermission("programs.update");
  const canDeletePrograms = hasPermission("programs.delete");

  // =====================================================
  // CURRENT DATE
  // =====================================================

  const now = new Date();

  const currentMonth = now.getMonth() + 1;
  const currentYear = now.getFullYear();

  // =====================================================
  // STATE
  // =====================================================

  const [selectedTripId, setSelectedTripId] =
    useState(null);

  const [showProgramModal, setShowProgramModal] =
    useState(false);

  const [editingProgram, setEditingProgram] =
    useState(null);

  const [previewImage, setPreviewImage] =
    useState(null);

  const [collapsedTrips, setCollapsedTrips] =
    useState({});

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

      return Array.isArray(response.data)
        ? response.data
        : [];
    },
  });

  // =====================================================
  // CURRENT MONTH TRIPS
  // =====================================================

  const currentMonthTrips = useMemo(() => {
    return [...trips]
      .filter((trip) => {
        if (!trip?.startDate) {
          return false;
        }

        const date = new Date(trip.startDate);

        if (Number.isNaN(date.getTime())) {
          return false;
        }

        return (
          date.getMonth() + 1 === currentMonth &&
          date.getFullYear() === currentYear
        );
      })
      .sort(
        (a, b) =>
          new Date(a.startDate).getTime() -
          new Date(b.startDate).getTime()
      );
  }, [trips, currentMonth, currentYear]);

  // =====================================================
  // GET CURRENT MONTH PROGRAMS
  // =====================================================

  const {
    data: groupedPrograms = [],
    isLoading: groupedProgramsLoading,
    isFetching: groupedProgramsFetching,
    isError: groupedProgramsError,
    error: groupedProgramsErrorData,
  } = useQuery({
    queryKey: [
      "programs",
      "current-month",
      currentYear,
      currentMonth,
      currentMonthTrips.map((trip) => trip._id),
    ],

    queryFn: async () => {
      const results = await Promise.all(
        currentMonthTrips.map(async (trip) => {
          const response = await api.get(
            `/programs/trip/${trip._id}`
          );

          return {
            trip,
            programs: Array.isArray(response.data)
              ? response.data
              : [],
          };
        })
      );

      return results;
    },

    enabled:
      !selectedTripId &&
      !tripsLoading &&
      currentMonthTrips.length > 0,
  });

  // =====================================================
  // GET SELECTED TRIP PROGRAMS
  // =====================================================

  const {
    data: selectedTripPrograms = [],
    isLoading: selectedTripProgramsLoading,
    isFetching: selectedTripProgramsFetching,
    isError: selectedTripProgramsError,
    error: selectedTripProgramsErrorData,
  } = useQuery({
    queryKey: ["programs", selectedTripId],

    queryFn: async () => {
      const response = await api.get(
        `/programs/trip/${selectedTripId}`
      );

      return Array.isArray(response.data)
        ? response.data
        : [];
    },

    enabled: !!selectedTripId,
  });

  // =====================================================
  // SELECTED TRIP DETAILS
  // =====================================================

  const selectedTrip = useMemo(() => {
    if (!selectedTripId) {
      return null;
    }

    return (
      trips.find(
        (trip) =>
          String(trip._id) === String(selectedTripId)
      ) || null
    );
  }, [trips, selectedTripId]);

  // =====================================================
  // TRIP CHANGE
  // =====================================================

  const handleTripChange = (id) => {
    setSelectedTripId(id);
    setShowProgramModal(false);
    setEditingProgram(null);
    setPreviewImage(null);
  };

  // =====================================================
  // BACK TO ALL PROGRAMS
  // =====================================================

  const handleBackToAllPrograms = () => {
    setSelectedTripId(null);
    setShowProgramModal(false);
    setEditingProgram(null);
    setPreviewImage(null);
  };

  // =====================================================
  // VIEW TRIP
  // =====================================================

  const handleViewTrip = () => {
    if (!selectedTripId) {
      return;
    }

    navigate(`/customers/${selectedTripId}`);
  };

  // =====================================================
  // COLLAPSE / EXPAND TRIP
  // =====================================================

  const toggleTrip = (tripId) => {
    setCollapsedTrips((previous) => ({
      ...previous,
      [tripId]: !previous[tripId],
    }));
  };

  // =====================================================
  // CREATE PROGRAM
  // =====================================================

  const createProgramMutation = useMutation({
    mutationFn: async (data) => {
      const response = await api.post("/programs", {
        tripId: data.tripId,
        number: data.number,
        name: data.name,
        type: data.type,
      });

      let program = response.data;

      // Upload only when a new image file exists.
      if (data.imageFile instanceof File) {
        const formData = new FormData();

        formData.append("file", data.imageFile);

        const imageResponse = await api.post(
          `/documents/program/${program._id}/file?tripId=${data.tripId}`,
          formData,
          {
            headers: {
              "Content-Type": "multipart/form-data",
            },
          }
        );

        program = imageResponse.data;
      }

      return program;
    },

    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ["programs", selectedTripId],
      });

      await queryClient.invalidateQueries({
        queryKey: ["programs", "current-month"],
      });

      setShowProgramModal(false);
      setEditingProgram(null);
    },

    onError: (error) => {
      console.error("CREATE PROGRAM ERROR:", error);
    },
  });

  // =====================================================
  // UPDATE PROGRAM
  // =====================================================
  //
  // Keep existing Cloudinary image unchanged.
  // Upload only when a new File is selected.
  //
  // =====================================================

  const updateProgramMutation = useMutation({
    mutationFn: async ({ id, data, tripId }) => {
      // Update only name and type.
      // Never send the existing image URL.
      const response = await api.put(
        `/programs/${id}`,
        {
          name: data.name,
          type: data.type,
        }
      );

      let updatedProgram = response.data;

      // Update program number for its trip.
      if (tripId && data.number) {
        await api.put(
          `/programs/${id}/number`,
          {
            tripId,
            number: data.number,
          }
        );
      }

      // Upload only a newly selected image.
      if (data.imageFile instanceof File) {
        const formData = new FormData();

        formData.append("file", data.imageFile);

        const imageResponse = await api.post(
          `/documents/program/${id}/file?tripId=${tripId}`,
          formData,
          {
            headers: {
              "Content-Type": "multipart/form-data",
            },
          }
        );

        updatedProgram = imageResponse.data;
      }

      return updatedProgram;
    },

    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ["programs", selectedTripId],
      });

      await queryClient.invalidateQueries({
        queryKey: ["programs", "current-month"],
      });

      setShowProgramModal(false);
      setEditingProgram(null);
    },

    onError: (error) => {
      console.error("UPDATE PROGRAM ERROR:", error);
    },
  });

  // =====================================================
  // DELETE PROGRAM
  // =====================================================

  const deleteProgramMutation = useMutation({
    mutationFn: async (id) => {
      const response = await api.delete(
        `/programs/${id}`
      );

      return response.data;
    },

    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ["programs", selectedTripId],
      });

      await queryClient.invalidateQueries({
        queryKey: ["programs", "current-month"],
      });
    },

    onError: (error) => {
      console.error("DELETE PROGRAM ERROR:", error);
    },
  });

  // =====================================================
  // ADD PROGRAM
  // =====================================================

  const handleAddProgram = () => {
    if (!selectedTripId) {
      return;
    }

    setEditingProgram(null);
    setShowProgramModal(true);
  };

  // =====================================================
  // EDIT PROGRAM
  // =====================================================

  const handleEditProgram = (
    program,
    tripId = selectedTripId
  ) => {
    if (!program || !tripId) {
      return;
    }

    setSelectedTripId(tripId);
    setEditingProgram(program);
    setShowProgramModal(true);
  };

  // =====================================================
  // DELETE PROGRAM
  // =====================================================

  const handleDeleteProgram = async (
    program,
    tripId = selectedTripId
  ) => {
    if (!program || !tripId) {
      return;
    }

    const result = await swalConfirm(
      "حذف البرنامج؟",
      `هل أنت متأكد من حذف "${program?.name || "هذا البرنامج"}"؟`
    );

    if (!result.isConfirmed) {
      return;
    }

    deleteProgramMutation.mutate(program._id);
  };

  // =====================================================
  // SUBMIT PROGRAM
  // =====================================================

  const handleSubmitProgram = async (data) => {
    if (!selectedTripId) {
      return;
    }

    if (editingProgram) {
      updateProgramMutation.mutate({
        id: editingProgram._id,
        tripId: selectedTripId,
        data: {
          name: data.name,
          type: data.type,
          number: data.number,
          imageFile: data.imageFile || null,
        },
      });

      return;
    }

    createProgramMutation.mutate({
      tripId: selectedTripId,
      name: data.name,
      type: data.type,
      number: data.number,
      imageFile: data.imageFile || null,
    });
  };

  // =====================================================
  // SAVING STATE
  // =====================================================

  const isSaving =
    createProgramMutation.isPending ||
    updateProgramMutation.isPending;

  // =====================================================
  // DISPLAYED PROGRAM COUNT
  // =====================================================

  const displayedProgramCount = selectedTripId
    ? selectedTripPrograms.length
    : groupedPrograms.reduce(
      (total, group) =>
        total + group.programs.length,
      0
    );

  // =====================================================
  // PAGE LOADING
  // =====================================================

  const pageLoading =
    tripsLoading ||
    (!selectedTripId && groupedProgramsLoading) ||
    (!!selectedTripId && selectedTripProgramsLoading);

  // =====================================================
  // PAGE ERROR
  // =====================================================

  const pageError =
    tripsError ||
    groupedProgramsError ||
    selectedTripProgramsError;

  const pageErrorData =
    tripsErrorData ||
    groupedProgramsErrorData ||
    selectedTripProgramsErrorData;

  // =====================================================
  // CURRENT MONTH LABEL
  // =====================================================

  const currentMonthLabel = `${MONTHS_AR[currentMonth - 1]
    } ${currentYear}`;

  // =====================================================
  // RENDER
  // =====================================================

  return (
    <div
      dir="rtl"
      className="min-h-full bg-[#F5F7FA] px-4 py-5 sm:px-6 lg:px-8"
    >
      <div className="mx-auto w-full max-w-[1600px]">
        {/* ============================================
            PAGE HEADER
        ============================================ */}

        <header className="relative mb-6 overflow-hidden rounded-[28px] bg-gradient-to-l from-[#245D87] via-[#2E72A8] to-[#4389B8] px-5 py-7 text-white shadow-lg shadow-[#245D87]/10 sm:px-8 sm:py-8">
          <div className="pointer-events-none absolute -left-12 -top-24 h-64 w-64 rounded-full bg-white/[0.06]" />

          <div className="pointer-events-none absolute -bottom-32 left-[35%] h-72 w-72 rounded-full border-[35px] border-white/[0.05]" />

          <div className="pointer-events-none absolute -right-12 -top-10 h-40 w-40 rounded-full bg-white/[0.05]" />

          <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-white/15 bg-white/10 shadow-inner backdrop-blur-sm">
                <FileText
                  size={27}
                  strokeWidth={1.8}
                />
              </div>

              <div>
                <div className="mb-2 flex items-center gap-2 text-[10px] font-bold tracking-[0.15em] text-white/70">
                  <Sparkles size={13} />
                  إدارة الرحلات
                </div>

                <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
                  البرامج
                </h1>

                <p className="mt-2 max-w-xl text-xs leading-6 text-white/75 sm:text-sm">
                  نظّم برامج الرحلات، وتابع الأنشطة والخدمات المرتبطة بكل رحلة من مكان واحد.
                </p>
              </div>
            </div>

            {selectedTripId && canCreatePrograms && (
              <button
                type="button"
                onClick={handleAddProgram}
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-2xl bg-white px-5 py-3 text-xs font-extrabold text-[#245D87] shadow-sm transition hover:bg-orange-50 active:scale-[0.98]"
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#D17146]/10 text-[#D17146]">
                  <Plus size={16} />
                </span>
                إضافة برنامج
              </button>
            )}
          </div>

          <div className="relative mt-7 grid grid-cols-2 gap-3 sm:max-w-lg">
            <div className="rounded-2xl border border-white/10 bg-white/[0.09] px-4 py-3 backdrop-blur-sm">
              <div className="flex items-center gap-2 text-white/70">
                <CalendarDays size={15} />

                <span className="text-[10px] font-semibold">
                  الفترة الحالية
                </span>
              </div>

              <p className="mt-2 text-sm font-extrabold">
                {currentMonthLabel}
              </p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/[0.09] px-4 py-3 backdrop-blur-sm">
              <div className="flex items-center gap-2 text-white/70">
                <Layers3 size={15} />

                <span className="text-[10px] font-semibold">
                  إجمالي البرامج المعروضة
                </span>
              </div>

              <p className="mt-2 text-sm font-extrabold">
                {displayedProgramCount} برنامج
              </p>
            </div>
          </div>
        </header>

        {/* ============================================
            TRIP SELECTOR
        ============================================ */}

        {canReadTrips && (
          <section className="mb-6 rounded-[26px] border border-gray-200/80 bg-white p-4 shadow-sm sm:p-5">
            <SectionHeading
              icon={CalendarDays}
              eyebrow="اختيار الرحلة"
              title="تصفّح برامج الرحلات"
              description="اختر رحلة لعرض برامجها أو إدارتها."
            />

            <div className="rounded-2xl border border-gray-100 bg-[#F8FAFC] p-3 sm:p-4">
              <TripSelect
                setTripId={handleTripChange}
              />
            </div>
          </section>
        )}

        {/* ============================================
            SELECTED TRIP
        ============================================ */}

        {selectedTrip && (
          <section className="mb-6 rounded-[26px] border border-gray-200/80 bg-white p-5 shadow-sm sm:p-6">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex min-w-0 items-center gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#2E72A8]/10 text-[#2E72A8]">
                  <CalendarDays size={22} />
                </div>

                <div className="min-w-0">
                  <p className="text-[10px] font-bold tracking-wide text-gray-400">
                    الرحلة المحددة
                  </p>

                  <h2
                    dir="ltr"
                    className="mt-1 truncate text-left text-lg font-extrabold text-gray-900"
                  >
                    {selectedTrip.name ||
                      selectedTrip.title ||
                      "الرحلة"}
                  </h2>

                  <p className="mt-1 text-xs text-gray-500">
                    البرامج والأنشطة المرتبطة بهذه الرحلة
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <CountBadge>
                  {selectedTripPrograms.length} برنامج
                </CountBadge>

                {/* BACK TO ALL PROGRAMS */}

                <button
                  type="button"
                  onClick={handleBackToAllPrograms}
                  className="inline-flex items-center gap-2 rounded-xl border border-[#D17146]/20 bg-[#D17146]/10 px-4 py-2.5 text-xs font-extrabold text-[#D17146] transition hover:bg-[#D17146] hover:text-white active:scale-[0.98]"
                >
                  <ArrowRight size={16} />
                  العودة إلى جميع البرامج
                </button>

                {/* VIEW TRIP */}

                <button
                  type="button"
                  onClick={handleViewTrip}
                  className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-xs font-bold text-gray-700 transition hover:border-[#2E72A8]/30 hover:bg-[#2E72A8]/5 hover:text-[#2E72A8]"
                >
                  <Eye size={15} />
                  عرض الرحلة
                </button>
              </div>
            </div>
          </section>
        )}

        {/* ============================================
            CURRENT MONTH SUMMARY
        ============================================ */}

        {!selectedTripId && (
          <section className="mb-6 flex flex-col gap-4 rounded-[26px] border border-gray-200/80 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#D17146]/10 text-[#D17146]">
                <CalendarDays size={22} />
              </div>

              <div>
                <p className="text-[10px] font-bold tracking-wide text-gray-400">
                  البرامج حسب الشهر
                </p>

                <h2 className="mt-1 text-lg font-extrabold text-gray-900">
                  {currentMonthLabel}
                </h2>

                <p className="mt-1 text-xs text-gray-500">
                  برامج الرحلات المجدولة خلال الشهر الحالي
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 self-start rounded-2xl bg-[#F8FAFC] px-4 py-3 sm:self-auto">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#2E72A8]/10 text-[#2E72A8]">
                <Layers3 size={19} />
              </div>

              <div>
                <p className="text-[10px] font-semibold text-gray-400">
                  البرامج المعروضة
                </p>

                <p className="mt-1 text-sm font-extrabold text-gray-900">
                  {displayedProgramCount} برنامج
                </p>
              </div>
            </div>
          </section>
        )}

        {/* ============================================
            ERROR
        ============================================ */}

        {pageError && (
          <div className="mb-6 flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-red-700">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-100">
              <AlertCircle size={20} />
            </div>

            <div>
              <p className="text-sm font-extrabold">
                حدث خطأ أثناء تحميل البرامج
              </p>

              <p className="mt-1 text-xs leading-5 text-red-500">
                {pageErrorData?.message ||
                  "يرجى المحاولة مرة أخرى"}
              </p>
            </div>
          </div>
        )}

        {/* ============================================
            LOADING
        ============================================ */}

        {pageLoading && (
          <div className="flex min-h-[320px] items-center justify-center rounded-[26px] border border-gray-200/80 bg-white shadow-sm">
            <div className="flex flex-col items-center gap-4 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#2E72A8]/10">
                <Loader2
                  size={26}
                  className="animate-spin text-[#2E72A8]"
                />
              </div>

              <div>
                <p className="text-sm font-extrabold text-gray-800">
                  جاري تحميل البرامج
                </p>

                <p className="mt-1 text-xs text-gray-400">
                  يرجى الانتظار قليلاً...
                </p>
              </div>
            </div>
          </div>
        )}

        {/* ============================================
            SELECTED TRIP PROGRAMS
        ============================================ */}

        {!pageLoading && selectedTripId && (
          <>
            {selectedTripPrograms.length === 0 ? (
              <EmptyState
                icon={FileText}
                title="لا توجد برامج لهذه الرحلة"
                description="لم تتم إضافة أي برنامج إلى هذه الرحلة بعد. يمكنك البدء بإضافة البرنامج الأول."
                action={
                  canCreatePrograms && (
                    <button
                      type="button"
                      onClick={handleAddProgram}
                      className="inline-flex items-center gap-2 rounded-xl bg-[#2E72A8] px-5 py-3 text-xs font-extrabold text-white shadow-sm transition hover:bg-[#245D87] active:scale-[0.98]"
                    >
                      <Plus size={16} />
                      إضافة برنامج
                    </button>
                  )
                }
              />
            ) : (
              <section className="rounded-[26px] border border-gray-200/80 bg-white p-4 shadow-sm sm:p-6">
                <SectionHeading
                  icon={FileText}
                  eyebrow="محتوى الرحلة"
                  title="برامج الرحلة"
                  description="جميع البرامج المضافة إلى الرحلة المحددة."
                  action={
                    <CountBadge>
                      {selectedTripPrograms.length} برنامج
                    </CountBadge>
                  }
                />

                <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
                  {selectedTripPrograms.map((program) => (
                    <ProgramCard
                      key={program._id}
                      program={program}
                      canManage={
                        canUpdatePrograms ||
                        canDeletePrograms
                      }
                      onEdit={
                        canUpdatePrograms
                          ? () =>
                            handleEditProgram(
                              program,
                              selectedTripId
                            )
                          : undefined
                      }
                      onDelete={
                        canDeletePrograms
                          ? () =>
                            handleDeleteProgram(
                              program,
                              selectedTripId
                            )
                          : undefined
                      }
                      onPreview={(image) =>
                        setPreviewImage(image)
                      }
                    />
                  ))}
                </div>
              </section>
            )}
          </>
        )}

        {/* ============================================
            GROUPED CURRENT MONTH
        ============================================ */}

        {!pageLoading &&
          !selectedTripId &&
          groupedPrograms.length > 0 && (
            <div className="space-y-5">
              {groupedPrograms.map((group) => {
                const tripId = group.trip._id;

                const isCollapsed =
                  !!collapsedTrips[tripId];

                return (
                  <section
                    key={tripId}
                    className="overflow-hidden rounded-[26px] border border-gray-200/80 bg-white shadow-sm transition-shadow hover:shadow-md"
                  >
                    {/* TRIP HEADER */}

                    <div className="relative overflow-hidden border-b border-gray-100 bg-gradient-to-l from-[#F8FAFC] via-white to-[#2E72A8]/[0.04] px-5 py-5 sm:px-6">
                      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex min-w-0 items-center gap-4">
                          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#2E72A8]/10 text-[#2E72A8]">
                            <CalendarDays size={22} />
                          </div>

                          <div className="min-w-0">
                            <p className="mb-1 text-[10px] font-bold tracking-wide text-gray-400">
                              برنامج الرحلة
                            </p>

                            <h2
                              dir="ltr"
                              className="truncate text-left text-base font-extrabold text-gray-900"
                            >
                              {group.trip.name ||
                                group.trip.title ||
                                "الرحلة"}
                            </h2>

                            <div className="mt-2 flex flex-wrap items-center gap-2">
                              <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#2E72A8]/[0.07] px-2.5 py-1 text-[10px] font-bold text-[#2E72A8]">
                                <Layers3 size={12} />
                                {group.programs.length} برنامج
                              </span>

                              {group.trip.startDate && (
                                <span className="inline-flex items-center gap-1.5 rounded-lg bg-gray-100 px-2.5 py-1 text-[10px] font-semibold text-gray-500">
                                  <CalendarDays size={12} />

                                  {new Date(
                                    group.trip.startDate
                                  ).toLocaleDateString("ar", {
                                    day: "numeric",
                                    month: "short",
                                    year: "numeric",
                                  })}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            toggleTrip(tripId)
                          }
                          className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-3 text-xs font-bold text-gray-600 transition hover:border-[#2E72A8]/30 hover:bg-[#2E72A8]/5 hover:text-[#2E72A8]"
                          title={
                            isCollapsed
                              ? "فتح"
                              : "طي"
                          }
                          aria-expanded={!isCollapsed}
                        >
                          {isCollapsed ? (
                            <>
                              عرض البرامج
                              <ChevronDown size={17} />
                            </>
                          ) : (
                            <>
                              إخفاء البرامج
                              <ChevronUp size={17} />
                            </>
                          )}
                        </button>
                      </div>
                    </div>

                    {/* TRIP PROGRAMS */}

                    {!isCollapsed && (
                      <div className="p-4 sm:p-6">
                        {group.programs.length === 0 ? (
                          <div className="flex flex-col items-center rounded-2xl border border-dashed border-gray-200 bg-[#F8FAFC] px-5 py-10 text-center">
                            <FileText
                              size={25}
                              className="text-gray-300"
                            />

                            <p className="mt-3 text-sm font-bold text-gray-600">
                              لا توجد برامج لهذه الرحلة
                            </p>

                            <p className="mt-1 text-xs text-gray-400">
                              لم تتم إضافة برامج إلى هذه الرحلة بعد.
                            </p>
                          </div>
                        ) : (
                          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
                            {group.programs.map(
                              (program) => (
                                <ProgramCard
                                  key={program._id}
                                  program={program}
                                  canManage={
                                    canUpdatePrograms ||
                                    canDeletePrograms
                                  }
                                  onEdit={
                                    canUpdatePrograms
                                      ? () =>
                                        handleEditProgram(
                                          program,
                                          tripId
                                        )
                                      : undefined
                                  }
                                  onDelete={
                                    canDeletePrograms
                                      ? () =>
                                        handleDeleteProgram(
                                          program,
                                          tripId
                                        )
                                      : undefined
                                  }
                                  onPreview={(image) =>
                                    setPreviewImage(
                                      image
                                    )
                                  }
                                />
                              )
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </section>
                );
              })}
            </div>
          )}

        {/* ============================================
            NO CURRENT MONTH TRIPS
        ============================================ */}

        {!pageLoading &&
          !selectedTripId &&
          groupedPrograms.length === 0 &&
          !pageError && (
            <EmptyState
              icon={CalendarDays}
              title="لا توجد رحلات هذا الشهر"
              description="لا توجد رحلات متاحة لعرض البرامج خلال الشهر الحالي. ستظهر هنا البرامج بمجرد توفر رحلات ضمن هذه الفترة."
            />
          )}

        {/* ============================================
            IMAGE PREVIEW
        ============================================ */}

        {previewImage && (
          <div
            dir="rtl"
            className="fixed inset-0 z-[70] flex items-center justify-center bg-[#101820]/90 p-4 backdrop-blur-md"
            onClick={() =>
              setPreviewImage(null)
            }
          >
            <div className="absolute inset-x-0 top-0 flex items-center justify-between border-b border-white/10 px-5 py-4 sm:px-8">
              <div className="flex items-center gap-2 text-white">
                <ImageIcon size={18} />

                <span className="text-sm font-bold">
                  معاينة صورة البرنامج
                </span>
              </div>

              <button
                type="button"
                onClick={() =>
                  setPreviewImage(null)
                }
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-white transition hover:bg-white/20"
                aria-label="إغلاق المعاينة"
              >
                <X size={20} />
              </button>
            </div>

            <img
              src={previewImage}
              alt="معاينة البرنامج"
              className="max-h-[82vh] max-w-[95vw] rounded-2xl object-contain shadow-2xl"
              onClick={(e) =>
                e.stopPropagation()
              }
            />
          </div>
        )}

        {/* ============================================
            PROGRAM MODAL
        ============================================ */}

        <ProgramModal
          isOpen={showProgramModal}
          onClose={() => {
            if (isSaving) {
              return;
            }

            setShowProgramModal(false);
            setEditingProgram(null);
          }}
          onSubmit={handleSubmitProgram}
          program={editingProgram}
          existingPrograms={selectedTripPrograms}
          isSaving={isSaving}
        />
      </div>
    </div>
  );
}
