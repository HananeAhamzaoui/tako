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

import Swal from "sweetalert2";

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
        console.error(
          "LOAD TRIP ROOM DATA ERROR:",
          err,
        );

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
        console.error(
          "LOAD TRIP HOTELS ERROR:",
          err,
        );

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

      await Swal.fire({
        icon: "success",

        title: "تم التغيير",

        text: isDifferentTrip
          ? "تم نقل الحساب بالكامل وجميع المعتمرين إلى الرحلة والإقامة الجديدة بنجاح"
          : "تم تغيير إقامة المعتمر بنجاح",

        confirmButtonText:
          "حسناً",

        confirmButtonColor:
          "#2563eb",

        customClass: {
          popup:
            "rounded-3xl",

          confirmButton:
            "rounded-xl px-6 py-2.5",
        },
      });

      // =================================================
      // REFRESH PARENT DATA
      // =================================================

      if (onSaved) {
        await onSaved();
      }

      close();
    } catch (error) {
      console.error(
        "CHANGE CUSTOMER TRIP ROOM ERROR:",
        error?.response?.data || error
      );

      Swal.fire({
        icon: "error",
        title: "خطأ",
        text:
          error?.response?.data?.error ||
          error?.response?.data?.message ||
          "حدث خطأ أثناء تغيير الرحلة أو الغرفة",
      });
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
        bg-slate-950/40
        p-4
        backdrop-blur-sm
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
          bg-white
          shadow-2xl
        "
      >
        {/* =====================================================
            HEADER
        ===================================================== */}

        <div className="shrink-0 border-b border-slate-100 bg-white">
          <div className="h-1.5 bg-gradient-to-l from-blue-600 via-blue-500 to-orange-400" />

          <div className="px-6 py-5">
            <div className="flex items-center justify-between gap-4">
              <div className="flex min-w-0 items-center gap-4">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-lg shadow-blue-100">
                  <RefreshCw size={21} />
                </div>

                <div className="min-w-0">
                  <h2 className="text-lg font-extrabold text-slate-900">
                    تغيير الرحلة والإقامة
                  </h2>

                  <p className="mt-1 truncate text-xs text-slate-400">
                    اختر الرحلة والفندق والغرفة الجديدة
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={close}
                disabled={saving}
                className="
                  flex
                  h-10
                  w-10
                  shrink-0
                  items-center
                  justify-center
                  rounded-xl
                  border
                  border-slate-200
                  bg-slate-50
                  text-slate-500
                  transition
                  hover:border-red-100
                  hover:bg-red-50
                  hover:text-red-500
                  disabled:opacity-50
                "
              >
                <X size={19} />
              </button>
            </div>
          </div>
        </div>

        {/* =====================================================
            BODY
        ===================================================== */}

        <div className="min-h-0 flex-1 overflow-y-auto">
          <div className="p-6">
            {loading ? (
              <div className="flex min-h-[300px] flex-col items-center justify-center">
                <Loader2
                  size={28}
                  className="animate-spin text-blue-500"
                />

                <p className="mt-3 text-xs font-medium text-slate-400">
                  جاري تحميل البيانات...
                </p>
              </div>
            ) : (
              <div className="space-y-6">
                {/* =================================================
                    CURRENT LOCATION
                ================================================= */}

                <section className="rounded-2xl border border-blue-100 bg-blue-50/50 p-5">
                  <div className="mb-4 flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-100 text-blue-600">
                      <AlertCircle size={17} />
                    </div>

                    <div>
                      <h3 className="text-sm font-bold text-slate-800">
                        الوضع الحالي
                      </h3>

                      <p className="mt-0.5 text-[10px] text-slate-400">
                        معلومات الإقامة الحالية للعميل
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                    {/* CURRENT TRIP */}

                    <div className="rounded-xl border border-white bg-white p-3">
                      <p className="text-[10px] font-medium text-slate-400">
                        الرحلة الحالية
                      </p>

                      <p className="mt-1 text-xs font-bold text-slate-700">
                        {getTripName(
                          currentTrip,
                        )}
                      </p>
                    </div>

                    {/* CURRENT HOTEL */}

                    <div className="rounded-xl border border-white bg-white p-3">
                      <p className="text-[10px] font-medium text-slate-400">
                        الفندق الحالي
                      </p>

                      <p className="mt-1 text-xs font-bold text-slate-700">
                        {currentHotel?.name ||
                          "غير محدد"}
                      </p>
                    </div>

                    {/* CURRENT ROOM */}

                    <div className="rounded-xl border border-white bg-white p-3">
                      <p className="text-[10px] font-medium text-slate-400">
                        الغرفة الحالية
                      </p>

                      <p className="mt-1 text-xs font-bold text-slate-700">
                        {currentRoom
                          ? getRoomLabel(
                            currentRoom,
                          )
                          : "غير محددة"}
                      </p>
                    </div>
                  </div>
                </section>

                {/* =================================================
                    ACCOUNT MOVE NOTICE
                ================================================= */}

                {isDifferentTrip && (
                  <section className="rounded-2xl border border-purple-100 bg-purple-50 p-5">
                    <div className="flex items-start gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-purple-100 text-purple-600">
                        <Users size={18} />
                      </div>

                      <div className="min-w-0">
                        <h3 className="text-sm font-bold text-purple-800">
                          سيتم نقل الحساب بالكامل
                        </h3>

                        <p className="mt-1.5 text-xs leading-6 text-purple-700">
                          هذا العميل مرتبط بحساب. عند
                          اختياره لرحلة أخرى، سيتم نقل
                          الحساب بالكامل وجميع المعتمرين
                          المرتبطين به إلى الرحلة الجديدة.
                        </p>

                        <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                          <div className="flex items-center gap-2 rounded-xl bg-white px-3 py-2.5">
                            <Check
                              size={14}
                              className="text-green-500"
                            />

                            <span className="text-[10px] font-semibold text-slate-700">
                              نفس الحساب
                            </span>
                          </div>

                          <div className="flex items-center gap-2 rounded-xl bg-white px-3 py-2.5">
                            <Check
                              size={14}
                              className="text-green-500"
                            />

                            <span className="text-[10px] font-semibold text-slate-700">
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

                <section className="rounded-2xl border border-slate-100 bg-white">
                  <div className="flex items-center gap-3 border-b border-slate-100 px-5 py-4">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                      <Plane size={17} />
                    </div>

                    <div>
                      <h3 className="text-sm font-bold text-slate-800">
                        الإقامة الجديدة
                      </h3>

                      <p className="mt-0.5 text-[10px] text-slate-400">
                        اختر الرحلة والفندق والغرفة
                      </p>
                    </div>
                  </div>

                  <div className="p-5">
                    {/* =================================================
                        TRIP
                    ================================================= */}

                    <div className="mb-5">
                      <label className="mb-2 flex items-center gap-2 text-xs font-bold text-slate-700">
                        <Plane
                          size={14}
                          className="text-blue-500"
                        />

                        الرحلة
                      </label>

                      <div className="relative">
                        <select
                          value={
                            selectedTripId
                          }
                          onChange={
                            handleTripChange
                          }
                          disabled={saving}
                          className="
                            h-11
                            w-full
                            appearance-none
                            rounded-xl
                            border
                            border-slate-200
                            bg-white
                            px-3
                            pl-10
                            text-xs
                            text-slate-700
                            outline-none
                            transition
                            focus:border-blue-400
                            focus:ring-2
                            focus:ring-blue-50
                            disabled:bg-slate-50
                          "
                        >
                          <option value="">
                            اختر الرحلة
                          </option>

                          {trips.map(
                            (trip) => (
                              <option
                                key={
                                  trip._id
                                }
                                value={
                                  trip._id
                                }
                              >
                                {getTripName(
                                  trip,
                                )}
                              </option>
                            ),
                          )}
                        </select>

                        <ChevronDown
                          size={15}
                          className="
                            pointer-events-none
                            absolute
                            left-3
                            top-1/2
                            -translate-y-1/2
                            text-slate-400
                          "
                        />
                      </div>
                    </div>

                    {/* =================================================
                        DIFFERENT TRIP MESSAGE
                    ================================================= */}

                    {isDifferentTrip && (
                      <div className="mb-5 rounded-xl border border-orange-100 bg-orange-50 px-4 py-3">
                        <div className="flex items-start gap-2.5">
                          <RefreshCw
                            size={15}
                            className="mt-0.5 shrink-0 text-orange-500"
                          />

                          <p className="text-[10px] leading-5 text-orange-700">
                            سيتم نقل جميع عملاء الحساب
                            تلقائياً إلى هذه الرحلة،
                            وسيتم تعيين الفندق والغرفة
                            المحددين لجميعهم.
                          </p>
                        </div>
                      </div>
                    )}

                    {/* =================================================
                        HOTEL
                    ================================================= */}

                    <div className="mb-5">
                      <label className="mb-2 flex items-center gap-2 text-xs font-bold text-slate-700">
                        <Building2
                          size={14}
                          className="text-amber-500"
                        />

                        الفندق
                      </label>

                      <div className="relative">
                        <select
                          value={
                            selectedHotelId
                          }
                          onChange={
                            handleHotelChange
                          }
                          disabled={
                            !selectedTripId ||
                            loadingHotels ||
                            saving
                          }
                          className="
                            h-11
                            w-full
                            appearance-none
                            rounded-xl
                            border
                            border-slate-200
                            bg-white
                            px-3
                            pl-10
                            text-xs
                            text-slate-700
                            outline-none
                            transition
                            focus:border-blue-400
                            focus:ring-2
                            focus:ring-blue-50
                            disabled:bg-slate-50
                          "
                        >
                          <option value="">
                            {!selectedTripId
                              ? "اختر الرحلة أولاً"
                              : loadingHotels
                                ? "جاري تحميل الفنادق..."
                                : hotels.length ===
                                  0
                                  ? "لا توجد فنادق لهذه الرحلة"
                                  : "اختر الفندق"}
                          </option>

                          {hotels.map(
                            (
                              hotel,
                              index,
                            ) => (
                              <option
                                key={
                                  hotel?._id
                                    ? String(
                                      hotel._id,
                                    )
                                    : `hotel-${index}`
                                }
                                value={
                                  hotel?._id ||
                                  ""
                                }
                              >
                                {hotel?.name ||
                                  "فندق بدون اسم"}

                                {hotel?.city
                                  ? ` — ${hotel.city}`
                                  : ""}
                              </option>
                            ),
                          )}
                        </select>

                        {loadingHotels ? (
                          <Loader2
                            size={15}
                            className="
                              absolute
                              left-3
                              top-1/2
                              -translate-y-1/2
                              animate-spin
                              text-blue-400
                            "
                          />
                        ) : (
                          <ChevronDown
                            size={15}
                            className="
                              pointer-events-none
                              absolute
                              left-3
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
                      <label className="mb-2 flex items-center gap-2 text-xs font-bold text-slate-700">
                        <BedDouble
                          size={14}
                          className="text-violet-500"
                        />

                        الغرفة
                      </label>

                      <div className="relative">
                        <select
                          value={
                            selectedRoomId
                          }
                          onChange={
                            handleRoomChange
                          }
                          disabled={
                            !selectedTripId ||
                            !selectedHotelId ||
                            saving
                          }
                          className="
                            h-11
                            w-full
                            appearance-none
                            rounded-xl
                            border
                            border-slate-200
                            bg-white
                            px-3
                            pl-10
                            text-xs
                            text-slate-700
                            outline-none
                            transition
                            focus:border-blue-400
                            focus:ring-2
                            focus:ring-blue-50
                            disabled:bg-slate-50
                          "
                        >
                          <option value="">
                            {!selectedTripId
                              ? "اختر الرحلة أولاً"
                              : !selectedHotelId
                                ? "اختر الفندق أولاً"
                                : hotelRooms.length ===
                                  0
                                  ? "لا توجد غرف لهذا الفندق"
                                  : "اختر الغرفة"}
                          </option>

                          {hotelRooms.map(
                            (room) => {
                              const occupied =
                                Number(
                                  room.currentOccupancy ||
                                  0,
                                );

                              const capacity =
                                Number(
                                  room.capacity ||
                                  0,
                                );

                              return (
                                <option
                                  key={
                                    room._id
                                  }
                                  value={
                                    room._id
                                  }
                                >
                                  {getRoomLabel(
                                    room,
                                  )}{" "}
                                  —{" "}
                                  {occupied}/
                                  {
                                    capacity
                                  }
                                </option>
                              );
                            },
                          )}
                        </select>

                        <ChevronDown
                          size={15}
                          className="
                            pointer-events-none
                            absolute
                            left-3
                            top-1/2
                            -translate-y-1/2
                            text-slate-400
                          "
                        />
                      </div>
                    </div>
                  </div>
                </section>

                {/* =================================================
                    ERROR
                ================================================= */}

                {error && (
                  <div className="flex items-start gap-3 rounded-2xl border border-red-100 bg-red-50 p-4">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-red-100 text-red-500">
                      <AlertCircle size={15} />
                    </div>

                    <div>
                      <p className="text-xs font-bold text-red-700">
                        حدث خطأ
                      </p>

                      <p className="mt-1 text-[10px] leading-5 text-red-600">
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
          <div className="shrink-0 border-t border-slate-100 bg-white px-6 py-4">
            <div className="flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={close}
                disabled={saving}
                className="
                  flex
                  h-11
                  items-center
                  justify-center
                  rounded-xl
                  border
                  border-slate-200
                  bg-white
                  px-6
                  text-xs
                  font-bold
                  text-slate-600
                  transition
                  hover:bg-slate-50
                  hover:text-slate-800
                  disabled:opacity-50
                "
              >
                إلغاء
              </button>

              <button
                type="button"
                onClick={save}
                disabled={!canSave}
                className="
                  flex
                  h-11
                  items-center
                  justify-center
                  gap-2
                  rounded-xl
                  bg-blue-600
                  px-7
                  text-xs
                  font-bold
                  text-white
                  shadow-sm
                  transition
                  hover:bg-blue-700
                  disabled:cursor-not-allowed
                  disabled:bg-slate-200
                  disabled:text-slate-400
                "
              >
                {saving ? (
                  <>
                    <Loader2
                      size={15}
                      className="animate-spin"
                    />

                    جاري الحفظ...
                  </>
                ) : (
                  <>
                    <Check size={15} />

                    حفظ التغيير
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}