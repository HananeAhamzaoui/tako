import { useMemo, useState } from "react";

import { useQueryClient } from "@tanstack/react-query";

import Swal from "sweetalert2";

import {
  getTripsRequest,
  getTripHotelsRequest,
  getTripRoomsRequest,
  moveCustomersRequest,
  deleteCustomersRequest,
} from "./customerRequests";

// =====================================================
// BULK CUSTOMER OPERATIONS
// =====================================================

export default function useCustomerBulk({
  tripId,
  selectedCustomerIds,
  setSelectedCustomerIds,
  hasPermission,
  refreshCustomers,
}) {
  const queryClient = useQueryClient();

  // ===================================================
  // STATE
  // ===================================================

  const [bulkMoveOpen, setBulkMoveOpen] = useState(false);

  const [bulkMoveLoading, setBulkMoveLoading] = useState(false);

  const [bulkTrips, setBulkTrips] = useState([]);

  const [bulkHotels, setBulkHotels] = useState([]);

  const [bulkRooms, setBulkRooms] = useState([]);

  const [bulkDestinationTripId, setBulkDestinationTripId] = useState("");

  const [bulkDestinationHotelId, setBulkDestinationHotelId] = useState("");

  const [bulkDestinationRoomId, setBulkDestinationRoomId] = useState("");

  const [bulkMoveMode, setBulkMoveMode] = useState("selected");

  const [bulkTripsLoading, setBulkTripsLoading] = useState(false);

  const [bulkHotelsLoading, setBulkHotelsLoading] = useState(false);

  const [bulkRoomsLoading, setBulkRoomsLoading] = useState(false);

  const [bulkDeleteLoading, setBulkDeleteLoading] = useState(false);

  // ===================================================
  // LOAD TRIPS
  // ===================================================

  const loadBulkTrips = async () => {
    setBulkTripsLoading(true);

    try {
      const tripsData = await getTripsRequest();

      setBulkTrips(tripsData);
    } catch (error) {
      console.error("BULK TRIPS ERROR:", error);

      setBulkTrips([]);

      await Swal.fire({
        icon: "error",
        title: "تعذر تحميل الرحلات",
        text: error?.response?.data?.message || "حدث خطأ أثناء تحميل الرحلات.",
        confirmButtonText: "حسناً",
        confirmButtonColor: "#EF4444",
        customClass: {
          popup: "rounded-3xl",
          confirmButton: "rounded-xl px-6 py-2.5",
        },
      });
    } finally {
      setBulkTripsLoading(false);
    }
  };

  // ===================================================
  // LOAD HOTELS
  // ===================================================

  const loadBulkHotels = async (destinationTripId) => {
    if (!destinationTripId) {
      setBulkHotels([]);
      return;
    }

    setBulkHotelsLoading(true);

    try {
      const hotelsData = await getTripHotelsRequest(destinationTripId);

      setBulkHotels(hotelsData);
    } catch (error) {
      console.error("BULK HOTELS ERROR:", error);

      setBulkHotels([]);

      await Swal.fire({
        icon: "error",
        title: "تعذر تحميل الفنادق",
        text:
          error?.response?.data?.message || "حدث خطأ أثناء تحميل فنادق الرحلة.",
        confirmButtonText: "حسناً",
        confirmButtonColor: "#EF4444",
        customClass: {
          popup: "rounded-3xl",
          confirmButton: "rounded-xl px-6 py-2.5",
        },
      });
    } finally {
      setBulkHotelsLoading(false);
    }
  };

  // ===================================================
  // LOAD ROOMS
  // ===================================================

  const loadBulkRooms = async (destinationTripId) => {
    if (!destinationTripId) {
      setBulkRooms([]);
      return;
    }

    setBulkRoomsLoading(true);

    try {
      const roomsData = await getTripRoomsRequest(destinationTripId);

      setBulkRooms(roomsData);
    } catch (error) {
      console.error("BULK ROOMS ERROR:", error);

      setBulkRooms([]);

      await Swal.fire({
        icon: "error",
        title: "تعذر تحميل الغرف",
        text:
          error?.response?.data?.message || "حدث خطأ أثناء تحميل غرف الرحلة.",
        confirmButtonText: "حسناً",
        confirmButtonColor: "#EF4444",
        customClass: {
          popup: "rounded-3xl",
          confirmButton: "rounded-xl px-6 py-2.5",
        },
      });
    } finally {
      setBulkRoomsLoading(false);
    }
  };

  // ===================================================
  // OPEN BULK MOVE
  // ===================================================

  const handleOpenBulkMove = async () => {
    if (selectedCustomerIds.length === 0) {
      return;
    }

    if (!hasPermission("customers.update")) {
      await Swal.fire({
        icon: "warning",
        title: "ليس لديك صلاحية",
        text: "لا تملك صلاحية نقل المعتمرين.",
        confirmButtonText: "حسناً",
        confirmButtonColor: "#2563EB",
        customClass: {
          popup: "rounded-3xl",
          confirmButton: "rounded-xl px-6 py-2.5",
        },
      });

      return;
    }

    setBulkDestinationTripId("");
    setBulkDestinationHotelId("");
    setBulkDestinationRoomId("");

    setBulkHotels([]);
    setBulkRooms([]);

    setBulkMoveMode("selected");

    setBulkMoveOpen(true);

    await loadBulkTrips();
  };

  // ===================================================
  // DESTINATION TRIP
  // ===================================================

  const handleBulkDestinationTripChange = async (value) => {
    setBulkDestinationTripId(value);

    setBulkDestinationHotelId("");
    setBulkDestinationRoomId("");

    setBulkHotels([]);
    setBulkRooms([]);

    if (!value) {
      return;
    }

    await Promise.all([loadBulkHotels(value), loadBulkRooms(value)]);
  };

  // ===================================================
  // DESTINATION HOTEL
  // ===================================================

  const handleBulkDestinationHotelChange = (value) => {
    setBulkDestinationHotelId(value);

    setBulkDestinationRoomId("");

    if (!value) {
      return;
    }

    const hotel = bulkHotels.find(
      (item) => String(item?._id || item?.hotel?._id) === String(value),
    );

    if (!hotel) {
      return;
    }

    const hotelRooms = Array.isArray(hotel?.rooms) ? hotel.rooms : [];

    if (hotelRooms.length > 0) {
      setBulkRooms(hotelRooms);
    }
  };

  // ===================================================
  // BULK MOVE
  // ===================================================

  const handleBulkMove = async () => {
    if (selectedCustomerIds.length === 0) {
      return;
    }

    if (!bulkDestinationTripId) {
      await Swal.fire({
        icon: "info",
        title: "اختر الرحلة",
        text: "يجب اختيار الرحلة التي سيتم نقل المعتمرين إليها.",
        confirmButtonText: "حسناً",
        confirmButtonColor: "#2563EB",
        customClass: {
          popup: "rounded-3xl",
          confirmButton: "rounded-xl px-6 py-2.5",
        },
      });

      return;
    }

    if (String(bulkDestinationTripId) === String(tripId)) {
      await Swal.fire({
        icon: "warning",
        title: "نفس الرحلة",
        text: "الرحلة المختارة هي نفس الرحلة الحالية.",
        confirmButtonText: "حسناً",
        confirmButtonColor: "#F59E0B",
        customClass: {
          popup: "rounded-3xl",
          confirmButton: "rounded-xl px-6 py-2.5",
        },
      });

      return;
    }

    const idsToMove = [...selectedCustomerIds];

    const confirmation = await Swal.fire({
      icon: "question",
      title: "نقل المعتمرين؟",
      html: `
          <div dir="rtl" class="text-center">
            <p class="text-sm text-slate-600">
              سيتم نقل
              <strong class="text-blue-600">
                ${idsToMove.length}
              </strong>
              ${idsToMove.length === 1 ? "معتمر" : "معتمرين"}
              إلى الرحلة الجديدة.
            </p>

            <p class="mt-2 text-xs text-slate-400">
              ${
                bulkMoveMode === "accounts"
                  ? "سيتم نقل الحسابات المرتبطة بالكامل."
                  : "سيتم نقل المعتمرين المحددين فقط."
              }
            </p>
          </div>
        `,
      showCancelButton: true,
      confirmButtonText: "نعم، نقل",
      cancelButtonText: "إلغاء",
      confirmButtonColor: "#2563EB",
      cancelButtonColor: "#64748B",
      reverseButtons: true,
      customClass: {
        popup: "rounded-3xl",
        confirmButton: "rounded-xl px-6 py-2.5",
        cancelButton: "rounded-xl px-6 py-2.5",
      },
    });

    if (!confirmation.isConfirmed) {
      return;
    }

    setBulkMoveLoading(true);

    try {
      const response = await moveCustomersRequest({
        customerIds: idsToMove,
        tripId: bulkDestinationTripId,
        roomId: bulkDestinationRoomId || null,
        moveMode: bulkMoveMode,
      });

      const result = response?.data || {};

      setSelectedCustomerIds([]);

      setBulkMoveOpen(false);

      await queryClient.invalidateQueries({
        queryKey: ["customers"],
      });

      await queryClient.invalidateQueries({
        queryKey: ["customers", tripId],
      });

      await queryClient.invalidateQueries({
        queryKey: ["customers", bulkDestinationTripId],
      });

      await queryClient.invalidateQueries({
        queryKey: ["accounts"],
      });

      await queryClient.invalidateQueries({
        queryKey: ["rooms"],
      });

      await queryClient.invalidateQueries({
        queryKey: ["hotels"],
      });

      await refreshCustomers();

      const movedCount = result?.movedCustomerCount ?? idsToMove.length;

      await Swal.fire({
        icon: "success",
        title: "تم النقل بنجاح",
        html: `
          <div dir="rtl" class="text-center">
            <p class="text-sm text-slate-600">
              تم نقل
              <strong class="text-green-600">
                ${movedCount}
              </strong>
              ${idsToMove.length === 1 ? "معتمر" : "معتمرين"}
              بنجاح.
            </p>
          </div>
        `,
        confirmButtonText: "حسناً",
        confirmButtonColor: "#2563EB",
        customClass: {
          popup: "rounded-3xl",
          confirmButton: "rounded-xl px-6 py-2.5",
        },
      });
    } catch (error) {
      console.error("BULK MOVE ERROR:", error);

      const responseData = error?.response?.data;

      await Swal.fire({
        icon: "error",
        title: "تعذر نقل المعتمرين",
        text:
          responseData?.message ||
          responseData?.error ||
          error?.message ||
          "حدث خطأ أثناء نقل المعتمرين.",
        confirmButtonText: "حسناً",
        confirmButtonColor: "#EF4444",
        customClass: {
          popup: "rounded-3xl",
          confirmButton: "rounded-xl px-6 py-2.5",
        },
      });
    } finally {
      setBulkMoveLoading(false);
    }
  };

  // ===================================================
  // BULK DELETE
  // ===================================================

  const handleBulkDelete = async () => {
    if (selectedCustomerIds.length === 0) {
      return;
    }

    if (!hasPermission("customers.delete")) {
      await Swal.fire({
        icon: "warning",
        title: "ليس لديك صلاحية",
        text: "لا تملك صلاحية حذف المعتمرين.",
        confirmButtonText: "حسناً",
        confirmButtonColor: "#2563EB",
        customClass: {
          popup: "rounded-3xl",
          confirmButton: "rounded-xl px-6 py-2.5",
        },
      });

      return;
    }

    const idsToDelete = [...selectedCustomerIds];

    const confirmation = await Swal.fire({
      icon: "warning",
      title: "حذف المعتمرين؟",
      html: `
          <div dir="rtl" class="text-center">
            <p class="text-sm text-slate-600">
              سيتم حذف
              <strong class="text-red-600">
                ${idsToDelete.length}
              </strong>
              ${idsToDelete.length === 1 ? "معتمر" : "معتمرين"}
              نهائياً.
            </p>

            <p class="mt-2 text-xs leading-6 text-slate-400">
              سيتم أيضاً تنظيف الحسابات والوثائق المرتبطة بهم.
              <br />
              هذا الإجراء لا يمكن التراجع عنه.
            </p>
          </div>
        `,
      showCancelButton: true,
      confirmButtonText: "نعم، حذف المحددين",
      cancelButtonText: "إلغاء",
      confirmButtonColor: "#EF4444",
      cancelButtonColor: "#64748B",
      reverseButtons: true,
      customClass: {
        popup: "rounded-3xl",
        confirmButton: "rounded-xl px-6 py-2.5",
        cancelButton: "rounded-xl px-6 py-2.5",
      },
    });

    if (!confirmation.isConfirmed) {
      return;
    }

    setBulkDeleteLoading(true);

    try {
      const response = await deleteCustomersRequest(idsToDelete);

      const result = response?.data || {};

      setSelectedCustomerIds([]);

      await queryClient.invalidateQueries({
        queryKey: ["customers"],
      });

      await queryClient.invalidateQueries({
        queryKey: ["customers", tripId],
      });

      await queryClient.invalidateQueries({
        queryKey: ["accounts"],
      });

      await queryClient.invalidateQueries({
        queryKey: ["rooms"],
      });

      await queryClient.invalidateQueries({
        queryKey: ["passports"],
      });

      await queryClient.invalidateQueries({
        queryKey: ["visas"],
      });

      await queryClient.invalidateQueries({
        queryKey: ["tickets"],
      });

      await refreshCustomers();

      await Swal.fire({
        icon: "success",
        title: "تم الحذف بنجاح",
        html: `
          <div dir="rtl" class="text-center">
            <p class="text-sm text-slate-600">
              تم حذف
              <strong class="text-green-600">
                ${result?.deletedCustomersCount ?? idsToDelete.length}
              </strong>
              ${idsToDelete.length === 1 ? "معتمر" : "معتمرين"}.
            </p>

            ${
              result?.deletedAccountsCount
                ? `
                  <p class="mt-2 text-xs text-slate-400">
                    وتم حذف ${result.deletedAccountsCount} حساباً فارغاً.
                  </p>
                `
                : ""
            }
          </div>
        `,
        confirmButtonText: "حسناً",
        confirmButtonColor: "#2563EB",
        customClass: {
          popup: "rounded-3xl",
          confirmButton: "rounded-xl px-6 py-2.5",
        },
      });
    } catch (error) {
      console.error("BULK DELETE ERROR:", error);

      const responseData = error?.response?.data;

      await Swal.fire({
        icon: "error",
        title: "تعذر حذف المعتمرين",
        text:
          responseData?.message ||
          responseData?.error ||
          error?.message ||
          "حدث خطأ أثناء حذف المعتمرين.",
        confirmButtonText: "حسناً",
        confirmButtonColor: "#EF4444",
        customClass: {
          popup: "rounded-3xl",
          confirmButton: "rounded-xl px-6 py-2.5",
        },
      });
    } finally {
      setBulkDeleteLoading(false);
    }
  };

  // ===================================================
  // NORMALIZED HOTELS
  // ===================================================

  const normalizedBulkHotels = useMemo(() => {
    return bulkHotels
      .map((item) => ({
        raw: item,
        hotel: item?.hotel || item,
      }))
      .filter((item) => item?.hotel?._id);
  }, [bulkHotels]);

  // ===================================================
  // NORMALIZED ROOMS
  // ===================================================

  const normalizedBulkRooms = useMemo(() => {
    let rooms = Array.isArray(bulkRooms) ? bulkRooms : [];

    if (bulkDestinationHotelId) {
      rooms = rooms.filter((room) => {
        const roomHotelId =
          room?.hotel?._id ||
          room?.hotelId?._id ||
          room?.hotelId ||
          room?.hotel;

        return (
          !roomHotelId || String(roomHotelId) === String(bulkDestinationHotelId)
        );
      });
    }

    return rooms.filter((room) => room?._id);
  }, [bulkRooms, bulkDestinationHotelId]);

  return {
    // state
    bulkMoveOpen,
    setBulkMoveOpen,

    bulkMoveLoading,

    bulkTrips,
    bulkHotels,
    bulkRooms,

    bulkDestinationTripId,
    setBulkDestinationTripId,

    bulkDestinationHotelId,
    setBulkDestinationHotelId,

    bulkDestinationRoomId,
    setBulkDestinationRoomId,

    bulkMoveMode,
    setBulkMoveMode,

    bulkTripsLoading,
    bulkHotelsLoading,
    bulkRoomsLoading,

    bulkDeleteLoading,

    // normalized
    normalizedBulkHotels,
    normalizedBulkRooms,

    // handlers
    handleOpenBulkMove,
    handleBulkDestinationTripChange,
    handleBulkDestinationHotelChange,
    handleBulkMove,
    handleBulkDelete,
  };
}
