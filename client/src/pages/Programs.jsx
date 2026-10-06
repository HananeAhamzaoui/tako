import { useMemo, useState } from "react";
import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";

import {
  AlertCircle,
  CalendarDays,
  ChevronDown,
  ChevronUp,
  Eye,
  FileText,
  Loader2,
  Plus,
  X,
} from "lucide-react";

import Swal from "sweetalert2";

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

export default function Programs() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const user = (() => {
    try {
      return JSON.parse(
        localStorage.getItem("user") || "null",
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
        : item?.key === key,
    );

  const canReadTrips = hasPermission("trips.read");
  const canCreatePrograms = hasPermission("programs.create");
  const canUpdatePrograms = hasPermission("programs.update");
  const canDeletePrograms = hasPermission("programs.delete");

  const now = new Date();
  const currentMonth = now.getMonth() + 1;
  const currentYear = now.getFullYear();

  const [selectedTripId, setSelectedTripId] = useState(null);
  const [showProgramModal, setShowProgramModal] =
    useState(false);
  const [editingProgram, setEditingProgram] = useState(null);
  const [previewImage, setPreviewImage] = useState(null);

  const [collapsedTrips, setCollapsedTrips] = useState({});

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
      .sort((a, b) => {
        return (
          new Date(a.startDate).getTime() -
          new Date(b.startDate).getTime()
        );
      });
  }, [trips, currentMonth, currentYear]);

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
            `/programs/trip/${trip._id}`,
          );

          return {
            trip,
            programs: Array.isArray(response.data)
              ? response.data
              : [],
          };
        }),
      );

      return results;
    },
    enabled:
      !selectedTripId &&
      !tripsLoading &&
      currentMonthTrips.length > 0,
  });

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
        `/programs/trip/${selectedTripId}`,
      );

      return Array.isArray(response.data)
        ? response.data
        : [];
    },
    enabled: !!selectedTripId,
  });

  const selectedTrip = useMemo(() => {
    if (!selectedTripId) {
      return null;
    }

    return (
      trips.find(
        (trip) =>
          String(trip._id) === String(selectedTripId),
      ) || null
    );
  }, [trips, selectedTripId]);

  const handleTripChange = (id) => {
    setSelectedTripId(id);
    setShowProgramModal(false);
    setEditingProgram(null);
    setPreviewImage(null);
  };

  const handleViewTrip = () => {
    if (!selectedTripId) {
      return;
    }

    navigate(`/customers/${selectedTripId}`);
  };

  const toggleTrip = (tripId) => {
    setCollapsedTrips((previous) => ({
      ...previous,
      [tripId]: !previous[tripId],
    }));
  };

  const createProgramMutation = useMutation({
    mutationFn: async (data) => {
      const response = await api.post("/programs", {
        tripId: data.tripId,
        number: data.number,
        name: data.name,
        type: data.type,
      });

      const program = response.data;

      if (data.imageFile) {
        const formData = new FormData();

        formData.append("file", data.imageFile);

        await api.post(
          `/documents/program/${program._id}/file?tripId=${data.tripId}`,
          formData,
          {
            headers: {
              "Content-Type": "multipart/form-data",
            },
          },
        );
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
  });

  const updateProgramMutation = useMutation({
    mutationFn: async ({ id, data }) => {
      const response = await api.put(`/programs/${id}`, {
        name: data.name,
        type: data.type,
      });

      let updatedProgram = response.data;

      if (selectedTripId && data.number) {
        await api.put(`/programs/${id}/number`, {
          tripId: selectedTripId,
          number: data.number,
        });
      }

      if (data.imageFile) {
        const formData = new FormData();

        formData.append("file", data.imageFile);

        const imageResponse = await api.post(
          `/documents/program/${id}/file?tripId=${selectedTripId}`,
          formData,
          {
            headers: {
              "Content-Type": "multipart/form-data",
            },
          },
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
  });

  const deleteProgramMutation = useMutation({
    mutationFn: async (id) => {
      const response = await api.delete(`/programs/${id}`);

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
  });

  const handleAddProgram = () => {
    if (!selectedTripId) {
      return;
    }

    setEditingProgram(null);
    setShowProgramModal(true);
  };

  const handleEditProgram = (program) => {
    if (!selectedTripId) {
      return;
    }

    setEditingProgram(program);
    setShowProgramModal(true);
  };

  const handleDeleteProgram = async (program) => {
    if (!selectedTripId) {
      return;
    }

    const result = await Swal.fire({
      icon: "warning",
      title: "حذف البرنامج؟",
      text: `هل أنت متأكد من حذف "${program?.name || "هذا البرنامج"}"؟`,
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

    deleteProgramMutation.mutate(program._id);
  };

  const handleSubmitProgram = async (data) => {
    if (!selectedTripId) {
      return;
    }

    if (editingProgram) {
      updateProgramMutation.mutate({
        id: editingProgram._id,
        data,
      });

      return;
    }

    createProgramMutation.mutate({
      ...data,
      tripId: selectedTripId,
    });
  };

  const isSaving =
    createProgramMutation.isPending ||
    updateProgramMutation.isPending;

  const displayedProgramCount = selectedTripId
    ? selectedTripPrograms.length
    : groupedPrograms.reduce(
      (total, group) => total + group.programs.length,
      0,
    );

  const pageLoading =
    tripsLoading ||
    (!selectedTripId && groupedProgramsLoading) ||
    (!!selectedTripId && selectedTripProgramsLoading);

  const pageError =
    tripsError ||
    groupedProgramsError ||
    selectedTripProgramsError;

  const pageErrorData =
    tripsErrorData ||
    groupedProgramsErrorData ||
    selectedTripProgramsErrorData;

  const currentMonthLabel = `${MONTHS_AR[currentMonth - 1]} ${currentYear}`;

  return (
    <div
      dir="rtl"
      className="min-h-full bg-[#f7f8fa] px-4 py-5 sm:px-6 lg:px-8"
    >
      {/* HEADER */}

      <div className="mb-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#D4A017]/10 text-[#D4A017]">
                <FileText size={21} />
              </div>

              <div>
                <h1 className="text-xl font-bold text-gray-900">
                  البرامج
                </h1>

                <p className="mt-1 text-xs text-gray-400">
                  إدارة برامج الرحلات
                </p>
              </div>
            </div>
          </div>

          {selectedTripId && canCreatePrograms && (
            <button
              type="button"
              onClick={handleAddProgram}
              className="flex items-center justify-center gap-2 rounded-xl bg-[#D4A017] px-5 py-3 text-xs font-bold text-white shadow-sm shadow-[#D4A017]/20 transition hover:bg-[#bd8e0d] hover:shadow-md active:scale-[0.98]"
            >
              <Plus size={16} />
              إضافة برنامج
            </button>
          )}
        </div>
      </div>

      {/* TRIP SELECT */}

      {canReadTrips && (
        <div className="mb-6">
          <TripSelect setTripId={handleTripChange} />
        </div>
      )}

      {/* SELECTED TRIP */}

      {selectedTrip && (
        <div className="mb-6 flex flex-col gap-4 rounded-[24px] border border-gray-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gray-50 text-gray-500">
              <CalendarDays size={19} />
            </div>

            <div>
              <p className="text-[10px] font-bold text-gray-400">
                الرحلة المحددة
              </p>

              <h2 className="mt-1 text-sm font-bold text-gray-900">
                {selectedTrip.name ||
                  selectedTrip.title ||
                  "الرحلة"}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="rounded-xl bg-gray-50 px-4 py-2 text-xs font-bold text-gray-600">
              {selectedTripPrograms.length} برنامج
            </div>

            <button
              type="button"
              onClick={handleViewTrip}
              className="flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2 text-xs font-bold text-gray-700 transition hover:bg-gray-50"
            >
              <Eye size={14} />
              عرض الرحلة
            </button>
          </div>
        </div>
      )}

      {/* MONTH */}

      {!selectedTripId && (
        <div className="mb-6 flex items-center justify-between rounded-[24px] border border-gray-200 bg-white px-5 py-4 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#D4A017]/10 text-[#D4A017]">
              <CalendarDays size={18} />
            </div>

            <div>
              <p className="text-[10px] font-bold text-gray-400">
                الرحلات الحالية
              </p>

              <p className="mt-0.5 text-sm font-bold text-gray-900">
                {currentMonthLabel}
              </p>
            </div>
          </div>

          <div className="rounded-xl bg-gray-50 px-3 py-2 text-xs font-bold text-gray-600">
            {displayedProgramCount} برنامج
          </div>
        </div>
      )}

      {/* ERROR */}

      {pageError && (
        <div className="mb-6 flex items-center gap-3 rounded-2xl border border-red-100 bg-red-50 p-4 text-red-600">
          <AlertCircle size={19} />

          <div>
            <p className="text-xs font-bold">
              حدث خطأ أثناء تحميل البرامج
            </p>

            <p className="mt-1 text-[10px] text-red-400">
              {pageErrorData?.message ||
                "يرجى المحاولة مرة أخرى"}
            </p>
          </div>
        </div>
      )}

      {/* LOADING */}

      {pageLoading && (
        <div className="flex min-h-[300px] items-center justify-center">
          <div className="flex items-center gap-3 rounded-2xl bg-white px-6 py-4 text-sm font-bold text-gray-600 shadow-sm">
            <Loader2
              size={19}
              className="animate-spin text-[#D4A017]"
            />
            جاري تحميل البرامج...
          </div>
        </div>
      )}

      {/* SELECTED TRIP PROGRAMS */}

      {!pageLoading && selectedTripId && (
        <>
          {selectedTripPrograms.length === 0 ? (
            <div className="flex min-h-[300px] flex-col items-center justify-center rounded-[24px] border border-dashed border-gray-200 bg-white px-6 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gray-50 text-gray-300">
                <FileText size={25} />
              </div>

              <h3 className="mt-4 text-sm font-bold text-gray-800">
                لا توجد برامج
              </h3>

              <p className="mt-1 text-xs text-gray-400">
                لم تتم إضافة أي برنامج إلى هذه الرحلة بعد
              </p>

              {canCreatePrograms && (
                <button
                  type="button"
                  onClick={handleAddProgram}
                  className="mt-5 flex items-center gap-2 rounded-xl bg-[#D4A017] px-5 py-2.5 text-xs font-bold text-white transition hover:bg-[#bd8e0d]"
                >
                  <Plus size={15} />
                  إضافة برنامج
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
              {selectedTripPrograms.map((program) => (
                <ProgramCard
                  key={program._id}
                  program={program}
                  canManage={
                    canUpdatePrograms || canDeletePrograms
                  }
                  onEdit={
                    canUpdatePrograms
                      ? handleEditProgram
                      : undefined
                  }
                  onDelete={
                    canDeletePrograms
                      ? handleDeleteProgram
                      : undefined
                  }
                  onPreview={(image) =>
                    setPreviewImage(image)
                  }
                />
              ))}
            </div>
          )}
        </>
      )}

      {/* GROUPED CURRENT MONTH */}

      {!pageLoading &&
        !selectedTripId &&
        groupedPrograms.length > 0 && (
          <div className="space-y-5">
            {groupedPrograms.map((group) => {
              const tripId = group.trip._id;
              const isCollapsed = !!collapsedTrips[tripId];

              return (
                <section
                  key={tripId}
                  className="overflow-hidden rounded-[24px] border border-gray-200 bg-white shadow-sm"
                >
                  {/* TRIP HEADER */}

                  <div className="flex items-center justify-between gap-4 border-b border-gray-100 bg-gray-50/70 px-5 py-4">
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#D4A017]/10 text-[#D4A017]">
                        <CalendarDays size={18} />
                      </div>

                      <div className="min-w-0">
                        <h2 className="truncate text-sm font-bold text-gray-900">
                          {group.trip.name ||
                            group.trip.title ||
                            "الرحلة"}
                        </h2>

                        <p className="mt-1 text-[10px] font-medium text-gray-400">
                          {group.programs.length} برنامج
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => toggleTrip(tripId)}
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-gray-200 bg-white text-gray-500 transition hover:border-[#D4A017]/30 hover:bg-[#D4A017]/5 hover:text-[#D4A017]"
                      title={isCollapsed ? "فتح" : "طي"}
                    >
                      {isCollapsed ? (
                        <ChevronDown size={18} />
                      ) : (
                        <ChevronUp size={18} />
                      )}
                    </button>
                  </div>

                  {/* TRIP PROGRAMS */}

                  {!isCollapsed && (
                    <div className="p-5">
                      {group.programs.length === 0 ? (
                        <div className="rounded-2xl border border-dashed border-gray-200 bg-gray-50 p-8 text-center text-xs text-gray-400">
                          لا توجد برامج لهذه الرحلة
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
                          {group.programs.map((program) => (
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
                                    )
                                  : undefined
                              }
                              onDelete={
                                canDeletePrograms
                                  ? () =>
                                    handleDeleteProgram(
                                      program,
                                    )
                                  : undefined
                              }
                              onPreview={(image) =>
                                setPreviewImage(image)
                              }
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </section>
              );
            })}
          </div>
        )}

      {/* NO CURRENT MONTH TRIPS */}

      {!pageLoading &&
        !selectedTripId &&
        groupedPrograms.length === 0 &&
        !pageError && (
          <div className="flex min-h-[300px] flex-col items-center justify-center rounded-[24px] border border-dashed border-gray-200 bg-white px-6 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gray-50 text-gray-300">
              <CalendarDays size={25} />
            </div>

            <h3 className="mt-4 text-sm font-bold text-gray-800">
              لا توجد رحلات هذا الشهر
            </h3>

            <p className="mt-1 text-xs text-gray-400">
              لا توجد رحلات متاحة لعرض البرامج حالياً
            </p>
          </div>
        )}

      {/* IMAGE PREVIEW */}

      {previewImage && (
        <div
          dir="rtl"
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onClick={() => setPreviewImage(null)}
        >
          <button
            type="button"
            onClick={() => setPreviewImage(null)}
            className="absolute right-5 top-5 flex h-11 w-11 items-center justify-center rounded-xl bg-white/10 text-white transition hover:bg-white/20"
          >
            <X size={20} />
          </button>

          <img
            src={previewImage}
            alt="معاينة البرنامج"
            className="max-h-[90vh] max-w-[95vw] rounded-2xl object-contain shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}

      {/* PROGRAM MODAL */}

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
  );
}