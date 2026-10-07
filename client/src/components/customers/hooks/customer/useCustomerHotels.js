import { useQueryClient } from "@tanstack/react-query";

import { swalError, swalSuccess, swalWarning } from "../../../../utils/swal";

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
      await swalWarning(
        "لا يمكن حذف الغرفة",
        `الغرفة رقم ${room?.number || "—"} تحتوي على ${customers.length} ${customers.length === 1 ? "معتمر" : "معتمرين"
        }. يجب نقلهم أولاً.`
      );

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

      await swalSuccess(`تم حذف الغرفة رقم ${room?.number || ""}`);
    } catch (error) {
      console.error("DELETE ROOM ERROR:", error);

      const responseData = error?.response?.data;

      const status = error?.response?.status;

      if (status === 400) {
        await swalWarning(
          "لا يمكن حذف الغرفة",
          responseData?.message ||
          "لا يمكن حذف الغرفة لأنها تحتوي على معتمرين."
        );

        return;
      }

      await swalError(
        "تعذر حذف الغرفة",
        responseData?.message ||
        responseData?.error ||
        error?.message ||
        "حدث خطأ أثناء حذف الغرفة."
      );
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
