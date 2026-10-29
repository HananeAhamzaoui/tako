
import { createPortal } from "react-dom";
import { useEffect, useMemo, useState } from "react";

import {
  X,
  Plane,
  Building2,
  BedDouble,
  Check,
  Loader2,
  AlertCircle,
  ChevronDown,
  Users,
  RefreshCw,
} from "lucide-react";

import { swalSuccess, swalError } from "../../utils/swal";
import TripSelect from "../../components/TripSelect";

import api from "../../api";

export default function CustomerTripRoomModal({
  customer,
  close,
  onSaved,
}) {
  // =====================================================
  // CURRENT VALUES
  // =====================================================

  const currentTripId =
    customer?.tripId?._id ||
    customer?.tripId ||
    "";

  const currentRoomId =
    customer?.roomId?._id ||
    customer?.roomId ||
    "";

  const currentAccountId =
    customer?.accountId?._id ||
    customer?.accountId ||
    "";

  // =====================================================
  // STATES
  // =====================================================

  const [trips, setTrips] = useState([]);
  const [hotels, setHotels] = useState([]);
  const [rooms, setRooms] = useState([]);

  const [selectedTripId, setSelectedTripId] =
    useState(String(currentTripId || ""));

  const [selectedHotelId, setSelectedHotelId] =
    useState("");

  const [selectedRoomId, setSelectedRoomId] =
    useState(String(currentRoomId || ""));

  // =====================================================
  // LOADING
  // =====================================================

  const [loading, setLoading] = useState(true);
  const [loadingHotels, setLoadingHotels] =
    useState(false);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // =====================================================
  // LOAD TRIPS + ROOMS
  // =====================================================

  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        setError("");

        const [
          tripsResponse,
          roomsResponse,
        ] = await Promise.all([
          api.get("/trips"),
          api.get("/rooms"),
        ]);

        const tripsData = Array.isArray(
          tripsResponse.data,
        )
          ? tripsResponse.data
          : [];

        const roomsData = Array.isArray(
          roomsResponse.data,
        )
          ? roomsResponse.data
          : [];

        setTrips(tripsData);
        setRooms(roomsData);

        setSelectedTripId(
          String(currentTripId || ""),
        );

        // =================================================
        // FIND CURRENT ROOM
        // =================================================

        const currentRoomFromResponse =
          roomsData.find(
            (room) =>
              String(room?._id) ===
              String(currentRoomId),
          );

        const hotelIdFromCurrentRoom =
          currentRoomFromResponse?.hotelId?._id ||
          currentRoomFromResponse?.hotelId ||
          "";

        setSelectedHotelId(
          String(
            hotelIdFromCurrentRoom || "",
          ),
        );

        setSelectedRoomId(
          String(currentRoomId || ""),
        );
      } catch (err) {
        setError(
          err.response?.data?.message ||
          err.message ||
          "تعذر تحميل البيانات",
        );
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [customer, currentTripId, currentRoomId]);

  // =====================================================
  // LOAD HOTELS FOR SELECTED TRIP
  // =====================================================

  useEffect(() => {
    const loadTripHotels = async () => {
      if (!selectedTripId) {
        setHotels([]);
        return;
      }

      try {
        setLoadingHotels(true);
        setError("");

        const response = await api.get(
          `/hotels/trip/${selectedTripId}`,
        );

        const data = Array.isArray(
          response.data,
        )
          ? response.data
          : [];

        const hotelsData = data
          .map((item) => item?.hotel)
          .filter(Boolean);

        setHotels(hotelsData);

        // =================================================
        // CHECK CURRENT HOTEL
        // =================================================

        const hotelExists =
          hotelsData.some(
            (hotel) =>
              String(hotel?._id) ===
              String(selectedHotelId),
          );

        if (!hotelExists) {
          setSelectedHotelId("");
          setSelectedRoomId("");
        }
      } catch (err) {
        setHotels([]);
        setSelectedHotelId("");
        setSelectedRoomId("");

        setError(
          err.response?.data?.message ||
          err.message ||
          "تعذر تحميل فنادق الرحلة",
        );
      } finally {
        setLoadingHotels(false);
      }
    };

    loadTripHotels();
  }, [selectedTripId]);

  // =====================================================
  // CURRENT TRIP
  // =====================================================

  const currentTrip = useMemo(() => {
    return trips.find(
      (trip) =>
        String(trip._id) ===
        String(currentTripId),
    );
  }, [
    trips,
    currentTripId,
  ]);

  // =====================================================
  // CURRENT ROOM
  // =====================================================

  const currentRoom = useMemo(() => {
    return rooms.find(
      (room) =>
        String(room._id) ===
        String(currentRoomId),
    );
  }, [
    rooms,
    currentRoomId,
  ]);

  // =====================================================
  // CURRENT HOTEL ID
  // =====================================================

  const currentHotelId = useMemo(() => {
    if (!currentRoom) {
      return "";
    }

    return (
      currentRoom?.hotelId?._id ||
      currentRoom?.hotelId ||
      ""
    );
  }, [currentRoom]);

  // =====================================================
  // CURRENT HOTEL
  // =====================================================

  const currentHotel = useMemo(() => {
    if (!currentHotelId) {
      return null;
    }

    return (
      hotels.find(
        (hotel) =>
          String(hotel?._id) ===
          String(currentHotelId),
      ) || null
    );
  }, [
    hotels,
    currentHotelId,
  ]);

  // =====================================================
  // ROOMS FOR SELECTED HOTEL
  // =====================================================

  const hotelRooms = useMemo(() => {
    if (
      !selectedTripId ||
      !selectedHotelId
    ) {
      return [];
    }

    return rooms
      .filter((room) => {
        const roomTripId =
          room?.tripId?._id ||
          room?.tripId ||
          "";

        const roomHotelId =
          room?.hotelId?._id ||
          room?.hotelId ||
          "";

        return (
          String(roomTripId) ===
          String(selectedTripId) &&
          String(roomHotelId) ===
          String(selectedHotelId)
        );
      })
      .sort(
        (a, b) =>
          Number(a.number || 0) -
          Number(b.number || 0),
      );
  }, [
    rooms,
    selectedTripId,
    selectedHotelId,
  ]);

  // =====================================================
  // DIFFERENT TRIP
  // =====================================================

  const isDifferentTrip =
    String(selectedTripId || "") !==
    String(currentTripId || "");

  // =====================================================
  // TRIP CHANGE
  // =====================================================

  const handleTripChange = (event) => {
    const value = event.target.value;

    setSelectedTripId(value);

    // When changing trip, the old hotel/room
    // cannot be kept because hotels belong to trips.

    setSelectedHotelId("");
    setSelectedRoomId("");

    setError("");
  };

  // =====================================================
  // HOTEL CHANGE
  // =====================================================

  const handleHotelChange = (event) => {
    const value = event.target.value;

    setSelectedHotelId(value);
    setSelectedRoomId("");

    setError("");
  };

  // =====================================================
  // ROOM CHANGE
  // =====================================================

  const handleRoomChange = (event) => {
    setSelectedRoomId(
      event.target.value,
    );

    setError("");
  };

  // =====================================================
  // TRIP NAME
  // =====================================================

  const getTripName = (trip) => {
    if (!trip) {
      return "بدون اسم";
    }

    return (
      trip.name ||
      `${trip.departureAirport || ""} → ${trip.arrivalAirport || ""
        }`.trim() ||
      "رحلة بدون اسم"
    );
  };

  // =====================================================
  // ROOM LABEL
  // =====================================================

  const getRoomLabel = (room) => {
    if (!room) {
      return "";
    }

    return `غرفة ${room.number}${room.type
      ? ` — ${room.type}`
      : ""
      }`;
  };

  // =====================================================
  // VALIDATION
  // =====================================================

  const validate = () => {
    if (!selectedTripId) {
      setError(
        "يجب اختيار الرحلة",
      );
      return false;
    }

    if (!selectedHotelId) {
      setError(
        "يجب اختيار الفندق",
      );
      return false;
    }

    if (!selectedRoomId) {
      setError(
        "يجب اختيار الغرفة",
      );
      return false;
    }

    if (
      isDifferentTrip &&
      !currentAccountId
    ) {
      setError(
        "هذا العميل لا يملك حساباً",
      );
      return false;
    }

    return true;
  };

  // =====================================================
  // SAVE
  // =====================================================

  const save = async () => {
    if (saving) {
      return;
    }

    if (!validate()) {
      return;
    }

    try {
      setSaving(true);
      setError("");

      // =================================================
      // SAME TRIP
      //
      // Only update this customer's room.
      // =================================================

      if (!isDifferentTrip) {
        await api.put(
          `/customers/${customer._id}`,
          {
            tripId:
              selectedTripId,

            roomId:
              selectedRoomId,
          },
        );
      }

      // =================================================
      // DIFFERENT TRIP
      //
      // MOVE ENTIRE ACCOUNT.
      //
      // Backend automatically moves:
      // - Account
      // - All customers
      // - Same destination trip
      // - Same destination room
      // - Visa
      // - Ticket
      //
      // No account selection.
      // No new account.
      // =================================================

      else {
        await api.put(
          `/customers/${customer._id}/move-trip`,
          {
            tripId:
              selectedTripId,

            roomId:
              selectedRoomId,
          },
        );
      }

      // =================================================
      // SUCCESS
      // =================================================

      await swalSuccess(
        isDifferentTrip
          ? "تم نقل الحساب بالكامل وجميع المعتمرين إلى الرحلة والإقامة الجديدة بنجاح"
          : "تم تغيير إقامة المعتمر بنجاح"
      );

      // =================================================
      // REFRESH PARENT DATA
      // =================================================

      if (onSaved) {
        await onSaved();
      }

      close();
    } catch (error) {
      swalError(
        "خطأ",
        error?.response?.data?.error ||
        error?.response?.data?.message ||
        "حدث خطأ أثناء تغيير الرحلة أو الغرفة"
      );
    } finally {
      setSaving(false);
    }
  };

  // =====================================================
  // CHANGES
  // =====================================================

  const hasBasicChanges =
    String(
      selectedTripId || "",
    ) !==
    String(
      currentTripId || "",
    ) ||
    String(
      selectedHotelId || "",
    ) !==
    String(
      currentHotelId || "",
    ) ||
    String(
      selectedRoomId || "",
    ) !==
    String(
      currentRoomId || "",
    );

  const canSave =
    !saving &&
    !!selectedTripId &&
    !!selectedHotelId &&
    !!selectedRoomId &&
    hasBasicChanges;

  // =====================================================
  // RETURN
  // =====================================================

  return createPortal(
    <div
      dir="rtl"
      className="
        fixed
        inset-0
        z-[9999]
        flex
        items-center
        justify-center
        bg-slate-950/50
        p-3
        backdrop-blur-md
        sm:p-5
      "
      onMouseDown={(event) => {
        if (
          event.target ===
          event.currentTarget &&
          !saving
        ) {
          close();
        }
      }}
    >
      <div
        className="
          flex
          max-h-[95vh]
          w-full
          max-w-4xl
          flex-col
          overflow-hidden
          rounded-3xl
          border
          border-white/70
          bg-slate-50
          shadow-[0_24px_80px_-20px_rgba(15,23,42,0.45)]
          animate-in
          fade-in
          zoom-in-95
          duration-200
        "
      >
        {/* =====================================================
            HEADER
        ===================================================== */}

        <div className="relative shrink-0 overflow-hidden bg-gradient-to-l from-[#245f8d] via-[#2E72A8] to-[#367fb5]">
          {/* Decorative background */}

          <div className="pointer-events-none absolute -left-12 -top-20 h-48 w-48 rounded-full border border-white/10" />
          <div className="pointer-events-none absolute -left-5 -top-12 h-32 w-32 rounded-full border border-white/10" />
          <div className="pointer-events-none absolute -bottom-16 right-1/3 h-36 w-36 rounded-full bg-white/[0.04]" />
          <div className="pointer-events-none absolute -bottom-12 -right-8 h-32 w-32 rounded-full bg-[#D17146]/20 blur-2xl" />

          <div className="relative z-10 px-5 pb-5 pt-5 sm:px-7 sm:pt-6">
            <div className="flex items-start justify-between gap-4">
              <div className="flex min-w-0 items-center gap-3.5 sm:gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-white/20 bg-white/15 text-white shadow-lg shadow-blue-950/10 backdrop-blur-sm sm:h-14 sm:w-14">
                  <RefreshCw size={23} strokeWidth={2} />
                </div>

                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-extrabold tracking-tight text-white sm:text-lg">
                      تغيير الرحلة والإقامة
                    </h2>

                    <span className="rounded-full border border-white/20 bg-white/10 px-2.5 py-1 text-[9px] font-bold text-white/90 backdrop-blur-sm">
                      تحديث الإقامة
                    </span>
                  </div>

                  <p className="mt-1.5 text-[11px] leading-5 text-blue-100/90 sm:text-xs">
                    اختر الرحلة والفندق والغرفة الجديدة
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={close}
                disabled={saving}
                title="إغلاق"
                className="
                  flex
                  h-10
                  w-10
                  shrink-0
                  items-center
                  justify-center
                  rounded-xl
                  border
                  border-white/20
                  bg-white/10
                  text-white
                  transition-all
                  duration-200
                  hover:rotate-90
                  hover:border-white/40
                  hover:bg-white/20
                  disabled:cursor-not-allowed
                  disabled:opacity-50
                "
              >
                <X size={19} />
              </button>
            </div>

            {/* Header information cards */}

            <div className="mt-5 grid grid-cols-1 gap-2 sm:grid-cols-3">
              <div className="flex min-w-0 items-center gap-3 rounded-xl border border-white/15 bg-white/[0.09] px-3.5 py-3 backdrop-blur-sm">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/10 text-blue-100">
                  <Plane size={17} />
                </div>

                <div className="min-w-0">
                  <p className="text-[9px] font-medium text-blue-100/70">
                    الرحلة الحالية
                  </p>

                  <p className="mt-1 truncate text-xs font-bold text-white">
                    {getTripName(currentTrip)}
                  </p>
                </div>
              </div>

              <div className="flex min-w-0 items-center gap-3 rounded-xl border border-white/15 bg-white/[0.09] px-3.5 py-3 backdrop-blur-sm">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/10 text-[#ffc49f]">
                  <Building2 size={17} />
                </div>

                <div className="min-w-0">
                  <p className="text-[9px] font-medium text-blue-100/70">
                    الفندق الحالي
                  </p>

                  <p className="mt-1 truncate text-xs font-bold text-white">
                    {currentHotel?.name || "غير محدد"}
                  </p>
                </div>
              </div>

              <div className="flex min-w-0 items-center gap-3 rounded-xl border border-white/15 bg-white/[0.09] px-3.5 py-3 backdrop-blur-sm">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/10 text-emerald-200">
                  <BedDouble size={17} />
                </div>

                <div className="min-w-0">
                  <p className="text-[9px] font-medium text-blue-100/70">
                    الغرفة الحالية
                  </p>

                  <p className="mt-1 truncate text-xs font-bold text-white">
                    {currentRoom
                      ? getRoomLabel(currentRoom)
                      : "غير محددة"}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Orange accent */}

          <div className="relative h-1 w-full bg-white/10">
            <div className="absolute right-0 top-0 h-full w-1/3 rounded-l-full bg-gradient-to-l from-[#D17146] to-[#e8a077]" />
          </div>
        </div>

        {/* =====================================================
            BODY
        ===================================================== */}

        <div className="min-h-0 flex-1 overflow-y-auto">
          <div className="p-4 sm:p-6">
            {loading ? (
              <div className="flex min-h-[300px] flex-col items-center justify-center rounded-2xl border border-slate-100 bg-white">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50">
                  <Loader2
                    size={27}
                    className="animate-spin text-[#2E72A8]"
                  />
                </div>

                <p className="mt-4 text-xs font-bold text-slate-600">
                  جاري تحميل البيانات...
                </p>

                <p className="mt-1.5 text-[10px] text-slate-400">
                  يرجى الانتظار قليلاً
                </p>
              </div>
            ) : (
              <div className="space-y-5">
                {/* =================================================
                    CURRENT LOCATION
                ================================================= */}

                <section className="overflow-hidden rounded-2xl border border-blue-100/80 bg-white shadow-sm shadow-blue-950/[0.02]">
                  <div className="flex items-center gap-3 border-b border-blue-50 bg-gradient-to-l from-blue-50/80 to-white px-4 py-4 sm:px-5">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-blue-100 bg-white text-[#2E72A8] shadow-sm">
                      <AlertCircle size={18} />
                    </div>

                    <div>
                      <h3 className="text-sm font-extrabold text-slate-800">
                        الوضع الحالي
                      </h3>

                      <p className="mt-1 text-[10px] text-slate-400">
                        معلومات الإقامة الحالية للعميل
                      </p>
                    </div>

                    <span className="mr-auto rounded-full border border-blue-100 bg-white px-2.5 py-1 text-[9px] font-bold text-[#2E72A8]">
                      الحالي
                    </span>
                  </div>

                  <div className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-3 sm:p-5">
                    {/* CURRENT TRIP */}

                    <div className="group rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 transition-colors hover:border-blue-100 hover:bg-blue-50/30">
                      <div className="flex items-center gap-2">
                        <Plane
                          size={14}
                          className="shrink-0 text-[#2E72A8]"
                        />

                        <p className="text-[10px] font-semibold text-slate-400">
                          الرحلة الحالية
                        </p>
                      </div>

                      <p className="mt-2 break-words text-xs font-bold leading-5 text-slate-700">
                        {getTripName(currentTrip)}
                      </p>
                    </div>

                    {/* CURRENT HOTEL */}

                    <div className="group rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 transition-colors hover:border-orange-100 hover:bg-orange-50/30">
                      <div className="flex items-center gap-2">
                        <Building2
                          size={14}
                          className="shrink-0 text-[#D17146]"
                        />

                        <p className="text-[10px] font-semibold text-slate-400">
                          الفندق الحالي
                        </p>
                      </div>

                      <p className="mt-2 break-words text-xs font-bold leading-5 text-slate-700">
                        {currentHotel?.name || "غير محدد"}
                      </p>
                    </div>

                    {/* CURRENT ROOM */}

                    <div className="group rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 transition-colors hover:border-violet-100 hover:bg-violet-50/30">
                      <div className="flex items-center gap-2">
                        <BedDouble
                          size={14}
                          className="shrink-0 text-violet-500"
                        />

                        <p className="text-[10px] font-semibold text-slate-400">
                          الغرفة الحالية
                        </p>
                      </div>

                      <p className="mt-2 break-words text-xs font-bold leading-5 text-slate-700">
                        {currentRoom
                          ? getRoomLabel(currentRoom)
                          : "غير محددة"}
                      </p>
                    </div>
                  </div>
                </section>

                {/* =================================================
                    ACCOUNT MOVE NOTICE
                ================================================= */}

                {isDifferentTrip && (
                  <section className="relative overflow-hidden rounded-2xl border border-orange-200/80 bg-gradient-to-l from-orange-50 via-white to-orange-50/40 p-4 sm:p-5">
                    <div className="absolute bottom-0 right-0 top-0 w-1 bg-[#D17146]" />

                    <div className="flex items-start gap-3">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-orange-100 bg-white text-[#D17146] shadow-sm">
                        <Users size={19} />
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-sm font-extrabold text-slate-800">
                            سيتم نقل الحساب بالكامل
                          </h3>

                          <span className="rounded-full bg-orange-100 px-2 py-1 text-[9px] font-bold text-[#a64e28]">
                            تنبيه
                          </span>
                        </div>

                        <p className="mt-2 text-xs leading-6 text-slate-600">
                          هذا العميل مرتبط بحساب. عند اختياره لرحلة أخرى، سيتم نقل الحساب بالكامل وجميع المعتمرين المرتبطين به إلى الرحلة الجديدة.
                        </p>

                        <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                          <div className="flex items-center gap-2.5 rounded-xl border border-emerald-100/80 bg-white px-3 py-3">
                            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                              <Check size={14} strokeWidth={2.5} />
                            </div>

                            <span className="text-[10px] font-bold text-slate-700">
                              نفس الحساب
                            </span>
                          </div>

                          <div className="flex items-center gap-2.5 rounded-xl border border-emerald-100/80 bg-white px-3 py-3">
                            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                              <Check size={14} strokeWidth={2.5} />
                            </div>

                            <span className="text-[10px] font-bold text-slate-700">
                              نفس الفندق والغرفة للجميع
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </section>
                )}

                {/* =================================================
                    NEW LOCATION
                ================================================= */}

                <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm shadow-slate-900/[0.02]">
                  <div className="flex items-center gap-3 border-b border-slate-100 bg-gradient-to-l from-slate-50 to-white px-4 py-4 sm:px-5">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-blue-100 bg-blue-50 text-[#2E72A8]">
                      <Plane size={18} />
                    </div>

                    <div className="min-w-0">
                      <h3 className="text-sm font-extrabold text-slate-800">
                        الإقامة الجديدة
                      </h3>

                      <p className="mt-1 text-[10px] text-slate-400">
                        اختر الوجهة والفندق والغرفة المطلوبة
                      </p>
                    </div>

                    <span className="mr-auto rounded-full border border-orange-100 bg-orange-50 px-2.5 py-1 text-[9px] font-bold text-[#D17146]">
                      جديد
                    </span>
                  </div>

                  <div className="space-y-5 p-4 sm:p-5">
                    {/* =================================================
                        TRIP
                    ================================================= */}

                    <div>
                      <label className="mb-2.5 flex items-center gap-2 text-xs font-bold text-slate-700">
                        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-50 text-[#2E72A8]">
                          <Plane size={14} />
                        </span>

                        الرحلة
                      </label>

                      <div className="rounded-xl border border-slate-200 bg-white p-1 transition-colors focus-within:border-[#2E72A8] focus-within:ring-2 focus-within:ring-blue-50">
                        <TripSelect
                          tripId={selectedTripId || null}
                          setTripId={(id) => {
                            handleTripChange({
                              target: {
                                value: id ? String(id) : "",
                              },
                            });
                          }}
                        />
                      </div>
                    </div>

                    {/* =================================================
                        DIFFERENT TRIP MESSAGE
                    ================================================= */}

                    {isDifferentTrip && (
                      <div className="rounded-xl border border-orange-100 bg-orange-50/70 p-3.5">
                        <div className="flex items-start gap-2.5">
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-[#D17146] shadow-sm">
                            <RefreshCw size={15} />
                          </div>

                          <div>
                            <p className="text-[11px] font-bold text-slate-800">
                              تغيير الرحلة
                            </p>

                            <p className="mt-1 text-[10px] leading-5 text-slate-600">
                              سيتم نقل جميع عملاء الحساب تلقائياً إلى هذه الرحلة، وسيتم تعيين الفندق والغرفة المحددين لجميعهم.
                            </p>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* =================================================
                        HOTEL
                    ================================================= */}

                    <div>
                      <label className="mb-2.5 flex items-center gap-2 text-xs font-bold text-slate-700">
                        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-orange-50 text-[#D17146]">
                          <Building2 size={14} />
                        </span>

                        الفندق
                      </label>

                      <div className="relative">
                        <select
                          value={selectedHotelId}
                          onChange={handleHotelChange}
                          disabled={
                            !selectedTripId ||
                            loadingHotels ||
                            saving
                          }
                          className="
                            h-12
                            w-full
                            appearance-none
                            rounded-xl
                            border
                            border-slate-200
                            bg-slate-50/50
                            px-4
                            pl-11
                            text-xs
                            font-medium
                            text-slate-700
                            outline-none
                            transition-all
                            duration-200
                            hover:border-slate-300
                            focus:border-[#2E72A8]
                            focus:bg-white
                            focus:ring-4
                            focus:ring-blue-50
                            disabled:cursor-not-allowed
                            disabled:bg-slate-100
                            disabled:text-slate-400
                          "
                        >
                          <option value="">
                            {!selectedTripId
                              ? "اختر الرحلة أولاً"
                              : loadingHotels
                                ? "جاري تحميل الفنادق..."
                                : hotels.length === 0
                                  ? "لا توجد فنادق لهذه الرحلة"
                                  : "اختر الفندق"}
                          </option>

                          {hotels.map((hotel, index) => (
                            <option
                              key={
                                hotel?._id
                                  ? String(hotel._id)
                                  : `hotel-${index}`
                              }
                              value={hotel?._id || ""}
                            >
                              {hotel?.name || "فندق بدون اسم"}

                              {hotel?.city
                                ? ` — ${hotel.city}`
                                : ""}
                            </option>
                          ))}
                        </select>

                        {loadingHotels ? (
                          <Loader2
                            size={16}
                            className="
                              pointer-events-none
                              absolute
                              left-3.5
                              top-1/2
                              -translate-y-1/2
                              animate-spin
                              text-[#2E72A8]
                            "
                          />
                        ) : (
                          <ChevronDown
                            size={16}
                            className="
                              pointer-events-none
                              absolute
                              left-3.5
                              top-1/2
                              -translate-y-1/2
                              text-slate-400
                            "
                          />
                        )}
                      </div>
                    </div>

                    {/* =================================================
                        ROOM
                    ================================================= */}

                    <div>
                      <label className="mb-2.5 flex items-center gap-2 text-xs font-bold text-slate-700">
                        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-violet-50 text-violet-500">
                          <BedDouble size={14} />
                        </span>

                        الغرفة
                      </label>

                      <div className="relative">
                        <select
                          value={selectedRoomId}
                          onChange={handleRoomChange}
                          disabled={
                            !selectedTripId ||
                            !selectedHotelId ||
                            saving
                          }
                          className="
                            h-12
                            w-full
                            appearance-none
                            rounded-xl
                            border
                            border-slate-200
                            bg-slate-50/50
                            px-4
                            pl-11
                            text-xs
                            font-medium
                            text-slate-700
                            outline-none
                            transition-all
                            duration-200
                            hover:border-slate-300
                            focus:border-[#2E72A8]
                            focus:bg-white
                            focus:ring-4
                            focus:ring-blue-50
                            disabled:cursor-not-allowed
                            disabled:bg-slate-100
                            disabled:text-slate-400
                          "
                        >
                          <option value="">
                            {!selectedTripId
                              ? "اختر الرحلة أولاً"
                              : !selectedHotelId
                                ? "اختر الفندق أولاً"
                                : hotelRooms.length === 0
                                  ? "لا توجد غرف لهذا الفندق"
                                  : "اختر الغرفة"}
                          </option>

                          {hotelRooms.map((room) => {
                            const occupied = Number(
                              room.currentOccupancy || 0,
                            );

                            const capacity = Number(
                              room.capacity || 0,
                            );

                            return (
                              <option
                                key={room._id}
                                value={room._id}
                              >
                                {getRoomLabel(room)} — {occupied}/{capacity}
                              </option>
                            );
                          })}
                        </select>

                        <ChevronDown
                          size={16}
                          className="
                            pointer-events-none
                            absolute
                            left-3.5
                            top-1/2
                            -translate-y-1/2
                            text-slate-400
                          "
                        />
                      </div>

                      <p className="mt-2 text-[10px] leading-5 text-slate-400">
                        اختر الغرفة المناسبة من غرف الفندق المحدد.
                      </p>
                    </div>
                  </div>
                </section>

                {/* =================================================
                    ERROR
                ================================================= */}

                {error && (
                  <div className="flex items-start gap-3 rounded-2xl border border-red-100 bg-red-50 p-4">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-red-100 bg-white text-red-500 shadow-sm">
                      <AlertCircle size={17} />
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-extrabold text-red-700">
                        حدث خطأ
                      </p>

                      <p className="mt-1.5 break-words text-[10px] leading-5 text-red-600">
                        {error}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* =====================================================
            FOOTER
        ===================================================== */}

        {!loading && (
          <div className="shrink-0 border-t border-slate-200/80 bg-white px-4 py-4 shadow-[0_-5px_20px_-16px_rgba(15,23,42,0.2)] sm:px-6">
            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2 text-[10px] text-slate-400">
                <span className="h-1.5 w-1.5 rounded-full bg-[#D17146]" />
                <span>تأكد من بيانات الإقامة قبل الحفظ</span>
              </div>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={close}
                  disabled={saving}
                  className="
                    flex
                    h-11
                    flex-1
                    items-center
                    justify-center
                    gap-2
                    rounded-xl
                    border
                    border-slate-200
                    bg-white
                    px-5
                    text-xs
                    font-bold
                    text-slate-600
                    transition-all
                    duration-200
                    hover:border-slate-300
                    hover:bg-slate-50
                    hover:text-slate-800
                    disabled:cursor-not-allowed
                    disabled:opacity-50
                    sm:flex-none
                    sm:min-w-[110px]
                  "
                >
                  <X size={15} />
                  إلغاء
                </button>

                <button
                  type="button"
                  onClick={save}
                  disabled={!canSave}
                  className="
                    relative
                    flex
                    h-11
                    flex-1
                    items-center
                    justify-center
                    gap-2
                    overflow-hidden
                    rounded-xl
                    bg-gradient-to-l
                    from-[#245f8d]
                    to-[#2E72A8]
                    px-6
                    text-xs
                    font-bold
                    text-white
                    shadow-md
                    shadow-blue-900/15
                    transition-all
                    duration-200
                    hover:-translate-y-0.5
                    hover:shadow-lg
                    hover:shadow-blue-900/20
                    active:translate-y-0
                    disabled:cursor-not-allowed
                    disabled:translate-y-0
                    disabled:bg-none
                    disabled:bg-slate-200
                    disabled:text-slate-400
                    disabled:shadow-none
                    sm:flex-none
                    sm:min-w-[160px]
                  "
                >
                  {saving ? (
                    <>
                      <Loader2
                        size={16}
                        className="animate-spin"
                      />

                      جاري الحفظ...
                    </>
                  ) : (
                    <>
                      <Check size={16} strokeWidth={2.5} />

                      حفظ التغيير
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}
