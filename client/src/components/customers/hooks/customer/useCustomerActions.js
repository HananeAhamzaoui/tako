import { useQueryClient } from "@tanstack/react-query";

import Swal from "sweetalert2";

import { getCustomerRequest, deleteCustomerRequest } from "./customerRequests";

import { sortCustomerHotels } from "../../utils/customerUtils";

// =====================================================
// CUSTOMER ACTIONS
// =====================================================

export default function useCustomerActions(tripId, setSelectedCustomerIds) {
  const queryClient = useQueryClient();

  // ===================================================
  // GET CUSTOMER
  // ===================================================

  const getCustomer = async (customerId) => {
    return getCustomerRequest(customerId);
  };

  // ===================================================
  // REFRESH
  // ===================================================

  const refreshCustomers = async () => {
    if (!tripId) {
      return;
    }

    await queryClient.invalidateQueries({
      queryKey: ["customers", tripId],
    });
  };

  // ===================================================
  // UPDATE LOCALLY
  // ===================================================

  const updateCustomer = (customerId, updates) => {
    if (!tripId || !customerId) {
      return;
    }

    queryClient.setQueryData(["customers", tripId], (oldData) => {
      if (!Array.isArray(oldData)) {
        return oldData;
      }

      const updateNestedCustomers = oldData.map((hotelItem) => {
        const hotel = hotelItem?.hotel || hotelItem;

        const rooms = Array.isArray(hotelItem?.rooms) ? hotelItem.rooms : [];

        const updatedRooms = rooms.map((room) => {
          const customers = Array.isArray(room?.customers)
            ? room.customers
            : [];

          const updatedCustomers = customers.map((customer) => {
            if (String(customer?._id) !== String(customerId)) {
              return customer;
            }

            return {
              ...customer,
              ...updates,
            };
          });

          return {
            ...room,
            customers: updatedCustomers,
          };
        });

        if (hotelItem?.hotel) {
          return {
            ...hotelItem,
            rooms: updatedRooms,
          };
        }

        return {
          ...hotel,
          rooms: updatedRooms,
        };
      });

      return sortCustomerHotels(updateNestedCustomers);
    });
  };

  // ===================================================
  // DELETE CUSTOMER
  // ===================================================

  const handleDeleteCustomer = async (customer) => {
    if (!customer?._id) {
      return;
    }

    const result = await Swal.fire({
      icon: "warning",
      title: "حذف المعتمر؟",
      text: "سيتم حذف هذا المعتمر نهائياً. هذا الإجراء لا يمكن التراجع عنه.",
      showCancelButton: true,
      confirmButtonText: "نعم، حذف",
      cancelButtonText: "إلغاء",
      confirmButtonColor: "#ef4444",
      cancelButtonColor: "#64748b",
      reverseButtons: true,
      customClass: {
        popup: "rounded-3xl",
        confirmButton: "rounded-xl px-6 py-2.5",
        cancelButton: "rounded-xl px-6 py-2.5",
      },
    });

    if (!result.isConfirmed) {
      return;
    }

    try {
      await deleteCustomerRequest(customer._id);

      setSelectedCustomerIds((current) =>
        current.filter((id) => String(id) !== String(customer._id)),
      );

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

      await refreshCustomers();

      await Swal.fire({
        icon: "success",
        title: "تم حذف المعتمر",
        text: "تم حذف المعتمر بنجاح.",
        confirmButtonText: "حسناً",
        confirmButtonColor: "#2563eb",
        customClass: {
          popup: "rounded-3xl",
          confirmButton: "rounded-xl px-6 py-2.5",
        },
      });
    } catch (error) {
      console.error("DELETE CUSTOMER ERROR:", error);

      const responseData = error?.response?.data;

      await Swal.fire({
        icon: "error",
        title: "تعذر حذف المعتمر",
        text:
          responseData?.message ||
          responseData?.error ||
          error?.message ||
          "حدث خطأ أثناء حذف المعتمر.",
        confirmButtonText: "حسناً",
        confirmButtonColor: "#ef4444",
        customClass: {
          popup: "rounded-3xl",
          confirmButton: "rounded-xl px-6 py-2.5",
        },
      });
    }
  };

  return {
    getCustomer,
    refreshCustomers,
    updateCustomer,
    handleDeleteCustomer,
  };
}
