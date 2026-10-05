import Swal from "sweetalert2";

import {
  getCustomerPermissions,
  deleteCustomerRequest,
  getCustomerRequest,
} from "./useCustomers";

export default function useCustomerTableActions({
  hasPermission,

  selectedCustomerIds,
  onToggleSelect,

  queryClient,

  setActiveCustomer,
  setActiveCustomerRoom,

  setShowEditModal,
  setShowInfoModal,

  loadingInfoCustomerId,
  setLoadingInfoCustomerId,

  setShowTripRoomModal,

  deletingCustomerId,
  setDeletingCustomerId,
}) {
  // =====================================================
  // EDIT
  // =====================================================

  const openEdit = (customer, room) => {
    const {
      canUpdateCustomer,
    } = getCustomerPermissions(customer);

    if (!canUpdateCustomer) return;

    setActiveCustomer(customer);
    setActiveCustomerRoom(room || null);
    setShowEditModal(true);
  };

  // =====================================================
  // INFO
  // =====================================================

  const openInfo = async (customer) => {
    const customerId = customer?._id;

    if (!customerId) return;

    if (loadingInfoCustomerId) return;

    try {
      setLoadingInfoCustomerId(
        String(customerId)
      );

      const fullCustomer =
        await getCustomerRequest(
          customerId
        );

      if (!fullCustomer) {
        await Swal.fire({
          icon: "warning",
          title: "لم يتم العثور على المعتمر",
        });

        return;
      }

      setActiveCustomer(fullCustomer);
      setShowInfoModal(true);
    } catch (error) {
      console.error(
        "Error loading customer:",
        error
      );

      await Swal.fire({
        icon: "error",
        title: "حدث خطأ",
        text:
          error?.response?.data?.message ||
          error?.message ||
          "تعذر تحميل بيانات المعتمر",
      });
    } finally {
      setLoadingInfoCustomerId(null);
    }
  };

  // =====================================================
  // TRIP / ROOM
  // =====================================================

  const openTripRoom = (customer) => {
    const {
      canUpdateCustomer,
    } = getCustomerPermissions(customer);

    if (!canUpdateCustomer) return;

    setActiveCustomer(customer);
    setShowTripRoomModal(true);
  };

  // =====================================================
  // DELETE
  // =====================================================

  const deleteCustomer = async (customer) => {
    const {
      canDeleteCustomer,
    } = getCustomerPermissions(customer);

    if (!canDeleteCustomer) return;

    const customerId = customer?._id;

    if (!customerId) return;

    if (deletingCustomerId) return;

    const result = await Swal.fire({
      icon: "warning",
      title: "هل أنت متأكد؟",
      text: "سيتم حذف المعتمر نهائيا.",
      showCancelButton: true,
      confirmButtonText: "حذف",
      cancelButtonText: "إلغاء",
      reverseButtons: true,
    });

    if (!result.isConfirmed) {
      return;
    }

    try {
      setDeletingCustomerId(
        String(customerId)
      );

      await deleteCustomerRequest(
        customerId
      );

      if (
        selectedCustomerIds.includes(
          String(customerId)
        )
      ) {
        onToggleSelect?.(customer);
      }

      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ["customers"],
        }),

        queryClient.invalidateQueries({
          queryKey: ["accounts"],
        }),

        queryClient.invalidateQueries({
          queryKey: ["rooms"],
        }),

        queryClient.invalidateQueries({
          queryKey: ["passports"],
        }),

        queryClient.invalidateQueries({
          queryKey: ["visas"],
        }),

        queryClient.invalidateQueries({
          queryKey: ["tickets"],
        }),
      ]);

      await Swal.fire({
        icon: "success",
        title: "تم الحذف",
        text: "تم حذف المعتمر بنجاح.",
        timer: 1500,
        showConfirmButton: false,
      });
    } catch (error) {
      console.error(
        "Error deleting customer:",
        error
      );

      await Swal.fire({
        icon: "error",
        title: "حدث خطأ",
        text:
          error?.response?.data?.message ||
          error?.message ||
          "تعذر حذف المعتمر",
      });
    } finally {
      setDeletingCustomerId(null);
    }
  };

  return {
    openEdit,
    openInfo,
    openTripRoom,
    deleteCustomer,
  };
}