import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";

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

  const canCreatePrograms = hasPermission("programs.create");
  const canUpdatePrograms = hasPermission("programs.update");
  const canDeletePrograms = hasPermission("programs.delete");

  // =====================================================
  // CURRENT MONTH / YEAR
  // =====================================================

  const now = new Date();

  const currentMonth = now.getMonth() + 1;

  const currentYear = now.getFullYear();

  // =====================================================
  // SELECTED TRIP
  // =====================================================

  const [selectedTripId, setSelectedTripId] = useState(null);

  // =====================================================
  // MODAL
  // =====================================================

  const [showProgramModal, setShowProgramModal] = useState(false);

  const [editingProgram, setEditingProgram] = useState(null);

  // =====================================================
  // IMAGE PREVIEW
  // =====================================================

  const [previewImage, setPreviewImage] = useState(null);

  // =====================================================
  // TRIPS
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
      .sort((a, b) => {
        return (
          new Date(a.startDate).getTime() - new Date(b.startDate).getTime()
        );
      });
  }, [trips, currentMonth, currentYear]);

  // =====================================================
  // CURRENT MONTH PROGRAMS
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
          const response = await api.get(`/programs/trip/${trip._id}`);

          return {
            trip,
            programs: Array.isArray(response.data) ? response.data : [],
          };
        }),
      );

      return results;
    },

    enabled: !selectedTripId && !tripsLoading && currentMonthTrips.length > 0,
  });

  // =====================================================
  // SELECTED TRIP PROGRAMS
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
      const response = await api.get(`/programs/trip/${selectedTripId}`);

      return Array.isArray(response.data) ? response.data : [];
    },

    enabled: !!selectedTripId,
  });

  // =====================================================
  // SELECTED TRIP
  // =====================================================

  const selectedTrip = useMemo(() => {
    if (!selectedTripId) {
      return null;
    }

    return (
      trips.find((trip) => String(trip._id) === String(selectedTripId)) || null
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
  // OPEN CUSTOMERS
  // =====================================================

  const handleViewTrip = () => {
    if (!selectedTripId) {
      return;
    }

    navigate(`/customers/${selectedTripId}`);
  };

  // =====================================================
  // CREATE
  // =====================================================

  const createProgramMutation = useMutation({
    mutationFn: async (data) => {
      // ===============================================
      // CREATE PROGRAM
      // ===============================================

      const response = await api.post("/programs", {
        tripId: data.tripId,
        number: data.number,
        name: data.name,
        type: data.type,
      });

      const program = response.data;

      // ===============================================
      // UPLOAD IMAGE
      // ===============================================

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

  // =====================================================
  // UPDATE
  // =====================================================

  const updateProgramMutation = useMutation({
    mutationFn: async ({ id, data }) => {
      // ===============================================
      // UPDATE PROGRAM
      // ===============================================

      const response = await api.put(`/programs/${id}`, {
        name: data.name,
        type: data.type,
      });

      let updatedProgram = response.data;

      // ===============================================
      // UPDATE NUMBER
      // ===============================================

      if (selectedTripId && data.number) {
        await api.put(`/programs/${id}/number`, {
          tripId: selectedTripId,
          number: data.number,
        });
      }

      // ===============================================
      // UPLOAD NEW IMAGE
      // ===============================================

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

  // =====================================================
  // DELETE
  // =====================================================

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

  // =====================================================
  // ADD
  // =====================================================

  const handleAddProgram = () => {
    if (!selectedTripId) {
      return;
    }

    setEditingProgram(null);
    setShowProgramModal(true);
  };

  // =====================================================
  // EDIT
  // =====================================================

  const handleEditProgram = (program) => {
    if (!selectedTripId) {
      return;
    }

    setEditingProgram(program);
    setShowProgramModal(true);
  };

  // =====================================================
  // DELETE
  // =====================================================

  const handleDeleteProgram = (program) => {
    if (!selectedTripId) {
      return;
    }

    const confirmed = window.confirm(
      `هل أنت متأكد من حذف "${program?.name || "هذا البرنامج"}"؟`,
    );

    if (!confirmed) {
      return;
    }

    deleteProgramMutation.mutate(program._id);
  };

  // =====================================================
  // SUBMIT
  // =====================================================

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

  // =====================================================
  // SAVING
  // =====================================================

  const isSaving =
    createProgramMutation.isPending || updateProgramMutation.isPending;

  // =====================================================
  // COUNT
  // =====================================================

  const displayedProgramCount = selectedTripId
    ? selectedTripPrograms.length
    : groupedPrograms.reduce(
        (total, group) => total + group.programs.length,
        0,
      );

  // =====================================================
  // LOADING
  // =====================================================

  const pageLoading =
    tripsLoading ||
    (!selectedTripId && groupedProgramsLoading) ||
    (!!selectedTripId && selectedTripProgramsLoading);

  // =====================================================
  // ERROR
  // =====================================================

  const pageError =
    tripsError || groupedProgramsError || selectedTripProgramsError;

  const pageErrorData =
    tripsErrorData || groupedProgramsErrorData || selectedTripProgramsErrorData;

  // =====================================================
  // CURRENT MONTH LABEL
  // =====================================================

  const currentMonthLabel = `${MONTHS_AR[currentMonth - 1]} ${currentYear}`;

  // =====================================================
  // UI
  // =====================================================

  return (
    <div
      dir="rtl"
      className="min-h-full bg-[#f7f8fa] px-4 py-5 sm:px-6 lg:px-8"
    >
      {/* HEADER */}

      <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gray-900 text-xl text-white shadow-sm">
            📋
          </div>

          <div>
            <h1 className="text-xl font-bold text-gray-900">البرامج</h1>

            <p className="mt-0.5 text-xs text-gray-500">
              إدارة برامج الرحلات والأسعار
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* TRIP SELECT */}

          {canReadTrips && <TripSelect setTripId={handleTripChange} />}

          {/* ADD PROGRAM */}

          {selectedTripId && canCreatePrograms && (
            <button
              type="button"
              onClick={handleAddProgram}
              className="rounded-xl bg-[#D4A017] px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:opacity-90"
            >
              + إضافة برنامج
            </button>
          )}
        </div>
      </div>

      {/* CURRENT MONTH */}

      {!selectedTripId && (
        <div className="mb-5 rounded-2xl border border-gray-200 bg-white px-5 py-4 shadow-sm">
          <p className="text-[10px] font-semibold text-[#D4A017]">
            الرحلات الحالية
          </p>

          <h2 className="mt-0.5 text-base font-bold text-gray-900">
            {currentMonthLabel}
          </h2>

          <p className="mt-1 text-xs text-gray-400">
            برامج الرحلات الموجودة خلال هذا الشهر
          </p>
        </div>
      )}

      {/* SELECTED TRIP */}

      {selectedTripId && selectedTrip && (
        <div className="mb-5 rounded-2xl border border-gray-200 bg-white px-5 py-4 shadow-sm">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-[10px] font-semibold text-[#D4A017]">
                الرحلة المحددة
              </p>

              <h2 className="mt-0.5 text-base font-bold text-gray-900">
                {selectedTrip.name || "رحلة بدون اسم"}
              </h2>

              {selectedTrip.startDate && (
                <p className="mt-1 text-[10px] text-gray-400">
                  {new Date(selectedTrip.startDate).toLocaleDateString("ar-MA")}
                </p>
              )}
            </div>

            {/* VIEW TRIP */}

            <button
              type="button"
              onClick={handleViewTrip}
              className="self-start rounded-xl bg-gray-900 px-4 py-2 text-[10px] font-semibold text-white shadow-sm transition hover:bg-gray-800"
            >
              عرض الرحلة
            </button>
          </div>
        </div>
      )}

      {/* LOADING */}

      {pageLoading && (
        <div className="rounded-3xl border border-gray-200 bg-white p-16 text-center shadow-sm">
          <div className="mx-auto mb-4 h-8 w-8 animate-spin rounded-full border-2 border-gray-200 border-t-gray-900" />

          <p className="text-xs text-gray-500">جاري تحميل البرامج...</p>
        </div>
      )}

      {/* ERROR */}

      {!pageLoading && pageError && (
        <div className="rounded-2xl bg-red-50 px-4 py-4 text-xs text-red-600">
          {pageErrorData?.response?.data?.message ||
            pageErrorData?.message ||
            "فشل تحميل البرامج"}
        </div>
      )}

      {/* NO CURRENT MONTH TRIPS */}

      {!pageLoading &&
        !pageError &&
        !selectedTripId &&
        currentMonthTrips.length === 0 && (
          <div className="rounded-3xl border border-dashed border-gray-300 bg-white p-16 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-gray-100 text-3xl">
              📅
            </div>

            <h2 className="mt-5 text-sm font-bold text-gray-700">
              لا توجد رحلات هذا الشهر
            </h2>

            <p className="mx-auto mt-2 max-w-md text-xs leading-6 text-gray-400">
              لا توجد رحلات خلال {currentMonthLabel}.
            </p>
          </div>
        )}

      {/* COUNT */}

      {!pageLoading && !pageError && displayedProgramCount > 0 && (
        <div className="mb-5 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-gray-900">
              {selectedTripId ? "برامج الرحلة" : "برامج هذا الشهر"}
            </h2>

            <p className="mt-1 text-xs text-gray-500">
              {displayedProgramCount}{" "}
              {displayedProgramCount === 1 ? "برنامج" : "برامج"}
            </p>
          </div>

          {(groupedProgramsFetching || selectedTripProgramsFetching) && (
            <span className="text-[10px] text-gray-400">جاري التحديث...</span>
          )}
        </div>
      )}

      {/* SELECTED TRIP PROGRAMS */}

      {!pageLoading &&
        !pageError &&
        selectedTripId &&
        selectedTripPrograms.length > 0 && (
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
            {selectedTripPrograms.map((program) => (
              <ProgramCard
                key={program._id}
                program={program}
                canManage={canUpdatePrograms || canDeletePrograms}
                onEdit={canUpdatePrograms ? handleEditProgram : undefined}
                onDelete={canDeletePrograms ? handleDeleteProgram : undefined}
                onPreview={(image) => setPreviewImage(image)}
              />
            ))}
          </div>
        )}

      {/* SELECTED TRIP EMPTY */}

      {!pageLoading &&
        !pageError &&
        selectedTripId &&
        selectedTripPrograms.length === 0 && (
          <div className="rounded-3xl border border-dashed border-gray-300 bg-white p-16 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-gray-100 text-3xl">
              📋
            </div>

            <h3 className="mt-5 text-sm font-bold text-gray-700">
              لا توجد برامج لهذه الرحلة
            </h3>

            <p className="mt-2 text-xs text-gray-400">
              أضف أول برنامج لهذه الرحلة.
            </p>

            {canCreatePrograms && (
              <button
                type="button"
                onClick={handleAddProgram}
                className="mt-5 rounded-xl bg-gray-900 px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-gray-800"
              >
                + إضافة برنامج
              </button>
            )}
          </div>
        )}

      {/* DEFAULT CURRENT MONTH */}

      {!pageLoading &&
        !pageError &&
        !selectedTripId &&
        groupedPrograms.length > 0 && (
          <div className="space-y-8">
            {groupedPrograms.map((group) => {
              const trip = group.trip;

              return (
                <section key={trip._id}>
                  <div className="mb-4 flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <h2 className="truncate text-base font-bold text-gray-900">
                        {trip.name || "رحلة بدون اسم"}
                      </h2>

                      <div className="mt-1 flex items-center gap-2">
                        {trip.startDate && (
                          <span className="rounded-lg bg-gray-100 px-2 py-1 text-[10px] font-medium text-gray-500">
                            {new Date(trip.startDate).toLocaleDateString(
                              "ar-MA",
                            )}
                          </span>
                        )}

                        <span className="text-[10px] text-gray-400">
                          {group.programs.length}{" "}
                          {group.programs.length === 1 ? "برنامج" : "برامج"}
                        </span>
                      </div>
                    </div>

                    {/* VIEW PROGRAMS */}

                    <button
                      type="button"
                      onClick={() => handleTripChange(trip._id)}
                      className="shrink-0 rounded-xl border border-gray-200 bg-white px-3 py-2 text-[10px] font-semibold text-gray-600 shadow-sm transition hover:bg-gray-50"
                    >
                      عرض برامج الرحلة
                    </button>
                  </div>

                  <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
                    {group.programs.map((program) => (
                      <ProgramCard
                        key={program._id}
                        program={program}
                        canManage={canUpdatePrograms || canDeletePrograms}
                        onEdit={
                          canUpdatePrograms ? handleEditProgram : undefined
                        }
                        onDelete={
                          canDeletePrograms ? handleDeleteProgram : undefined
                        }
                        onPreview={(image) => setPreviewImage(image)}
                      />
                    ))}
                  </div>
                </section>
              );
            })}
          </div>
        )}

      {/* CURRENT MONTH TRIPS WITHOUT PROGRAMS */}

      {!pageLoading &&
        !pageError &&
        !selectedTripId &&
        currentMonthTrips.length > 0 &&
        groupedPrograms.length < currentMonthTrips.length && (
          <section className="mt-8">
            <h2 className="mb-4 text-base font-bold text-gray-900">
              رحلات بدون برامج
            </h2>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
              {currentMonthTrips
                .filter(
                  (trip) =>
                    !groupedPrograms.some(
                      (group) => String(group.trip._id) === String(trip._id),
                    ),
                )
                .map((trip) => (
                  <div
                    key={trip._id}
                    className="flex items-center justify-between rounded-2xl border border-gray-200 bg-white p-4 shadow-sm"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-gray-800">
                        {trip.name || "رحلة بدون اسم"}
                      </p>

                      {trip.startDate && (
                        <p className="mt-1 text-[10px] text-gray-400">
                          {new Date(trip.startDate).toLocaleDateString("ar-MA")}
                        </p>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => handleTripChange(trip._id)}
                      className="shrink-0 rounded-lg bg-gray-900 px-3 py-2 text-[10px] font-semibold text-white hover:bg-gray-800"
                    >
                      عرض
                    </button>
                  </div>
                ))}
            </div>
          </section>
        )}

      {/* NO PROGRAMS THIS MONTH */}

      {!pageLoading &&
        !pageError &&
        !selectedTripId &&
        currentMonthTrips.length > 0 &&
        groupedPrograms.length === 0 && (
          <div className="rounded-3xl border border-dashed border-gray-300 bg-white p-16 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-gray-100 text-3xl">
              📋
            </div>

            <h3 className="mt-5 text-sm font-bold text-gray-700">
              لا توجد برامج هذا الشهر
            </h3>

            <p className="mt-2 text-xs text-gray-400">
              رحلات هذا الشهر لا تحتوي على برامج حتى الآن.
            </p>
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

      {/* IMAGE PREVIEW */}

      {previewImage && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/80 p-4"
          onClick={() => setPreviewImage(null)}
        >
          <button
            type="button"
            onClick={() => setPreviewImage(null)}
            className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-xl text-white transition hover:bg-white/20"
          >
            ×
          </button>

          <img
            src={previewImage}
            alt="برنامج"
            onClick={(e) => e.stopPropagation()}
            className="max-h-[92vh] max-w-full rounded-2xl object-contain shadow-2xl"
          />
        </div>
      )}

      {/* MUTATION ERROR */}

      {(createProgramMutation.isError ||
        updateProgramMutation.isError ||
        deleteProgramMutation.isError) && (
        <div className="fixed bottom-5 left-5 z-[80] max-w-sm rounded-xl bg-red-50 px-4 py-3 text-xs text-red-600 shadow-xl">
          {createProgramMutation.error?.response?.data?.message ||
            updateProgramMutation.error?.response?.data?.message ||
            deleteProgramMutation.error?.response?.data?.message ||
            "حدث خطأ ما"}
        </div>
      )}
    </div>
  );
}
