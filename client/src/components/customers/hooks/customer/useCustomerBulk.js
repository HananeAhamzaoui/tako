import { useState } from "react";

import { useQueryClient } from "@tanstack/react-query";

import { swalConfirm, swalWarning, swalError, swalSuccess} from "../../../../utils/swal";

import {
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

  const [bulkDeleteLoading, setBulkDeleteLoading] = useState(false);

  // ===================================================
  // BULK DELETE
  // ===================================================

  const handleBulkDelete = async () => {
    if (selectedCustomerIds.length === 0) {
      return;
    }

    if (!hasPermission("customers.delete")) {
      await swalWarning(
        "ليس لديك صلاحية",
        "لا تملك صلاحية حذف المعتمرين."
      );

      return;
    }

    const idsToDelete = [...selectedCustomerIds];

    const confirmation = await swalConfirm(
      "حذف المعتمرين؟",
      `سيتم حذف ${idsToDelete.length} معتمر نهائيًا.`
    );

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

      await swalSuccess(
        `تم حذف ${result?.deletedCustomersCount ?? idsToDelete.length
        } ${idsToDelete.length === 1 ? "معتمر" : "معتمرين"} بنجاح`
      );
    } catch (error) {
      console.error("BULK DELETE ERROR:", error);

      const responseData = error?.response?.data;

      await swalError(
        "تعذر حذف المعتمرين",
        responseData?.message ||
        responseData?.error ||
        error?.message ||
        "حدث خطأ أثناء حذف المعتمرين."
      );
    } finally {
      setBulkDeleteLoading(false);
    }
  };

  // ===================================================
  // RETURN
  // ===================================================

  return {
    bulkDeleteLoading,
    handleBulkDelete,
  };
}