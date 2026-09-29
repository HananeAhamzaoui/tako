import { useQueryClient } from "@tanstack/react-query";

import Swal from "sweetalert2";

import api from "../../../../api";

// =====================================================
// CUSTOMER HOTELS / ROOMS
// =====================================================

export default function useCustomerHotels(tripId, refreshCustomers) {
  const queryClient = useQueryClient();

  // ===================================================
  // ADD HOTEL
  // ===================================================

  const handleAddHotel = () => {
    if (!tripId) {
      return false;
    }

    return true;
  };

  // ===================================================
  // HOTEL ADDED
  // ===================================================

  const handleHotelAdded = async () => {
    if (!tripId) {
      return;
    }

    try {
      await refreshCustomers();

      await queryClient.invalidateQueries({
        queryKey: ["customers", tripId],
      });

      await queryClient.invalidateQueries({
        queryKey: ["hotels"],
      });
    } catch (error) {
      console.error("REFRESH AFTER HOTEL ERROR:", error);
    }
  };

  // ===================================================
  // OPEN ADD ROOM
  // ===================================================

  const handleOpenRoom = (hotel) => {
    if (!tripId) {
      return null;
    }

    const hotelInfo = hotel?.hotel || hotel;

    if (!hotelInfo?._id) {
      console.error("OPEN ROOM MODAL: HOTEL ID MISSING", hotel);

      return null;
    }

    return {
      mode: "add",
      hotel: hotelInfo,
      tripId,
      room: null,
    };
  };

  // ===================================================
  // OPEN EDIT ROOM
  // ===================================================

  const handleOpenRoomEdit = ({ room, hotel, tripId: roomTripId }) => {
    if (!room?._id) {
      console.error("OPEN ROOM EDIT: ROOM MISSING", room);

      return null;
    }

    if (!hotel?._id) {
      console.error("OPEN ROOM EDIT: HOTEL MISSING", hotel);

      return null;
    }

    return {
      mode: "edit",
      room,
      hotel,
      tripId: roomTripId || tripId,
    };
  };

  // ===================================================
  // DELETE ROOM
  // ===================================================

  const handleDeleteRoom = async (room) => {
    if (!room?._id) {
      console.error("DELETE ROOM: ROOM ID MISSING", room);

      return;
    }

    const customers = Array.isArray(room?.customers) ? room.customers : [];

    if (customers.length > 0) {
      await Swal.fire({
        icon: "warning",
        title: "لا يمكن حذف الغرفة",
        html: `
          <div dir="rtl" class="text-center">
            <p class="text-sm text-slate-600">
              الغرفة رقم
              <strong class="text-slate-900">
                ${room?.number || "—"}
              </strong>
              تحتوي حالياً على
              <strong class="text-red-600">
                ${customers.length}
              </strong>
              ${customers.length === 1 ? "معتمر" : "معتمرين"}.
            </p>

            <p class="mt-3 text-xs leading-6 text-slate-400">
              يجب نقل جميع المعتمرين إلى غرف أخرى قبل حذف هذه الغرفة.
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

      return;
    }

    try {
      await api.delete(`/rooms/${room._id}`);

      await refreshCustomers();

      await queryClient.invalidateQueries({
        queryKey: ["customers"],
      });

      await queryClient.invalidateQueries({
        queryKey: ["customers", tripId],
      });

      await queryClient.invalidateQueries({
        queryKey: ["rooms"],
      });

      await queryClient.invalidateQueries({
        queryKey: ["hotels"],
      });

      await Swal.fire({
        toast: true,
        position: "top-start",
        icon: "success",
        title: `تم حذف الغرفة رقم ${room?.number || ""}`,
        showConfirmButton: false,
        timer: 1800,
        timerProgressBar: true,
        customClass: {
          popup: "rounded-xl",
        },
      });
    } catch (error) {
      console.error("DELETE ROOM ERROR:", error);

      const responseData = error?.response?.data;

      const status = error?.response?.status;

      if (status === 400) {
        await Swal.fire({
          icon: "warning",
          title: "لا يمكن حذف الغرفة",
          text:
            responseData?.message ||
            "لا يمكن حذف الغرفة لأنها تحتوي على معتمرين.",
          confirmButtonText: "حسناً",
          confirmButtonColor: "#2563EB",
          customClass: {
            popup: "rounded-3xl",
            confirmButton: "rounded-xl px-6 py-2.5",
          },
        });

        return;
      }

      await Swal.fire({
        icon: "error",
        title: "تعذر حذف الغرفة",
        text:
          responseData?.message ||
          responseData?.error ||
          error?.message ||
          "حدث خطأ أثناء حذف الغرفة.",
        confirmButtonText: "حسناً",
        confirmButtonColor: "#EF4444",
        customClass: {
          popup: "rounded-3xl",
          confirmButton: "rounded-xl px-6 py-2.5",
        },
      });
    }
  };

  // ===================================================
  // OPEN CUSTOMER
  // ===================================================

  const handleOpenCustomer = (room) => {
    if (!tripId || !room?._id) {
      return null;
    }

    return {
      tripId,
      room,
    };
  };

  return {
    handleAddHotel,
    handleHotelAdded,

    handleOpenRoom,
    handleOpenRoomEdit,
    handleDeleteRoom,

    handleOpenCustomer,
  };
}
