import { useState } from "react";

import { useQueryClient } from "@tanstack/react-query";

import Swal from "sweetalert2";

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
                ${result?.deletedCustomersCount ??
          idsToDelete.length
          }
              </strong>
              ${idsToDelete.length === 1 ? "معتمر" : "معتمرين"}.
            </p>

            ${result?.deletedAccountsCount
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
  // RETURN
  // ===================================================

  return {
    bulkDeleteLoading,
    handleBulkDelete,
  };
}