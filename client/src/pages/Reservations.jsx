
import { useEffect, useMemo, useState } from "react";

import {
  Building2,
  BedDouble,
  Users,
  Plus,
  Loader2,
  Search,
  Hotel,
  AlertCircle,
  X,
} from "lucide-react";

import {
  swalSuccess,
  swalError,
  swalWarning,
  swalInfo,
  swalConfirm,
} from "../utils/swal";

import api from "../api";
import ReservationModal from "../components/reservations/ReservationModal";
import HotelReservationTable from "../components/reservations/HotelReservationTable";
import TripSelect from "../components/TripSelect";
import HotelModal from "../components/customers/HotelModal";

// =====================================================
// BRAND COLORS
// =====================================================

const ORANGE = "#D17146";
const BLUE = "#2E72A8";

// =====================================================
// COMPONENT
// =====================================================

export default function Reservations() {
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

  const canReadReservations = hasPermission("reservations.read");
  const canCreateReservations = hasPermission("reservations.create");
  const canUpdateReservations = hasPermission("reservations.update");
  const canDeleteReservations = hasPermission("reservations.delete");
  const canReadTrips = hasPermission("trips.read");
  const canCreateHotels = hasPermission("hotels.create");

  // =====================================================
  // STATE
  // =====================================================

  const [tripId, setTripId] = useState(null);
  const [reservations, setReservations] = useState([]);
  const [hotels, setHotels] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loadingHotels, setLoadingHotels] = useState(false);
  const [openModal, setOpenModal] = useState(false);
  const [editingReservation, setEditingReservation] = useState(null);
  const [hotelModal, setHotelModal] = useState(false);
  const [search, setSearch] = useState("");
  const [openHotels, setOpenHotels] = useState({});

  // =====================================================
  // HELPERS
  // =====================================================

  const getHotelFromItem = (item) => item?.hotel || item || null;

  const getHotelId = (item) => {
    const hotel = getHotelFromItem(item);
    return hotel?._id || null;
  };

  const getReservationHotelId = (reservation) =>
    reservation?.hotel?._id ||
    reservation?.hotelId?._id ||
    reservation?.hotelId ||
    null;

  // =====================================================
  // LOAD RESERVATIONS
  // =====================================================

  const loadReservations = async () => {
    if (!canReadReservations) {
      setReservations([]);
      return;
    }

    if (!tripId) {
      setReservations([]);
      return;
    }

    try {
      setLoading(true);

      const response = await api.get(
        `/reservations/trip/${tripId}`,
      );

      const data = Array.isArray(response.data)
        ? response.data
        : [];

      setReservations(data);
    } catch (error) {
      console.error(
        "LOAD RESERVATIONS ERROR:",
        error.response?.data || error.message,
      );

      setReservations([]);

      await swalError(
        "خطأ",
        error.response?.data?.message ||
        "تعذر تحميل الحجوزات.",
      );
    } finally {
      setLoading(false);
    }
  };

  // =====================================================
  // LOAD HOTELS
  // =====================================================

  const loadHotels = async () => {
    if (!tripId) {
      setHotels([]);
      setOpenHotels({});
      return;
    }

    try {
      setLoadingHotels(true);

      const response = await api.get(
        `/hotels/trip/${tripId}`,
      );

      const data = Array.isArray(response.data)
        ? response.data
        : [];

      setHotels(data);

      // Show all hotels in selected trip
      const openState = {};

      data.forEach((item) => {
        const hotelId = getHotelId(item);

        if (hotelId) {
          openState[String(hotelId)] = true;
        }
      });

      setOpenHotels(openState);
    } catch (error) {
      console.error(
        "LOAD TRIP HOTELS ERROR:",
        error.response?.data || error.message,
      );

      setHotels([]);
      setOpenHotels({});

      await swalError(
        "خطأ",
        error.response?.data?.message ||
        "تعذر تحميل فنادق الرحلة.",
      );
    } finally {
      setLoadingHotels(false);
    }
  };

  // =====================================================
  // TRIP CHANGE
  // =====================================================

  useEffect(() => {
    setReservations([]);
    setHotels([]);
    setSearch("");
    setOpenHotels({});
    setHotelModal(false);
    setOpenModal(false);
    setEditingReservation(null);

    if (!tripId) {
      return;
    }

    loadReservations();
    loadHotels();
  }, [tripId, canReadReservations]);

  // =====================================================
  // UPDATE RESERVATION CUSTOMERS LOCALLY
  // =====================================================

  const handleReservationCustomersChange = (
    reservationId,
    customers,
  ) => {
    if (!reservationId) {
      return;
    }

    setReservations((previous) =>
      previous.map((reservation) => {
        if (
          String(reservation?._id) !==
          String(reservationId)
        ) {
          return reservation;
        }

        return {
          ...reservation,
          customers,
          occupancy: customers.length,
        };
      }),
    );
  };

  // =====================================================
  // HOTEL GROUPS
  // =====================================================

  const allHotelGroups = useMemo(() => {
    const map = new Map();

    // Add every hotel belonging to the selected trip.
    hotels.forEach((hotelData) => {
      const hotel = getHotelFromItem(hotelData);

      if (!hotel?._id) {
        return;
      }

      const id = String(hotel._id);

      if (!map.has(id)) {
        map.set(id, {
          hotel,
          tripHotelData: hotelData,
          reservations: [],
        });
      }
    });

    // Add reservations whose hotel isn't present in the hotel list.
    reservations.forEach((reservation) => {
      const hotel =
        reservation?.hotel ||
        (typeof reservation?.hotelId === "object"
          ? reservation.hotelId
          : null);

      const hotelId = getReservationHotelId(reservation);

      if (!hotelId) {
        return;
      }

      const id = String(hotelId);

      if (!map.has(id)) {
        map.set(id, {
          hotel: hotel || {
            _id: hotelId,
            name: "فندق غير معروف",
            city: "",
            type: "",
            note: "",
          },
          tripHotelData: null,
          reservations: [],
        });
      }
    });

    // Attach reservations to their correct hotel.
    reservations.forEach((reservation) => {
      const hotelId = getReservationHotelId(reservation);

      if (!hotelId) {
        return;
      }

      const group = map.get(String(hotelId));

      if (group) {
        group.reservations.push(reservation);
      }
    });

    return Array.from(map.values()).sort((a, b) => {
      const reservationsA = a?.reservations?.length || 0;
      const reservationsB = b?.reservations?.length || 0;

      if (reservationsA !== reservationsB) {
        return reservationsB - reservationsA;
      }

      const nameA = String(a?.hotel?.name || "").trim();
      const nameB = String(b?.hotel?.name || "").trim();

      return nameA.localeCompare(nameB, "ar");
    });
  }, [hotels, reservations]);

  // =====================================================
  // SEARCH
  // =====================================================

  const hotelGroups = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) {
      return allHotelGroups;
    }

    return allHotelGroups
      .map((group) => {
        const hotel = group.hotel;
        const hotelReservations = group.reservations;

        const hotelText = [
          hotel?.name,
          hotel?.city,
          hotel?.type,
          hotel?.note,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();

        const hotelMatches = hotelText.includes(query);

        const matchingReservations =
          hotelReservations.filter((reservation) => {
            const room = reservation?.room || {};

            const customerText = (
              reservation?.customers || []
            )
              .map((customer) =>
                [
                  customer?.firstName,
                  customer?.lastName,
                  customer?.firstNameFr,
                  customer?.lastNameFr,
                  customer?.firstNameAr,
                  customer?.lastNameAr,
                  customer?.firstNameArabic,
                  customer?.lastNameArabic,
                  customer?.arFirstName,
                  customer?.arLastName,
                  customer?.frFirstName,
                  customer?.frLastName,
                ]
                  .filter(Boolean)
                  .join(" "),
              )
              .join(" ");

            const reservationText = [
              room?.number,
              room?.type,
              room?.capacity,
              room?.note,
              reservation?.number,
              reservation?.type,
              reservation?.capacity,
              reservation?.note,
              customerText,
            ]
              .filter(Boolean)
              .join(" ")
              .toLowerCase();

            return reservationText.includes(query);
          });

        return {
          ...group,
          reservations: hotelMatches
            ? hotelReservations
            : matchingReservations,
          hotelMatches,
        };
      })
      .filter(
        (group) =>
          group.hotelMatches ||
          group.reservations.length > 0,
      );
  }, [allHotelGroups, search]);

  // =====================================================
  // STATISTICS
  // =====================================================

  const totalHotels = allHotelGroups.length;
  const totalReservations = reservations.length;

  const totalCapacity = reservations.reduce(
    (sum, reservation) => {
      const capacity = Number(
        reservation?.room?.capacity ??
        reservation?.capacity ??
        0,
      );

      return sum + capacity;
    },
    0,
  );

  const totalOccupancy = reservations.reduce(
    (sum, reservation) => {
      const occupancy = Number(
        reservation?.occupancy ??
        reservation?.customers?.length ??
        0,
      );

      return sum + occupancy;
    },
    0,
  );

  const totalRemaining = reservations.reduce(
    (sum, reservation) => {
      const capacity = Number(
        reservation?.room?.capacity ??
        reservation?.capacity ??
        0,
      );

      const occupancy = Number(
        reservation?.occupancy ??
        reservation?.customers?.length ??
        0,
      );

      return sum + Math.max(capacity - occupancy, 0);
    },
    0,
  );

  // =====================================================
  // ADD HOTEL
  // =====================================================

  const openHotelModal = async () => {
    if (!canCreateHotels) {
      return;
    }

    if (!tripId) {
      await swalInfo(
        "اختر رحلة أولاً",
        "يجب تحديد الرحلة قبل إضافة فندق.",
      );

      return;
    }

    setHotelModal(true);
  };

  // =====================================================
  // CREATE RESERVATION
  // =====================================================

  const handleCreateReservation = async (hotel = null) => {
    if (!canCreateReservations) {
      return;
    }

    if (!tripId) {
      await swalWarning(
        "اختر رحلة",
        "يجب اختيار رحلة أولاً.",
      );

      return;
    }

    if (hotel?._id) {
      setEditingReservation({
        hotelId: hotel._id,
      });
    } else {
      setEditingReservation(null);
    }

    setOpenModal(true);
  };

  // =====================================================
  // EDIT RESERVATION
  // =====================================================

  const handleEditReservation = (reservation) => {
    if (
      !canUpdateReservations ||
      !reservation?._id
    ) {
      return;
    }

    setEditingReservation(reservation);
    setOpenModal(true);
  };

  // =====================================================
  // DELETE RESERVATION
  // =====================================================

  const handleDeleteReservation = async (reservation) => {
    if (
      !canDeleteReservations ||
      !reservation?._id
    ) {
      return;
    }

    const customerCount = Number(
      reservation?.occupancy ??
      reservation?.customers?.length ??
      0,
    );

    if (customerCount > 0) {
      await swalWarning(
        "لا يمكن حذف الحجز",
        "هذا الحجز يحتوي على معتمرين. قم بإزالة جميع المعتمرين أولاً، ثم احذف الحجز.",
      );

      return;
    }

    const roomNumber =
      reservation?.room?.number ??
      reservation?.number ??
      "";

    const result = await swalConfirm(
      "حذف الحجز؟",
      `سيتم حذف الغرفة رقم ${roomNumber} من الحجوزات الفعلية.`,
    );

    if (!result.isConfirmed) {
      return;
    }

    try {
      await api.delete(
        `/reservations/${reservation._id}`,
      );

      setReservations((previous) =>
        previous.filter(
          (item) =>
            String(item._id) !==
            String(reservation._id),
        ),
      );

      await swalSuccess("تم الحذف");
    } catch (error) {
      console.error(
        "DELETE RESERVATION ERROR:",
        error.response?.data || error.message,
      );

      await swalError(
        "فشل الحذف",
        error.response?.data?.message ||
        "حدث خطأ أثناء حذف الحجز.",
      );
    }
  };

  // =====================================================
  // MODAL
  // =====================================================

  const closeModal = () => {
    setOpenModal(false);
    setEditingReservation(null);
  };

  // =====================================================
  // HOTEL TOGGLE
  // =====================================================

  const toggleHotel = (hotelId) => {
    if (!hotelId) {
      return;
    }

    const id = String(hotelId);

    setOpenHotels((previous) => ({
      ...previous,
      [id]: !previous[id],
    }));
  };

  // =====================================================
  // REFRESH
  // =====================================================

  const refreshReservations = async () => {
    await Promise.all([
      loadReservations(),
      loadHotels(),
    ]);
  };

  // =====================================================
  // HOTEL ADDED
  // =====================================================

  const handleHotelAdded = async () => {
    await loadHotels();
  };

  // =====================================================
  // NO PERMISSION
  // =====================================================

  if (!canReadReservations) {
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
              ليس لديك الصلاحية اللازمة لعرض الحجوزات.
            </p>
          </div>
        </div>
      </div>
    );
  }

  // =====================================================
  // UI
  // =====================================================

  return (
    <div
      dir="rtl"
      className="min-h-full bg-[#F5F7FA] px-4 py-5 sm:px-6 sm:py-7 lg:px-8"
    >
      <div className="mx-auto max-w-[1600px] space-y-6">

        {/* HEADER */}

        <header className="relative isolate overflow-hidden rounded-[28px] bg-gradient-to-l from-[#245D87] via-[#2E72A8] to-[#4389B8] px-5 py-7 text-white shadow-lg shadow-[#2E72A8]/10 sm:px-8 sm:py-9">
          <div className="pointer-events-none absolute -left-12 -top-20 h-64 w-64 rounded-full border border-white/10" />

          <div className="pointer-events-none absolute -left-1 top-12 h-40 w-40 rounded-full bg-white/[0.04]" />

          <div className="pointer-events-none absolute bottom-0 right-1/3 h-32 w-32 rounded-full bg-white/[0.04] blur-2xl" />

          <div className="relative flex flex-col gap-6 xl:flex-row xl:items-center xl:justify-between">
            <div className="flex items-center gap-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-[20px] border border-white/15 bg-white/10 shadow-inner backdrop-blur-sm sm:h-16 sm:w-16">
                <Hotel size={29} strokeWidth={1.8} />
              </div>

              <div>
                <div className="mb-2 flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#F6C9A4]" />

                  <span className="text-[10px] font-bold tracking-[0.18em] text-white/70">
                    إدارة وتنظيم الإقامة
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
                    الحجوزات الفعلية
                  </h1>

                  {tripId && (
                    <span className="rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[10px] font-bold text-white/90">
                      رحلة محددة
                    </span>
                  )}
                </div>

                <p className="mt-2 max-w-xl text-xs leading-6 text-white/75 sm:text-sm">
                  إدارة الفنادق والغرف المحجوزة للمعتمرين،
                  ومتابعة السعة والأماكن المتبقية بكل سهولة.
                </p>
              </div>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row">
              {canCreateHotels && (
                <button
                  type="button"
                  onClick={openHotelModal}
                  className="group inline-flex min-h-12 items-center justify-center gap-2.5 rounded-2xl bg-white px-5 py-3 text-sm font-bold text-[#245D87] shadow-sm transition duration-200 hover:-translate-y-0.5 hover:bg-[#FFF7F2] hover:shadow-lg active:translate-y-0"
                >
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#D17146]/10 text-[#D17146] transition group-hover:bg-[#D17146] group-hover:text-white">
                    <Plus size={17} />
                  </span>

                  إضافة فندق
                </button>
              )}

              {canCreateReservations && (
                <button
                  type="button"
                  onClick={() => handleCreateReservation()}
                  className="inline-flex min-h-12 items-center justify-center gap-2.5 rounded-2xl bg-[#D17146] px-5 py-3 text-sm font-bold text-white shadow-sm transition duration-200 hover:-translate-y-0.5 hover:bg-[#BA6038] hover:shadow-lg active:translate-y-0"
                >
                  <Plus size={17} />
                  إضافة حجز
                </button>
              )}
            </div>
          </div>
        </header>

        {/* TRIP SELECTOR */}

        {canReadTrips && (
          <section className="overflow-hidden rounded-[26px] border border-gray-200/80 bg-white p-5 shadow-sm sm:p-6">
            <div className="mb-5 flex items-center gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[16px] bg-[#2E72A8]/10 text-[#2E72A8]">
                <Building2 size={22} />
              </div>

              <div>
                <h2 className="text-base font-extrabold text-gray-900">
                  تحديد الرحلة
                </h2>

                <p className="mt-1.5 text-xs leading-5 text-gray-400">
                  اختر الرحلة التي تريد إدارة فنادقها وحجوزاتها.
                </p>
              </div>
            </div>

            <TripSelect
              tripId={tripId}
              setTripId={setTripId}
            />
          </section>
        )}

        {!canReadTrips && (
          <EmptyState
            icon={AlertCircle}
            title="لا يمكن عرض الرحلات"
            description="ليس لديك الصلاحية اللازمة لعرض الرحلات."
          />
        )}

        {canReadTrips && !tripId && (
          <EmptyState
            icon={Hotel}
            title="اختر رحلة أولاً"
            description="حدد الرحلة التي تريد إدارة حجوزاتها لعرض الفنادق والغرف والإحصائيات."
          />
        )}

        {/* LOADING */}

        {canReadTrips &&
          tripId &&
          (loading || loadingHotels) && (
            <div className="flex min-h-[280px] items-center justify-center rounded-[26px] border border-gray-200/80 bg-white p-8 shadow-sm">
              <div className="flex flex-col items-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#D17146]/10">
                  <Loader2
                    size={27}
                    className="animate-spin text-[#D17146]"
                  />
                </div>

                <p className="mt-4 text-sm font-bold text-gray-800">
                  جاري تحميل الحجوزات...
                </p>

                <p className="mt-1 text-xs text-gray-400">
                  يرجى الانتظار قليلاً
                </p>
              </div>
            </div>
          )}

        {/* CONTENT */}

        {canReadTrips &&
          tripId &&
          !loading &&
          !loadingHotels && (
            <>
              {/* STATISTICS */}

              <section>
                <div className="mb-4 flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#2E72A8]/10 text-[#2E72A8]">
                    <Building2 size={19} />
                  </div>

                  <div>
                    <h2 className="text-base font-extrabold text-gray-900">
                      ملخص الإقامة
                    </h2>

                    <p className="mt-1 text-xs text-gray-400">
                      نظرة عامة على فنادق الرحلة وحجوزاتها.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                  <StatCard
                    icon={Building2}
                    title="الفنادق"
                    value={totalHotels}
                    subtitle="إجمالي الفنادق"
                    iconColor={BLUE}
                  />

                  <StatCard
                    icon={BedDouble}
                    title="الغرف المحجوزة"
                    value={totalReservations}
                    subtitle="إجمالي الحجوزات"
                    iconColor={ORANGE}
                  />

                  <StatCard
                    icon={Users}
                    title="السعة الإجمالية"
                    value={totalCapacity}
                    subtitle="عدد الأماكن المتاحة"
                    iconColor={BLUE}
                  />

                  <StatCard
                    icon={Users}
                    title="الأماكن المتبقية"
                    value={totalRemaining}
                    subtitle={`المشغول: ${totalOccupancy}`}
                    iconColor={ORANGE}
                  />
                </div>
              </section>

              {/* HOTEL LIST HEADING AND SEARCH */}

              {allHotelGroups.length > 0 && (
                <section className="overflow-hidden rounded-[26px] border border-gray-200/80 bg-white p-5 shadow-sm sm:p-6">
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                    <div className="flex items-center gap-3">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[16px] bg-[#D17146]/10 text-[#D17146]">
                        <Hotel size={22} />
                      </div>

                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="text-base font-extrabold text-gray-900">
                            الفنادق والحجوزات
                          </h2>

                          <span className="rounded-lg bg-[#2E72A8]/10 px-2 py-1 text-[10px] font-bold text-[#2E72A8]">
                            {hotelGroups.length} فندق
                          </span>
                        </div>

                        <p className="mt-1.5 text-xs leading-5 text-gray-400">
                          ابحث باسم الفندق أو الغرفة أو المعتمر.
                        </p>
                      </div>
                    </div>

                    <div className="relative w-full lg:max-w-sm">
                      <Search
                        size={17}
                        className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-gray-400"
                      />

                      <input
                        value={search}
                        onChange={(event) =>
                          setSearch(event.target.value)
                        }
                        placeholder="ابحث عن فندق، غرفة أو معتمر..."
                        className="h-12 w-full rounded-2xl border border-gray-200 bg-[#F8FAFC] pr-11 pl-11 text-xs text-gray-700 outline-none transition placeholder:text-gray-400 focus:border-[#2E72A8]/50 focus:bg-white focus:ring-4 focus:ring-[#2E72A8]/10"
                      />

                      {search && (
                        <button
                          type="button"
                          onClick={() => setSearch("")}
                          aria-label="مسح البحث"
                          className="absolute left-2.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-xl text-gray-400 transition hover:bg-gray-100 hover:text-gray-700"
                        >
                          <X size={15} />
                        </button>
                      )}
                    </div>
                  </div>
                </section>
              )}

              {/* NO HOTELS */}

              {allHotelGroups.length === 0 && (
                <EmptyState
                  icon={Hotel}
                  title="لا توجد فنادق بعد"
                  description="لم تتم إضافة أي فنادق لهذه الرحلة. أضف فندقًا للبدء في تنظيم الغرف والحجوزات."
                  action={
                    canCreateHotels
                      ? {
                        label: "إضافة أول فندق",
                        onClick: openHotelModal,
                        icon: Plus,
                      }
                      : undefined
                  }
                  accent={ORANGE}
                />
              )}

              {/* SEARCH EMPTY */}

              {allHotelGroups.length > 0 &&
                hotelGroups.length === 0 && (
                  <EmptyState
                    icon={Search}
                    title="لا توجد نتائج"
                    description="لم يتم العثور على فنادق أو غرف أو معتمرين يطابقون عبارة البحث."
                    action={{
                      label: "مسح البحث",
                      onClick: () => setSearch(""),
                      icon: X,
                    }}
                  />
                )}

              {/* HOTEL TABLES */}

              {hotelGroups.length > 0 && (
                <div className="space-y-5">
                  {hotelGroups.map((hotelGroup) => {
                    const hotel = hotelGroup?.hotel;
                    const hotelId = hotel?._id;

                    if (!hotelId) {
                      return null;
                    }

                    return (
                      <div
                        key={String(hotelId)}
                        className="overflow-hidden rounded-[24px] border border-gray-200/80 bg-white p-2 shadow-sm transition-shadow duration-200 hover:shadow-md sm:p-3"
                      >
                        <HotelReservationTable
                          hotelData={hotelGroup}
                          reservations={hotelGroup.reservations}
                          isOpen={openHotels[String(hotelId)] !== false}
                          onToggle={() => toggleHotel(hotelId)}
                          onAddReservation={
                            canCreateReservations
                              ? () => handleCreateReservation(hotel)
                              : undefined
                          }
                          onEditReservation={
                            canUpdateReservations
                              ? handleEditReservation
                              : undefined
                          }
                          onDeleteReservation={
                            canDeleteReservations
                              ? handleDeleteReservation
                              : undefined
                          }
                          canManageReservationCustomers={canUpdateReservations}
                          onRefresh={refreshReservations}
                          onReservationCustomersChange={
                            handleReservationCustomersChange
                          }
                        />
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}
      </div>

      {/* RESERVATION MODAL */}

      {openModal && (
        <ReservationModal
          tripId={tripId}
          hotels={hotels}
          reservation={editingReservation}
          close={closeModal}
          refresh={refreshReservations}
        />
      )}

      {/* HOTEL MODAL */}

      {hotelModal && tripId && (
        <HotelModal
          tripId={tripId}
          close={() => setHotelModal(false)}
          refresh={handleHotelAdded}
        />
      )}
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
  accent = BLUE,
}) {
  const ActionIcon = action?.icon || Plus;

  return (
    <div className="overflow-hidden rounded-[26px] border border-gray-200/80 bg-white px-5 py-12 text-center shadow-sm sm:px-8 sm:py-14">
      <div
        className="mx-auto flex h-16 w-16 items-center justify-center rounded-[22px] shadow-sm"
        style={{
          backgroundColor: `${accent}12`,
          color: accent,
        }}
      >
        <Icon size={28} strokeWidth={1.8} />
      </div>

      <h2 className="mt-5 text-base font-extrabold text-gray-900">
        {title}
      </h2>

      <p className="mx-auto mt-2 max-w-md text-xs leading-6 text-gray-500 sm:text-sm">
        {description}
      </p>

      {action && (
        <button
          type="button"
          onClick={action.onClick}
          className="mt-5 inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-xs font-bold text-white shadow-sm transition hover:-translate-y-0.5 active:translate-y-0"
          style={{ backgroundColor: accent }}
        >
          <ActionIcon size={16} />
          {action.label}
        </button>
      )}
    </div>
  );
}

// =====================================================
// STAT CARD
// =====================================================

function StatCard({
  icon: Icon,
  title,
  value,
  subtitle,
  iconColor = BLUE,
}) {
  return (
    <div className="group relative overflow-hidden rounded-[22px] border border-gray-200/80 bg-white p-4 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-gray-300 hover:shadow-md sm:p-5">
      <div
        className="pointer-events-none absolute -left-5 -top-5 h-20 w-20 rounded-full opacity-50 transition-transform duration-300 group-hover:scale-125"
        style={{ backgroundColor: `${iconColor}08` }}
      />

      <div className="relative flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-bold text-gray-500 sm:text-xs">
            {title}
          </p>

          <p className="mt-2 break-words text-2xl font-extrabold tracking-tight text-gray-900 sm:text-3xl">
            {value}
          </p>

          <p className="mt-2 text-[10px] leading-5 text-gray-400">
            {subtitle}
          </p>
        </div>

        <div
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[15px] transition-transform duration-200 group-hover:scale-105"
          style={{
            backgroundColor: `${iconColor}12`,
            color: iconColor,
          }}
        >
          <Icon size={21} strokeWidth={1.8} />
        </div>
      </div>

      <div
        className="absolute bottom-0 right-0 h-1 w-full opacity-0 transition-opacity duration-200 group-hover:opacity-100"
        style={{
          background: `linear-gradient(to left, ${iconColor}, transparent)`,
        }}
      />
    </div>
  );
}
