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
} from "lucide-react";

import Swal from "sweetalert2";

import api from "../../api";

export default function CustomerTripRoomModal({ customer, close, onSaved }) {
  // =====================================================
  // CURRENT VALUES
  // =====================================================

  const currentTripId = customer?.tripId?._id || customer?.tripId || "";

  const currentRoomId = customer?.roomId?._id || customer?.roomId || "";

  const currentHotelData =
    customer?.roomId?.hotelId && typeof customer.roomId.hotelId === "object"
      ? customer.roomId.hotelId
      : null;

  const currentHotelId =
    currentHotelData?._id || customer?.roomId?.hotelId || "";

  // =====================================================
  // STATES
  // =====================================================

  const [trips, setTrips] = useState([]);
  const [hotels, setHotels] = useState([]);
  const [rooms, setRooms] = useState([]);

  const [selectedTripId, setSelectedTripId] = useState(
    String(currentTripId || ""),
  );

  const [selectedHotelId, setSelectedHotelId] = useState(
    String(currentHotelId || ""),
  );

  const [selectedRoomId, setSelectedRoomId] = useState(
    String(currentRoomId || ""),
  );

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // =====================================================
  // LOAD DATA
  // =====================================================

  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        setError("");

        const [tripsResponse, hotelsResponse, roomsResponse] =
          await Promise.all([
            api.get("/trips"),
            api.get("/hotels"),
            api.get("/rooms"),
          ]);

        const tripsData = Array.isArray(tripsResponse.data)
          ? tripsResponse.data
          : [];

        let hotelsData = Array.isArray(hotelsResponse.data)
          ? hotelsResponse.data
          : [];

        const roomsData = Array.isArray(roomsResponse.data)
          ? roomsResponse.data
          : [];

        // =================================================
        // MAKE SURE CURRENT HOTEL EXISTS
        // =================================================

        if (
          currentHotelData?._id &&
          !hotelsData.some(
            (hotel) => String(hotel._id) === String(currentHotelData._id),
          )
        ) {
          hotelsData = [currentHotelData, ...hotelsData];
        }

        setTrips(tripsData);
        setHotels(hotelsData);
        setRooms(roomsData);

        // =================================================
        // RESTORE CURRENT SELECTIONS
        // =================================================

        setSelectedTripId(String(currentTripId || ""));

        setSelectedHotelId(String(currentHotelId || ""));

        setSelectedRoomId(String(currentRoomId || ""));
      } catch (err) {
        setError(
          err.response?.data?.message ||
            err.message ||
            "تعذر تحميل الرحلات والفنادق والغرف",
        );
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [customer]);

  // =====================================================
  // CURRENT TRIP
  // =====================================================

  const currentTrip = useMemo(() => {
    return trips.find((trip) => String(trip._id) === String(currentTripId));
  }, [trips, currentTripId]);

  // =====================================================
  // CURRENT HOTEL
  // =====================================================

  const currentHotel = useMemo(() => {
    const foundHotel = hotels.find(
      (hotel) => String(hotel._id) === String(currentHotelId),
    );

    if (foundHotel) {
      return foundHotel;
    }

    if (currentHotelData) {
      return currentHotelData;
    }

    return null;
  }, [hotels, currentHotelId, currentHotelData]);

  // =====================================================
  // CURRENT ROOM
  // =====================================================

  const currentRoom = useMemo(() => {
    return rooms.find((room) => String(room._id) === String(currentRoomId));
  }, [rooms, currentRoomId]);

  // =====================================================
  // ROOMS OF SELECTED HOTEL
  // =====================================================

  // =====================================================
  // ROOMS OF SELECTED TRIP + SELECTED HOTEL
  // =====================================================

  const hotelRooms = useMemo(() => {
    if (!selectedTripId || !selectedHotelId) {
      return [];
    }

    return rooms
      .filter((room) => {
        // ROOM TRIP ID
        const roomTripId = room?.tripId?._id || room?.tripId || "";

        // ROOM HOTEL ID
        const roomHotelId = room?.hotelId?._id || room?.hotelId || "";

        return (
          String(roomTripId) === String(selectedTripId) &&
          String(roomHotelId) === String(selectedHotelId)
        );
      })
      .sort((a, b) => Number(a.number || 0) - Number(b.number || 0));
  }, [rooms, selectedTripId, selectedHotelId]);

  // =====================================================
  // TRIP CHANGE
  // =====================================================

  const handleTripChange = (event) => {
    setSelectedTripId(event.target.value);
    setError("");
  };

  // =====================================================
  // HOTEL CHANGE
  // =====================================================

  const handleHotelChange = (event) => {
    const value = event.target.value;

    setSelectedHotelId(value);

    // Changing hotel means the old room
    // cannot remain selected.
    setSelectedRoomId("");

    setError("");
  };

  // =====================================================
  // ROOM CHANGE
  // =====================================================

  const handleRoomChange = (event) => {
    setSelectedRoomId(event.target.value);
    setError("");
  };

  // =====================================================
  // CHECK CHANGES
  // =====================================================

  const hasChanges =
    String(selectedTripId || "") !== String(currentTripId || "") ||
    String(selectedHotelId || "") !== String(currentHotelId || "") ||
    String(selectedRoomId || "") !== String(currentRoomId || "");

  // =====================================================
  // SAVE
  // =====================================================

  const save = async () => {
    if (saving) {
      return;
    }

    if (!selectedTripId) {
      setError("يجب اختيار الرحلة");
      return;
    }

    if (!selectedHotelId) {
      setError("يجب اختيار الفندق");
      return;
    }

    if (!selectedRoomId) {
      setError("يجب اختيار الغرفة");
      return;
    }

    try {
      setSaving(true);
      setError("");

      await api.put(`/customers/${customer._id}`, {
        tripId: selectedTripId,
        roomId: selectedRoomId,
      });

      await Swal.fire({
        icon: "success",
        title: "تم التغيير",
        text: "تم تغيير الرحلة والفندق والغرفة بنجاح",
        confirmButtonText: "حسناً",
        confirmButtonColor: "#2563eb",
      });

      if (onSaved) {
        await onSaved();
      }

      close();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "حدث خطأ أثناء تغيير الرحلة والغرفة",
      );
    } finally {
      setSaving(false);
    }
  };

  // =====================================================
  // DISPLAY HELPERS
  // =====================================================

  const getTripName = (trip) => {
    if (!trip) {
      return "بدون اسم";
    }

    return (
      trip.name ||
      `${trip.departureAirport || ""} → ${trip.arrivalAirport || ""}`.trim() ||
      "رحلة بدون اسم"
    );
  };

  const getRoomLabel = (room) => {
    if (!room) {
      return "";
    }

    return `غرفة ${room.number}${room.type ? ` — ${room.type}` : ""}`;
  };

  // =====================================================
  // RETURN
  // =====================================================

  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/40 p-4 backdrop-blur-[2px]"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !saving) {
          close();
        }
      }}
    >
      <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
        {/* =================================================
            HEADER
        ================================================= */}

        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              تغيير الرحلة والإقامة
            </h2>

            <p className="mt-1 text-[11px] text-slate-400">
              اختر الرحلة والفندق والغرفة الجديدة
            </p>
          </div>

          <button
            type="button"
            onClick={close}
            disabled={saving}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"
          >
            <X size={17} />
          </button>
        </div>

        {/* =================================================
            BODY
        ================================================= */}

        <div className="max-h-[70vh] overflow-y-auto px-5 py-5">
          {loading ? (
            <div className="flex min-h-[220px] flex-col items-center justify-center">
              <Loader2 size={25} className="animate-spin text-blue-500" />

              <p className="mt-3 text-xs text-slate-400">
                جاري تحميل البيانات...
              </p>
            </div>
          ) : (
            <>
              {/* =================================================
                  CURRENT LOCATION
              ================================================= */}

              <div className="mb-5 rounded-xl border border-blue-100 bg-blue-50/60 p-3">
                <div className="mb-2 flex items-center gap-2">
                  <AlertCircle size={14} className="text-blue-500" />

                  <p className="text-[11px] font-bold text-blue-700">
                    الوضع الحالي
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  <div className="rounded-lg bg-white px-3 py-2">
                    <p className="text-[9px] text-slate-400">الرحلة الحالية</p>

                    <p className="mt-0.5 truncate text-[10px] font-semibold text-slate-700">
                      {getTripName(currentTrip)}
                    </p>
                  </div>

                  <div className="rounded-lg bg-white px-3 py-2">
                    <p className="text-[9px] text-slate-400">الفندق الحالي</p>

                    <p className="mt-0.5 truncate text-[10px] font-semibold text-slate-700">
                      {currentHotel?.name || "غير محدد"}
                    </p>
                  </div>

                  <div className="rounded-lg bg-white px-3 py-2">
                    <p className="text-[9px] text-slate-400">الغرفة الحالية</p>

                    <p className="mt-0.5 truncate text-[10px] font-semibold text-slate-700">
                      {currentRoom ? getRoomLabel(currentRoom) : "غير محددة"}
                    </p>
                  </div>
                </div>
              </div>

              {/* =================================================
                  TRIP
              ================================================= */}

              <div className="mb-4">
                <label className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold text-slate-700">
                  <Plane size={13} className="text-blue-500" />
                  الرحلة
                </label>

                <div className="relative">
                  <select
                    value={selectedTripId}
                    onChange={handleTripChange}
                    disabled={saving}
                    className="h-10 w-full appearance-none rounded-xl border border-slate-200 bg-white px-3 pl-9 text-xs text-slate-700 outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-50 disabled:bg-slate-50"
                  >
                    <option value="">اختر الرحلة</option>

                    {trips.map((trip) => (
                      <option key={trip._id} value={trip._id}>
                        {getTripName(trip)}
                      </option>
                    ))}
                  </select>

                  <ChevronDown
                    size={14}
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                </div>
              </div>

              {/* =================================================
                  HOTEL
              ================================================= */}

              <div className="mb-4">
                <label className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold text-slate-700">
                  <Building2 size={13} className="text-amber-500" />
                  الفندق
                </label>

                <div className="relative">
                  <select
                    value={selectedHotelId}
                    onChange={handleHotelChange}
                    disabled={saving}
                    className="h-10 w-full appearance-none rounded-xl border border-slate-200 bg-white px-3 pl-9 text-xs text-slate-700 outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-50 disabled:bg-slate-50"
                  >
                    <option value="">اختر الفندق</option>

                    {hotels.map((hotel) => (
                      <option key={hotel._id} value={hotel._id}>
                        {hotel.name}
                        {hotel.city ? ` — ${hotel.city}` : ""}
                      </option>
                    ))}
                  </select>

                  <ChevronDown
                    size={14}
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                </div>
              </div>

              {/* =================================================
                  ROOM
              ================================================= */}

              <div className="mb-2">
                <label className="mb-1.5 flex items-center gap-1.5 text-[11px] font-bold text-slate-700">
                  <BedDouble size={13} className="text-violet-500" />
                  الغرفة
                </label>

                <div className="relative">
                  <select
                    value={selectedRoomId}
                    onChange={handleRoomChange}
                    disabled={!selectedHotelId || saving}
                    className="h-10 w-full appearance-none rounded-xl border border-slate-200 bg-white px-3 pl-9 text-xs text-slate-700 outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-50 disabled:bg-slate-50 disabled:text-slate-400"
                  >
                    <option value="">
                      {!selectedHotelId
                        ? "اختر الفندق أولاً"
                        : hotelRooms.length === 0
                          ? "لا توجد غرف لهذا الفندق"
                          : "اختر الغرفة"}
                    </option>

                    {hotelRooms.map((room) => (
                      <option key={room._id} value={room._id}>
                        {getRoomLabel(room)}
                      </option>
                    ))}
                  </select>

                  <ChevronDown
                    size={14}
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                </div>
              </div>

              {/* ERROR */}

              {error && (
                <div className="mt-4 flex items-start gap-2 rounded-xl border border-red-100 bg-red-50 px-3 py-2.5 text-[10px] text-red-600">
                  <AlertCircle size={13} className="mt-0.5 shrink-0" />

                  <span>{error}</span>
                </div>
              )}
            </>
          )}
        </div>

        {/* =================================================
            FOOTER
        ================================================= */}

        {!loading && (
          <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/50 px-5 py-3">
            <button
              type="button"
              onClick={close}
              disabled={saving}
              className="rounded-lg px-4 py-2 text-[11px] font-semibold text-slate-500 transition hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"
            >
              إلغاء
            </button>

            <button
              type="button"
              onClick={save}
              disabled={
                saving ||
                !selectedTripId ||
                !selectedHotelId ||
                !selectedRoomId ||
                !hasChanges
              }
              className="flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-[11px] font-bold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
            >
              {saving ? (
                <>
                  <Loader2 size={13} className="animate-spin" />
                  جاري الحفظ...
                </>
              ) : (
                <>
                  <Check size={13} strokeWidth={2.5} />
                  حفظ التغيير
                </>
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}