import { useQueryClient } from "@tanstack/react-query";

import { swalConfirm, swalError, swalSuccess } from "../../../../utils/swal";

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

    const result = await swalConfirm(
      "حذف المعتمر؟",
      "سيتم حذف هذا المعتمر نهائيًا. لا يمكن التراجع عن هذا الإجراء."
    );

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

      await swalSuccess("تم حذف المعتمر بنجاح");
    } catch (error) {

      const responseData = error?.response?.data;

      await swalError(
        "تعذر حذف المعتمر",
        responseData?.message ||
        responseData?.error ||
        error?.message ||
        "حدث خطأ أثناء حذف المعتمر."
      );
    }
  };

  return {
    getCustomer,
    refreshCustomers,
    updateCustomer,
    handleDeleteCustomer,
  };
}
