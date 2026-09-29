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
} from "lucide-react";
import Swal from "sweetalert2";

import api from "../api";
import ReservationModal from "../components/reservations/ReservationModal";
import HotelReservationTable from "../components/reservations/HotelReservationTable";
import TripSelect from "../components/TripSelect";
import HotelModal from "../components/customers/HotelModal";

export default function Reservations() {
  // =========================================================
  // PERMISSIONS
  // =========================================================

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

  const canReadReservations = hasPermission("reservations.read");
  const canCreateReservations = hasPermission("reservations.create");
  const canUpdateReservations = hasPermission("reservations.update");
  const canDeleteReservations = hasPermission("reservations.delete");

  const canReadTrips = hasPermission("trips.read");

  // ADDED: HOTEL PERMISSION
  const canCreateHotels = hasPermission("hotels.create");

  // =========================================================
  // STATE
  // =========================================================

  const [tripId, setTripId] = useState(null);

  const [reservations, setReservations] = useState([]);
  const [hotels, setHotels] = useState([]);

  const [loading, setLoading] = useState(false);
  const [loadingHotels, setLoadingHotels] = useState(false);

  const [openModal, setOpenModal] = useState(false);
  const [editingReservation, setEditingReservation] = useState(null);

  // ADDED: HOTEL MODAL STATE
  const [hotelModal, setHotelModal] = useState(false);

  const [search, setSearch] = useState("");

  const [openHotels, setOpenHotels] = useState({});

  // =========================================================
  // GET HOTEL OBJECT
  // =========================================================

  const getHotelFromItem = (item) => {
    return item?.hotel || item || null;
  };

  // =========================================================
  // GET HOTEL ID
  // =========================================================

  const getHotelId = (item) => {
    const hotel = getHotelFromItem(item);

    return hotel?._id || null;
  };

  // =========================================================
  // GET RESERVATION HOTEL ID
  // =========================================================

  const getReservationHotelId = (reservation) => {
    return (
      reservation?.hotel?._id ||
      reservation?.hotelId?._id ||
      reservation?.hotelId ||
      null
    );
  };

  // =========================================================
  // LOAD RESERVATIONS
  // =========================================================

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

      const response = await api.get(`/reservations/trip/${tripId}`);

      const data = Array.isArray(response.data) ? response.data : [];

      setReservations(data);
    } catch (error) {
      console.error(
        "LOAD RESERVATIONS ERROR:",
        error.response?.data || error.message,
      );

      setReservations([]);

      Swal.fire({
        icon: "error",
        title: "Error",
        text: error.response?.data?.message || "Failed to load reservations.",
        confirmButtonText: "OK",
      });
    } finally {
      setLoading(false);
    }
  };

  // =========================================================
  // LOAD TRIP HOTELS
  // =========================================================

  const loadHotels = async () => {
    if (!tripId) {
      setHotels([]);
      setOpenHotels({});
      return;
    }

    try {
      setLoadingHotels(true);

      const response = await api.get(`/hotels/trip/${tripId}`);

      const data = Array.isArray(response.data) ? response.data : [];

      setHotels(data);

      // Open all hotels by default.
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

      Swal.fire({
        icon: "error",
        title: "Error",
        text:
          error.response?.data?.message ||
          "Failed to load hotels for this trip.",
        confirmButtonText: "OK",
      });
    } finally {
      setLoadingHotels(false);
    }
  };

  // =========================================================
  // LOAD EVERYTHING WHEN TRIP CHANGES
  // =========================================================

  useEffect(() => {
    setReservations([]);
    setHotels([]);
    setSearch("");
    setOpenHotels({});
    setHotelModal(false);

    if (!tripId) {
      return;
    }

    loadReservations();
    loadHotels();
  }, [tripId, canReadReservations]);

  // =========================================================
  // NORMALIZED TRIP HOTELS
  // =========================================================

  const normalizedHotels = useMemo(() => {
    return hotels
      .map((item) => getHotelFromItem(item))
      .filter((hotel) => hotel?._id);
  }, [hotels]);

  // Prevent unused-variable warning while keeping this
  // normalized list available if needed later.
  void normalizedHotels;

  // =========================================================
  // ALL HOTELS USED BY THIS TRIP
  //
  // Includes:
  //
  // 1. Hotels already attached to TripHotel
  // 2. Hotels appearing inside reservations
  //
  // This is important because a reservation may use a
  // different hotel from the original registration hotel.
  // =========================================================

  const allHotelGroups = useMemo(() => {
    const map = new Map();

    // -------------------------------------------------------
    // FIRST: hotels attached to the trip
    // -------------------------------------------------------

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

    // -------------------------------------------------------
    // SECOND: hotels used by actual reservations
    // -------------------------------------------------------

    reservations.forEach((reservation) => {
      const hotel =
        reservation?.hotel ||
        (typeof reservation?.hotelId === "object" ? reservation.hotelId : null);

      const hotelId = getReservationHotelId(reservation);

      if (!hotelId) {
        return;
      }

      const id = String(hotelId);

      if (!map.has(id)) {
        map.set(id, {
          hotel: hotel || {
            _id: hotelId,
            name: "Unknown hotel",
            city: "",
            type: "",
            note: "",
          },
          tripHotelData: null,
          reservations: [],
        });
      }
    });

    // -------------------------------------------------------
    // ATTACH RESERVATIONS
    // -------------------------------------------------------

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
      const nameA = String(a?.hotel?.name || "").toLowerCase();
      const nameB = String(b?.hotel?.name || "").toLowerCase();

      return nameA.localeCompare(nameB, "ar");
    });
  }, [hotels, reservations]);

  // =========================================================
  // SEARCH
  // =========================================================

  const hotelGroups = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) {
      return allHotelGroups;
    }

    return allHotelGroups
      .map((group) => {
        const hotel = group.hotel;
        const hotelReservations = group.reservations;

        // ---------------------------------------------------
        // HOTEL SEARCH TEXT
        // ---------------------------------------------------

        const hotelText = [hotel?.name, hotel?.city, hotel?.type, hotel?.note]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();

        const hotelMatches = hotelText.includes(query);

        // ---------------------------------------------------
        // RESERVATION SEARCH
        // ---------------------------------------------------

        const matchingReservations = hotelReservations.filter((reservation) => {
          const room = reservation?.room || {};

          // -----------------------------------------------
          // CUSTOMER SEARCH
          // -----------------------------------------------

          const customerText = (reservation?.customers || [])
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
              ]
                .filter(Boolean)
                .join(" "),
            )
            .join(" ");

          // -----------------------------------------------
          // RESERVATION SEARCH
          // -----------------------------------------------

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

          reservations: hotelMatches ? hotelReservations : matchingReservations,

          hotelMatches,
        };
      })
      .filter((group) => {
        return group.hotelMatches || group.reservations.length > 0;
      });
  }, [allHotelGroups, search]);

  // =========================================================
  // GLOBAL STATS
  // =========================================================

  const totalHotels = allHotelGroups.length;

  const totalReservations = reservations.length;

  const totalCapacity = reservations.reduce((sum, reservation) => {
    const capacity = Number(
      reservation?.room?.capacity ?? reservation?.capacity ?? 0,
    );

    return sum + capacity;
  }, 0);

  const totalOccupancy = reservations.reduce((sum, reservation) => {
    const occupancy = Number(
      reservation?.occupancy ?? reservation?.customers?.length ?? 0,
    );

    return sum + occupancy;
  }, 0);

  const totalRemaining = Math.max(totalCapacity - totalOccupancy, 0);

  // =========================================================
  // CREATE HOTEL
  // =========================================================

  const openHotelModal = () => {
    if (!canCreateHotels) {
      return;
    }

    if (!tripId) {
      Swal.fire({
        icon: "info",
        title: "اختر رحلة أولاً",
        text: "يجب تحديد الرحلة قبل إضافة فندق.",
        confirmButtonText: "حسناً",
        confirmButtonColor: "#2563EB",
        customClass: {
          popup: "rounded-3xl",
          confirmButton: "rounded-xl px-6 py-2.5",
        },
      });

      return;
    }

    setHotelModal(true);
  };

  // =========================================================
  // CREATE RESERVATION
  // =========================================================

  const handleCreateReservation = (hotel = null) => {
    if (!canCreateReservations) {
      return;
    }

    if (!tripId) {
      Swal.fire({
        icon: "warning",
        title: "Select a trip",
        text: "You must select a trip first.",
        confirmButtonText: "OK",
      });

      return;
    }

    // -------------------------------------------------------
    // IMPORTANT:
    //
    // Do NOT block creation when there are no trip hotels.
    //
    // The reservation modal can select an existing hotel.
    // The backend should attach a new reservation hotel
    // to the trip automatically.
    // -------------------------------------------------------

    if (hotel?._id) {
      setEditingReservation({
        hotelId: hotel._id,
      });
    } else {
      setEditingReservation(null);
    }

    setOpenModal(true);
  };

  // =========================================================
  // EDIT
  // =========================================================

  const handleEditReservation = (reservation) => {
    if (!canUpdateReservations) {
      return;
    }

    if (!reservation?._id) {
      return;
    }

    setEditingReservation(reservation);
    setOpenModal(true);
  };

  // =========================================================
  // DELETE
  // =========================================================

  const handleDeleteReservation = async (reservation) => {
    if (!canDeleteReservations) {
      return;
    }

    if (!reservation?._id) {
      return;
    }

    const customerCount = Number(
      reservation?.occupancy ?? reservation?.customers?.length ?? 0,
    );

    // -------------------------------------------------------
    // CANNOT DELETE RESERVATION WITH CUSTOMERS
    // -------------------------------------------------------

    if (customerCount > 0) {
      Swal.fire({
        icon: "warning",
        title: "Cannot delete reservation",
        text: "This reservation contains travelers. Remove all travelers first, then delete the reservation.",
        confirmButtonText: "OK",
      });

      return;
    }

    // -------------------------------------------------------
    // CONFIRM
    // -------------------------------------------------------

    const roomNumber = reservation?.room?.number ?? reservation?.number ?? "";

    const result = await Swal.fire({
      icon: "warning",
      title: "Delete reservation?",
      text: `Room ${roomNumber} will be removed from the actual reservations.`,
      showCancelButton: true,
      confirmButtonText: "Delete",
      cancelButtonText: "Cancel",
      confirmButtonColor: "#dc2626",
    });

    if (!result.isConfirmed) {
      return;
    }

    // -------------------------------------------------------
    // DELETE
    // -------------------------------------------------------

    try {
      await api.delete(`/reservations/${reservation._id}`);

      setReservations((previous) =>
        previous.filter((item) => String(item._id) !== String(reservation._id)),
      );

      await Swal.fire({
        icon: "success",
        title: "Deleted",
        text: "Reservation deleted successfully.",
        confirmButtonText: "OK",
        timer: 1400,
        timerProgressBar: true,
      });
    } catch (error) {
      console.error(
        "DELETE RESERVATION ERROR:",
        error.response?.data || error.message,
      );

      Swal.fire({
        icon: "error",
        title: "Delete failed",
        text:
          error.response?.data?.message ||
          "An error occurred while deleting the reservation.",
        confirmButtonText: "OK",
      });
    }
  };

  // =========================================================
  // CLOSE MODAL
  // =========================================================

  const closeModal = () => {
    setOpenModal(false);
    setEditingReservation(null);
  };

  // =========================================================
  // TOGGLE HOTEL
  // =========================================================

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

  // =========================================================
  // REFRESH
  // =========================================================

  const refreshReservations = async () => {
    await Promise.all([loadReservations(), loadHotels()]);
  };

  // =========================================================
  // NO READ PERMISSION
  // =========================================================

  if (!canReadReservations) {
    return (
      <div dir="rtl" className="min-h-screen bg-gray-50 px-4 py-10 sm:px-6">
        <div className="mx-auto flex min-h-[60vh] max-w-[1600px] items-center justify-center">
          <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-8 text-center shadow-sm">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-red-500">
              <AlertCircle size={25} />
            </div>

            <h2 className="mt-4 text-lg font-bold text-gray-800">
              Access denied
            </h2>

            <p className="mt-2 text-sm text-gray-500">
              You do not have permission to view reservations.
            </p>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================
  // RENDER
  // =========================================================

  return (
    <div dir="rtl" className="min-h-screen bg-gray-50">
      <div className="mx-auto max-w-[1600px] p-4 sm:p-6">
        {/* ================================================= */}
        {/* HEADER */}
        {/* ================================================= */}

        <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gray-900 text-white shadow-sm">
                <Hotel size={21} />
              </div>

              <div>
                <h1 className="text-xl font-bold text-gray-900">
                  Actual Reservations
                </h1>

                <p className="mt-1 text-xs text-gray-500">
                  Manage the rooms actually reserved for travelers in the
                  selected trip.
                </p>
              </div>
            </div>
          </div>

          {/* ================================================= */}
          {/* ACTION BUTTONS */}
          {/* ================================================= */}

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            {/* ADD HOTEL */}

            {canCreateHotels && (
              <button
                type="button"
                onClick={openHotelModal}
                className="
                  group
                  flex
                  h-10
                  items-center
                  justify-center
                  gap-2
                  rounded-xl
                  bg-gradient-to-l
                  from-[#2563EB]
                  to-[#1D4ED8]
                  px-5
                  text-[11px]
                  font-bold
                  text-white
                  shadow-md
                  shadow-blue-200
                  transition-all
                  hover:-translate-y-0.5
                  hover:shadow-lg
                  hover:shadow-blue-200
                  active:translate-y-0
                "
              >
                <span
                  className="
                    flex
                    h-5
                    w-5
                    items-center
                    justify-center
                    rounded-md
                    bg-white/15
                  "
                >
                  <Plus className="h-3.5 w-3.5" />
                </span>
                إضافة فندق
              </button>
            )}

            {/* ADD RESERVATION */}

            {canCreateReservations && (
              <button
                type="button"
                onClick={() => handleCreateReservation()}
                disabled={!tripId}
                className="
                  flex h-11 items-center justify-center
                  gap-2 rounded-xl
                  bg-gray-900 px-5
                  text-xs font-bold text-white
                  shadow-sm transition
                  hover:bg-gray-800
                  disabled:cursor-not-allowed
                  disabled:opacity-40
                "
              >
                <Plus size={16} />
                Add reservation
              </button>
            )}
          </div>
        </div>

        {/* ================================================= */}
        {/* TRIP SELECT */}
        {/* ================================================= */}

        {canReadTrips && (
          <div className="mb-5 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
            <TripSelect tripId={tripId} setTripId={setTripId} />
          </div>
        )}

        {/* ================================================= */}
        {/* NO TRIP READ PERMISSION */}
        {/* ================================================= */}

        {!canReadTrips && (
          <div className="rounded-2xl border border-dashed border-gray-300 bg-white px-6 py-16 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gray-100 text-gray-400">
              <Hotel size={24} />
            </div>

            <h2 className="mt-4 text-sm font-bold text-gray-700">
              Trip access unavailable
            </h2>

            <p className="mt-1 text-[10px] text-gray-400">
              You do not have permission to view trips.
            </p>
          </div>
        )}

        {/* ================================================= */}
        {/* NO TRIP */}
        {/* ================================================= */}

        {canReadTrips && !tripId && (
          <div className="rounded-2xl border border-dashed border-gray-300 bg-white px-6 py-16 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gray-100 text-gray-400">
              <Hotel size={24} />
            </div>

            <h2 className="mt-4 text-sm font-bold text-gray-700">
              Select a trip
            </h2>

            <p className="mt-1 text-[10px] text-gray-400">
              Select a trip to view its actual hotels and reservations.
            </p>
          </div>
        )}

        {/* ================================================= */}
        {/* LOADING */}
        {/* ================================================= */}

        {canReadTrips && tripId && (loading || loadingHotels) && (
          <div className="flex items-center justify-center rounded-2xl border border-gray-200 bg-white py-20">
            <div className="flex items-center gap-3 text-sm text-gray-500">
              <Loader2 size={20} className="animate-spin" />
              Loading reservations...
            </div>
          </div>
        )}

        {/* ================================================= */}
        {/* CONTENT */}
        {/* ================================================= */}

        {canReadTrips && tripId && !loading && !loadingHotels && (
          <>
            {/* =========================================== */}
            {/* STATS */}
            {/* =========================================== */}

            <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
              <StatCard icon={Building2} title="Hotels" value={totalHotels} />

              <StatCard
                icon={BedDouble}
                title="Reserved rooms"
                value={totalReservations}
              />

              <StatCard icon={Users} title="Capacity" value={totalCapacity} />

              <StatCard icon={Users} title="Remaining" value={totalRemaining} />
            </div>

            {/* =========================================== */}
            {/* SEARCH */}
            {/* =========================================== */}

            <div className="mb-5 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
              <div className="relative">
                <Search
                  size={16}
                  className="
                      pointer-events-none
                      absolute right-3 top-1/2
                      -translate-y-1/2
                      text-gray-400
                    "
                />

                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="
                      Search hotel, city, room, type or traveler...
                    "
                  className="
                      h-11 w-full
                      rounded-xl
                      border border-gray-200
                      bg-gray-50
                      pr-10 pl-4
                      text-xs
                      outline-none
                      transition
                      focus:border-blue-400
                      focus:bg-white
                      focus:ring-2
                      focus:ring-blue-100
                    "
                />

                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch("")}
                    className="
                        absolute left-3 top-1/2
                        -translate-y-1/2
                        text-[9px]
                        font-semibold
                        text-gray-400
                        hover:text-gray-700
                      "
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>

            {/* =========================================== */}
            {/* NO HOTELS + NO RESERVATIONS */}
            {/* =========================================== */}

            {allHotelGroups.length === 0 && (
              <div className="rounded-2xl border border-dashed border-gray-300 bg-white px-6 py-16 text-center">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50 text-amber-500">
                  <AlertCircle size={24} />
                </div>

                <h2 className="mt-4 text-sm font-bold text-gray-700">
                  No hotels for this trip
                </h2>

                <p className="mx-auto mt-1 max-w-md text-[10px] leading-5 text-gray-400">
                  You can create an actual reservation and select the hotel
                  where the reservation is actually made.
                </p>

                {/* ADD HOTEL IN EMPTY STATE */}

                {canCreateHotels && (
                  <button
                    type="button"
                    onClick={openHotelModal}
                    className="
                        mx-auto mt-5
                        flex h-10
                        items-center
                        gap-2
                        rounded-xl
                        bg-gradient-to-l
                        from-[#2563EB]
                        to-[#1D4ED8]
                        px-4
                        text-[10px]
                        font-bold
                        text-white
                        shadow-md
                        shadow-blue-200
                        transition-all
                        hover:-translate-y-0.5
                        hover:shadow-lg
                        hover:shadow-blue-200
                      "
                  >
                    <Plus size={14} />
                    إضافة فندق
                  </button>
                )}

                {canCreateReservations && (
                  <button
                    type="button"
                    onClick={() => handleCreateReservation()}
                    className="
                        mx-auto mt-3
                        flex h-10
                        items-center
                        gap-2
                        rounded-xl
                        bg-gray-900
                        px-4
                        text-[10px]
                        font-bold
                        text-white
                        transition
                        hover:bg-gray-800
                      "
                  >
                    <Plus size={14} />
                    Add reservation
                  </button>
                )}
              </div>
            )}

            {/* =========================================== */}
            {/* SEARCH EMPTY */}
            {/* =========================================== */}

            {allHotelGroups.length > 0 && hotelGroups.length === 0 && (
              <div className="rounded-2xl border border-dashed border-gray-300 bg-white px-6 py-16 text-center">
                <Search size={24} className="mx-auto text-gray-300" />

                <h2 className="mt-4 text-sm font-bold text-gray-700">
                  No results
                </h2>

                <p className="mt-1 text-[10px] text-gray-400">
                  Try searching for a hotel, room number, or traveler name.
                </p>
              </div>
            )}

            {/* =========================================== */}
            {/* HOTEL TABLES */}
            {/* =========================================== */}

            {hotelGroups.length > 0 && (
              <div className="space-y-4">
                {hotelGroups.map((hotelGroup) => {
                  const hotel = hotelGroup?.hotel;

                  const hotelId = hotel?._id;

                  if (!hotelId) {
                    return null;
                  }

                  return (
                    <HotelReservationTable
                      key={String(hotelId)}
                      hotelData={hotelGroup}
                      reservations={hotelGroup.reservations}
                      isOpen={openHotels[String(hotelId)] !== false}
                      onToggle={() => toggleHotel(hotelId)}
                      onAddReservation={
                        canCreateReservations
                          ? () => handleCreateReservation(hotel)
                          : undefined
                      }
                      onEdit={
                        canUpdateReservations
                          ? handleEditReservation
                          : undefined
                      }
                      onDelete={
                        canDeleteReservations
                          ? handleDeleteReservation
                          : undefined
                      }
                      onRefresh={refreshReservations}
                    />
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>

      {/* =================================================== */}
      {/* RESERVATION MODAL */}
      {/* =================================================== */}

      {openModal && (
        <ReservationModal
          tripId={tripId}
          hotels={hotels}
          reservation={editingReservation}
          close={closeModal}
          refresh={refreshReservations}
        />
      )}

      {/* =================================================== */}
      {/* HOTEL MODAL */}
      {/* =================================================== */}

      {hotelModal && tripId && (
        <HotelModal
          tripId={tripId}
          close={() => setHotelModal(false)}
          refresh={refreshReservations}
        />
      )}
    </div>
  );
}

// ===========================================================
// STAT CARD
// ===========================================================

function StatCard({ icon: Icon, title, value }) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="mb-1 text-[10px] font-medium text-gray-400">{title}</p>

          <p className="text-xl font-bold text-gray-900">{value}</p>
        </div>

        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gray-50 text-gray-500">
          <Icon size={19} />
        </div>
      </div>
    </div>
  );
}
