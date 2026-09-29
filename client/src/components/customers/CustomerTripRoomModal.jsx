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
  UserRound,
  Plus,
  ArrowRight,
  RefreshCw,
} from "lucide-react";

import Swal from "sweetalert2";

import api from "../../api";

export default function CustomerTripRoomModal({ customer, close, onSaved }) {
  // =====================================================
  // CURRENT VALUES
  // =====================================================

  const currentTripId = customer?.tripId?._id || customer?.tripId || "";

  const currentRoomId = customer?.roomId?._id || customer?.roomId || "";

  const currentAccountId =
    customer?.accountId?._id || customer?.accountId || "";

  const responsibleCustomerId =
    customer?.accountId?.responsibleCustomerId?._id ||
    customer?.accountId?.responsibleCustomerId ||
    "";

  const isResponsible = String(responsibleCustomerId) === String(customer?._id);

  // =====================================================
  // STATES
  // =====================================================

  const [trips, setTrips] = useState([]);
  const [hotels, setHotels] = useState([]);
  const [rooms, setRooms] = useState([]);

  const [destinationAccounts, setDestinationAccounts] = useState([]);

  const [selectedTripId, setSelectedTripId] = useState(
    String(currentTripId || ""),
  );

  const [selectedHotelId, setSelectedHotelId] = useState("");

  const [selectedRoomId, setSelectedRoomId] = useState(
    String(currentRoomId || ""),
  );

  // =====================================================
  // MOVE MODE
  // =====================================================

  const [moveMode, setMoveMode] = useState("same");

  const [accountDestinationMode, setAccountDestinationMode] =
    useState("existing");

  const [selectedAccountId, setSelectedAccountId] = useState("");

  // =====================================================
  // NEW ACCOUNT
  // =====================================================

  const [newAccountType, setNewAccountType] = useState("solo");

  const [newAccountPhone, setNewAccountPhone] = useState("");

  const [newAccountNote, setNewAccountNote] = useState("");

  // =====================================================
  // LOADING
  // =====================================================

  const [loading, setLoading] = useState(true);
  const [loadingHotels, setLoadingHotels] = useState(false);
  const [loadingAccounts, setLoadingAccounts] = useState(false);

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

        const [tripsResponse, roomsResponse] = await Promise.all([
          api.get("/trips"),
          api.get("/rooms"),
        ]);

        const tripsData = Array.isArray(tripsResponse.data)
          ? tripsResponse.data
          : [];

        const roomsData = Array.isArray(roomsResponse.data)
          ? roomsResponse.data
          : [];

        setTrips(tripsData);
        setRooms(roomsData);

        setSelectedTripId(String(currentTripId || ""));

        // =====================================================
        // FIX:
        // FIND CURRENT HOTEL FROM THE CURRENT ROOM
        // =====================================================

        const currentRoomFromResponse = roomsData.find(
          (room) => String(room?._id) === String(currentRoomId),
        );

        const hotelIdFromCurrentRoom =
          currentRoomFromResponse?.hotelId?._id ||
          currentRoomFromResponse?.hotelId ||
          "";

        setSelectedHotelId(String(hotelIdFromCurrentRoom || ""));

        setSelectedRoomId(String(currentRoomId || ""));
      } catch (err) {
        console.error("LOAD TRIP ROOM DATA ERROR:", err);

        setError(
          err.response?.data?.message || err.message || "تعذر تحميل البيانات",
        );
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [customer]);

  // =====================================================
  // LOAD HOTELS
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

        const response = await api.get(`/hotels/trip/${selectedTripId}`);

        const data = Array.isArray(response.data) ? response.data : [];

        const hotelsData = data.map((item) => item?.hotel).filter(Boolean);

        setHotels(hotelsData);

        const hotelExists = hotelsData.some(
          (hotel) => String(hotel?._id) === String(selectedHotelId),
        );

        if (!hotelExists) {
          setSelectedHotelId("");
          setSelectedRoomId("");
        }
      } catch (err) {
        console.error("LOAD TRIP HOTELS ERROR:", err);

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
  // LOAD DESTINATION ACCOUNTS
  // =====================================================

  useEffect(() => {
    const loadDestinationAccounts = async () => {
      const isDifferentTrip = String(selectedTripId) !== String(currentTripId);

      if (!selectedTripId || !isDifferentTrip || moveMode !== "customer") {
        setDestinationAccounts([]);
        setSelectedAccountId("");
        return;
      }

      if (accountDestinationMode !== "existing") {
        setDestinationAccounts([]);
        setSelectedAccountId("");
        return;
      }

      try {
        setLoadingAccounts(true);
        setError("");

        const response = await api.get(`/accounts/trip/${selectedTripId}`);

        const data = Array.isArray(response.data) ? response.data : [];

        setDestinationAccounts(data);
        setSelectedAccountId("");
      } catch (err) {
        console.error("LOAD DESTINATION ACCOUNTS ERROR:", err);

        setDestinationAccounts([]);
        setSelectedAccountId("");

        setError(
          err.response?.data?.message ||
            err.message ||
            "تعذر تحميل حسابات الرحلة الجديدة",
        );
      } finally {
        setLoadingAccounts(false);
      }
    };

    loadDestinationAccounts();
  }, [selectedTripId, currentTripId, moveMode, accountDestinationMode]);

  // =====================================================
  // CURRENT TRIP
  // =====================================================

  const currentTrip = useMemo(() => {
    return trips.find((trip) => String(trip._id) === String(currentTripId));
  }, [trips, currentTripId]);

  // =====================================================
  // CURRENT ROOM
  // =====================================================

  const currentRoom = useMemo(() => {
    return rooms.find((room) => String(room._id) === String(currentRoomId));
  }, [rooms, currentRoomId]);

  // =====================================================
  // CURRENT HOTEL ID
  // =====================================================

  const currentHotelId = useMemo(() => {
    if (!currentRoom) {
      return "";
    }

    return currentRoom?.hotelId?._id || currentRoom?.hotelId || "";
  }, [currentRoom]);

  // =====================================================
  // CURRENT HOTEL
  // =====================================================

  const currentHotel = useMemo(() => {
    if (!currentHotelId) {
      return null;
    }

    return (
      hotels.find((hotel) => String(hotel?._id) === String(currentHotelId)) ||
      null
    );
  }, [hotels, currentHotelId]);

  // =====================================================
  // ROOMS
  // =====================================================

  const hotelRooms = useMemo(() => {
    if (!selectedTripId || !selectedHotelId) {
      return [];
    }

    return rooms
      .filter((room) => {
        const roomTripId = room?.tripId?._id || room?.tripId || "";

        const roomHotelId = room?.hotelId?._id || room?.hotelId || "";

        return (
          String(roomTripId) === String(selectedTripId) &&
          String(roomHotelId) === String(selectedHotelId)
        );
      })
      .sort((a, b) => Number(a.number || 0) - Number(b.number || 0));
  }, [rooms, selectedTripId, selectedHotelId]);

  // =====================================================
  // DIFFERENT TRIP
  // =====================================================

  const isDifferentTrip =
    String(selectedTripId || "") !== String(currentTripId || "");

  // =====================================================
  // TRIP CHANGE
  // =====================================================

  const handleTripChange = (event) => {
    const value = event.target.value;

    setSelectedTripId(value);
    setSelectedHotelId("");
    setSelectedRoomId("");
    setSelectedAccountId("");
    setError("");

    if (String(value) === String(currentTripId)) {
      setMoveMode("same");
    } else {
      if (isResponsible) {
        setMoveMode("account");
      } else {
        setMoveMode("");
      }
    }
  };

  // =====================================================
  // MOVE MODE
  // =====================================================

  const handleMoveModeChange = (mode) => {
    setMoveMode(mode);
    setSelectedAccountId("");
    setAccountDestinationMode("existing");
    setError("");
  };

  // =====================================================
  // ACCOUNT DESTINATION
  // =====================================================

  const handleAccountDestinationModeChange = (mode) => {
    setAccountDestinationMode(mode);
    setSelectedAccountId("");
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
    setSelectedRoomId(event.target.value);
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
      `${trip.departureAirport || ""} → ${trip.arrivalAirport || ""}`.trim() ||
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

    return `غرفة ${room.number}${room.type ? ` — ${room.type}` : ""}`;
  };

  // =====================================================
  // ACCOUNT LABEL
  // =====================================================

  const getAccountLabel = (account) => {
    if (!account) {
      return "حساب";
    }

    const responsible = account.responsibleCustomerId;

    let responsibleName = "";

    if (responsible && typeof responsible === "object") {
      responsibleName = `${responsible.arFirstName || ""} ${
        responsible.arLastName || ""
      }`.trim();
    }

    const type = account.type === "family" ? "عائلي" : "فردي";

    if (responsibleName) {
      return `${type} — ${responsibleName}`;
    }

    return `${type} — ${String(account._id).slice(-6)}`;
  };

  // =====================================================
  // VALIDATION
  // =====================================================

  const validate = () => {
    if (!selectedTripId) {
      setError("يجب اختيار الرحلة");
      return false;
    }

    if (isDifferentTrip) {
      if (!moveMode) {
        setError("يجب اختيار طريقة نقل العميل");
        return false;
      }

      if (moveMode === "customer") {
        if (accountDestinationMode === "existing" && !selectedAccountId) {
          setError("يجب اختيار الحساب الجديد");
          return false;
        }
      }
    }

    if (!selectedHotelId) {
      setError("يجب اختيار الفندق");
      return false;
    }

    if (!selectedRoomId) {
      setError("يجب اختيار الغرفة");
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

      if (!isDifferentTrip) {
        await api.put(`/customers/${customer._id}`, {
          tripId: selectedTripId,
          roomId: selectedRoomId,
        });
      } else {
        if (moveMode === "account") {
          await api.put(`/accounts/${currentAccountId}/move-trip`, {
            tripId: selectedTripId,
            customerId: customer._id,
            roomId: selectedRoomId,
          });
        } else if (moveMode === "customer") {
          const payload = {
            tripId: selectedTripId,
            roomId: selectedRoomId,
          };

          if (accountDestinationMode === "existing") {
            payload.accountId = selectedAccountId;
          } else {
            payload.createAccount = true;
            payload.accountType = newAccountType;
            payload.accountPhone = newAccountPhone;
            payload.accountNote = newAccountNote;
          }

          await api.put(`/customers/${customer._id}/move-trip`, payload);
        }
      }

      await Swal.fire({
        icon: "success",
        title: "تم التغيير",
        text: isDifferentTrip
          ? "تم نقل العميل وتحديث الإقامة بنجاح"
          : "تم تغيير الإقامة بنجاح",
        confirmButtonText: "حسناً",
        confirmButtonColor: "#2563eb",
        customClass: {
          popup: "rounded-3xl",
          confirmButton: "rounded-xl px-6 py-2.5",
        },
      });

      if (onSaved) {
        await onSaved();
      }

      close();
    } catch (err) {
      console.error("CHANGE CUSTOMER TRIP ROOM ERROR:", err);

      setError(
        err.response?.data?.message ||
          err.response?.data?.error ||
          err.message ||
          "حدث خطأ أثناء تغيير الرحلة",
      );
    } finally {
      setSaving(false);
    }
  };

  // =====================================================
  // CHANGES
  // =====================================================

  const hasBasicChanges =
    String(selectedTripId || "") !== String(currentTripId || "") ||
    String(selectedHotelId || "") !== String(currentHotelId || "") ||
    String(selectedRoomId || "") !== String(currentRoomId || "");

  const hasMoveSelection = !isDifferentTrip || !!moveMode;

  const canSave =
    !saving &&
    !!selectedTripId &&
    !!selectedHotelId &&
    !!selectedRoomId &&
    hasBasicChanges &&
    hasMoveSelection &&
    (!isDifferentTrip ||
      moveMode !== "customer" ||
      accountDestinationMode === "new" ||
      !!selectedAccountId);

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
        if (event.target === event.currentTarget && !saving) {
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
                <Loader2 size={28} className="animate-spin text-blue-500" />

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
                    <div className="rounded-xl border border-white bg-white p-3">
                      <p className="text-[10px] font-medium text-slate-400">
                        الرحلة الحالية
                      </p>

                      <p className="mt-1 text-xs font-bold text-slate-700">
                        {getTripName(currentTrip)}
                      </p>
                    </div>

                    <div className="rounded-xl border border-white bg-white p-3">
                      <p className="text-[10px] font-medium text-slate-400">
                        الفندق الحالي
                      </p>

                      <p className="mt-1 text-xs font-bold text-slate-700">
                        {currentHotel?.name || "غير محدد"}
                      </p>
                    </div>

                    <div className="rounded-xl border border-white bg-white p-3">
                      <p className="text-[10px] font-medium text-slate-400">
                        الغرفة الحالية
                      </p>

                      <p className="mt-1 text-xs font-bold text-slate-700">
                        {currentRoom ? getRoomLabel(currentRoom) : "غير محددة"}
                      </p>
                    </div>
                  </div>
                </section>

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
                        <Plane size={14} className="text-blue-500" />
                        الرحلة
                      </label>

                      <div className="relative">
                        <select
                          value={selectedTripId}
                          onChange={handleTripChange}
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
                          <option value="">اختر الرحلة</option>

                          {trips.map((trip) => (
                            <option key={trip._id} value={trip._id}>
                              {getTripName(trip)}
                            </option>
                          ))}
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
                        MOVE MODE
                    ================================================= */}

                    {isDifferentTrip && (
                      <div className="mb-6">
                        <div className="mb-3 flex items-center gap-2">
                          <RefreshCw size={14} className="text-orange-500" />

                          <p className="text-xs font-bold text-slate-700">
                            طريقة النقل
                          </p>
                        </div>

                        {isResponsible ? (
                          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4">
                            <div className="flex items-start gap-3">
                              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-600">
                                <Users size={17} />
                              </div>

                              <div>
                                <p className="text-xs font-bold text-amber-800">
                                  هذا العميل مسؤول عن الحساب
                                </p>

                                <p className="mt-1.5 text-[10px] leading-5 text-amber-700">
                                  عند نقله إلى رحلة أخرى، سيتم نقل الحساب
                                  بالكامل وجميع المعتمرين المرتبطين به.
                                </p>

                                <div className="mt-3 flex items-center gap-2 rounded-xl bg-white px-3 py-2.5">
                                  <Check size={14} className="text-green-500" />

                                  <span className="text-[10px] font-semibold text-slate-700">
                                    سيتم نقل الحساب بالكامل
                                  </span>
                                </div>
                              </div>
                            </div>
                          </div>
                        ) : (
                          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                            {/* CUSTOMER ONLY */}

                            <button
                              type="button"
                              disabled={saving}
                              onClick={() => handleMoveModeChange("customer")}
                              className={`
                                rounded-2xl
                                border
                                p-4
                                text-right
                                transition
                                ${
                                  moveMode === "customer"
                                    ? "border-blue-400 bg-blue-50"
                                    : "border-slate-200 bg-white hover:border-blue-200"
                                }
                              `}
                            >
                              <div className="flex items-center gap-3">
                                <div
                                  className={`
                                    flex
                                    h-10
                                    w-10
                                    shrink-0
                                    items-center
                                    justify-center
                                    rounded-xl
                                    ${
                                      moveMode === "customer"
                                        ? "bg-blue-100 text-blue-600"
                                        : "bg-slate-100 text-slate-500"
                                    }
                                  `}
                                >
                                  <UserRound size={18} />
                                </div>

                                <div className="flex-1">
                                  <p className="text-xs font-bold text-slate-800">
                                    نقل العميل فقط
                                  </p>

                                  <p className="mt-1 text-[10px] leading-4 text-slate-400">
                                    يبقى باقي أعضاء الحساب في الرحلة الحالية
                                  </p>
                                </div>

                                {moveMode === "customer" && (
                                  <Check size={17} className="text-blue-600" />
                                )}
                              </div>
                            </button>

                            {/* WHOLE ACCOUNT */}

                            <button
                              type="button"
                              disabled={saving}
                              onClick={() => handleMoveModeChange("account")}
                              className={`
                                rounded-2xl
                                border
                                p-4
                                text-right
                                transition
                                ${
                                  moveMode === "account"
                                    ? "border-purple-400 bg-purple-50"
                                    : "border-slate-200 bg-white hover:border-purple-200"
                                }
                              `}
                            >
                              <div className="flex items-center gap-3">
                                <div
                                  className={`
                                    flex
                                    h-10
                                    w-10
                                    shrink-0
                                    items-center
                                    justify-center
                                    rounded-xl
                                    ${
                                      moveMode === "account"
                                        ? "bg-purple-100 text-purple-600"
                                        : "bg-slate-100 text-slate-500"
                                    }
                                  `}
                                >
                                  <Users size={18} />
                                </div>

                                <div className="flex-1">
                                  <p className="text-xs font-bold text-slate-800">
                                    نقل الحساب بالكامل
                                  </p>

                                  <p className="mt-1 text-[10px] leading-4 text-slate-400">
                                    سيتم نقل العميل وجميع أفراد الحساب
                                  </p>
                                </div>

                                {moveMode === "account" && (
                                  <Check
                                    size={17}
                                    className="text-purple-600"
                                  />
                                )}
                              </div>
                            </button>
                          </div>
                        )}
                      </div>
                    )}

                    {/* =================================================
                        DESTINATION ACCOUNT
                    ================================================= */}

                    {isDifferentTrip && moveMode === "customer" && (
                      <div className="mb-6">
                        <div className="mb-3 flex items-center gap-2">
                          <Users size={14} className="text-blue-500" />

                          <p className="text-xs font-bold text-slate-700">
                            الحساب في الرحلة الجديدة
                          </p>
                        </div>

                        <div className="mb-3 grid grid-cols-2 gap-3">
                          <button
                            type="button"
                            disabled={saving}
                            onClick={() =>
                              handleAccountDestinationModeChange("existing")
                            }
                            className={`
                                rounded-xl
                                border
                                px-4
                                py-3
                                text-xs
                                font-bold
                                transition
                                ${
                                  accountDestinationMode === "existing"
                                    ? "border-blue-400 bg-blue-50 text-blue-700"
                                    : "border-slate-200 bg-white text-slate-500 hover:border-blue-200"
                                }
                              `}
                          >
                            حساب موجود
                          </button>

                          <button
                            type="button"
                            disabled={saving}
                            onClick={() =>
                              handleAccountDestinationModeChange("new")
                            }
                            className={`
                                flex
                                items-center
                                justify-center
                                gap-2
                                rounded-xl
                                border
                                px-4
                                py-3
                                text-xs
                                font-bold
                                transition
                                ${
                                  accountDestinationMode === "new"
                                    ? "border-green-400 bg-green-50 text-green-700"
                                    : "border-slate-200 bg-white text-slate-500 hover:border-green-200"
                                }
                              `}
                          >
                            <Plus size={14} />
                            إنشاء حساب
                          </button>
                        </div>

                        {/* EXISTING ACCOUNT */}

                        {accountDestinationMode === "existing" && (
                          <div className="relative">
                            <select
                              value={selectedAccountId}
                              onChange={(event) => {
                                setSelectedAccountId(event.target.value);
                                setError("");
                              }}
                              disabled={saving || loadingAccounts}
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
                                "
                            >
                              <option value="">
                                {loadingAccounts
                                  ? "جاري تحميل الحسابات..."
                                  : destinationAccounts.length === 0
                                    ? "لا توجد حسابات في هذه الرحلة"
                                    : "اختر الحساب"}
                              </option>

                              {destinationAccounts.map((account) => (
                                <option key={account._id} value={account._id}>
                                  {getAccountLabel(account)}
                                </option>
                              ))}
                            </select>

                            {loadingAccounts ? (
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
                        )}

                        {/* NEW ACCOUNT */}

                        {accountDestinationMode === "new" && (
                          <div className="space-y-4 rounded-2xl border border-green-100 bg-green-50/50 p-4">
                            <div>
                              <label className="mb-2 block text-[10px] font-bold text-slate-600">
                                نوع الحساب
                              </label>

                              <select
                                value={newAccountType}
                                onChange={(event) =>
                                  setNewAccountType(event.target.value)
                                }
                                disabled={saving}
                                className="
                                    h-10
                                    w-full
                                    rounded-xl
                                    border
                                    border-slate-200
                                    bg-white
                                    px-3
                                    text-xs
                                    outline-none
                                    focus:border-green-400
                                  "
                              >
                                <option value="solo">فردي</option>

                                <option value="family">عائلي</option>
                              </select>
                            </div>

                            <div>
                              <label className="mb-2 block text-[10px] font-bold text-slate-600">
                                الهاتف
                              </label>

                              <input
                                type="text"
                                value={newAccountPhone}
                                onChange={(event) =>
                                  setNewAccountPhone(event.target.value)
                                }
                                disabled={saving}
                                placeholder="رقم الهاتف"
                                className="
                                    h-10
                                    w-full
                                    rounded-xl
                                    border
                                    border-slate-200
                                    bg-white
                                    px-3
                                    text-xs
                                    outline-none
                                    focus:border-green-400
                                  "
                              />
                            </div>

                            <div>
                              <label className="mb-2 block text-[10px] font-bold text-slate-600">
                                ملاحظة
                              </label>

                              <textarea
                                value={newAccountNote}
                                onChange={(event) =>
                                  setNewAccountNote(event.target.value)
                                }
                                disabled={saving}
                                placeholder="ملاحظة اختيارية"
                                rows={3}
                                className="
                                    w-full
                                    resize-none
                                    rounded-xl
                                    border
                                    border-slate-200
                                    bg-white
                                    px-3
                                    py-2.5
                                    text-xs
                                    outline-none
                                    focus:border-green-400
                                  "
                              />
                            </div>

                            <div className="flex items-center gap-2 rounded-xl bg-white px-3 py-2.5">
                              <Check size={13} className="text-green-500" />

                              <p className="text-[10px] text-slate-500">
                                سيكون هذا العميل مسؤول عن الحساب الجديد.
                              </p>
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {/* =================================================
                        HOTEL
                    ================================================= */}

                    <div className="mb-5">
                      <label className="mb-2 flex items-center gap-2 text-xs font-bold text-slate-700">
                        <Building2 size={14} className="text-amber-500" />
                        الفندق
                      </label>

                      <div className="relative">
                        <select
                          value={selectedHotelId}
                          onChange={handleHotelChange}
                          disabled={!selectedTripId || loadingHotels || saving}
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
                                : hotels.length === 0
                                  ? "لا توجد فنادق لهذه الرحلة"
                                  : "اختر الفندق"}
                          </option>

                          {hotels.map((hotel) => (
                            <option key={hotel._id} value={hotel._id}>
                              {hotel.name}
                              {hotel.city ? ` — ${hotel.city}` : ""}
                            </option>
                          ))}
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
                        <BedDouble size={14} className="text-violet-500" />
                        الغرفة
                      </label>

                      <div className="relative">
                        <select
                          value={selectedRoomId}
                          onChange={handleRoomChange}
                          disabled={
                            !selectedTripId || !selectedHotelId || saving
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
                                : hotelRooms.length === 0
                                  ? "لا توجد غرف لهذا الفندق"
                                  : "اختر الغرفة"}
                          </option>

                          {hotelRooms.map((room) => {
                            const occupied = Number(room.currentOccupancy || 0);

                            const capacity = Number(room.capacity || 0);

                            return (
                              <option key={room._id} value={room._id}>
                                {getRoomLabel(room)} — {occupied}/{capacity}
                              </option>
                            );
                          })}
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
                      <p className="text-xs font-bold text-red-700">حدث خطأ</p>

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
                    <Loader2 size={15} className="animate-spin" />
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
