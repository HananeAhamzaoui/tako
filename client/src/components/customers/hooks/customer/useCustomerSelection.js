import { useEffect, useMemo, useState } from "react";

import Swal from "sweetalert2";

import { getCustomerPermissions } from "./customerHelpers";

// =====================================================
// CUSTOMER SELECTION
// =====================================================

export default function useCustomerSelection(cardCustomers, user) {
  const [selectedCustomerIds, setSelectedCustomerIds] = useState([]);

  // ===================================================
  // CUSTOMER IDS
  // ===================================================

  const cardCustomerIds = useMemo(() => {
    return cardCustomers
      .map((customer) => customer?._id)
      .filter(Boolean)
      .map(String);
  }, [cardCustomers]);

  // ===================================================
  // SELECTABLE IDS
  // ===================================================

  const selectableCustomerIds = useMemo(() => {
    return cardCustomers
      .filter((customer) => {
        const { canUpdateCustomer, canDeleteCustomer } = getCustomerPermissions(
          customer,
          user,
        );

        return canUpdateCustomer || canDeleteCustomer;
      })
      .map((customer) => String(customer._id));
  }, [cardCustomers, user]);

  // ===================================================
  // COUNT
  // ===================================================

  const selectedCount = selectedCustomerIds.length;

  // ===================================================
  // ALL SELECTED
  // ===================================================

  const allVisibleSelected =
    selectableCustomerIds.length > 0 &&
    selectableCustomerIds.every((id) => selectedCustomerIds.includes(id));

  // ===================================================
  // CLEAN SELECTION
  // ===================================================

  useEffect(() => {
    if (!selectedCustomerIds.length) {
      return;
    }

    const validIds = new Set(cardCustomerIds);

    setSelectedCustomerIds((current) =>
      current.filter((id) => validIds.has(String(id))),
    );
  }, [cardCustomerIds, selectedCustomerIds.length]);

  // ===================================================
  // TOGGLE
  // ===================================================

  const handleToggleCustomerSelection = async (customer) => {
    const customerId = customer?._id;

    if (!customerId) {
      return;
    }

    const { canUpdateCustomer, canDeleteCustomer } = getCustomerPermissions(
      customer,
      user,
    );

    if (!canUpdateCustomer && !canDeleteCustomer) {
      await Swal.fire({
        icon: "warning",
        title: "ليس لديك صلاحية",
        text: "لا تملك صلاحية تنفيذ إجراءات جماعية على هذا المعتمر.",
        confirmButtonText: "حسناً",
        confirmButtonColor: "#2563EB",
        customClass: {
          popup: "rounded-3xl",
          confirmButton: "rounded-xl px-6 py-2.5",
        },
      });

      return;
    }

    const normalizedId = String(customerId);

    setSelectedCustomerIds((current) => {
      if (current.includes(normalizedId)) {
        return current.filter((id) => id !== normalizedId);
      }

      return [...current, normalizedId];
    });
  };

  // ===================================================
  // SELECT ALL
  // ===================================================

  const handleSelectAllCustomers = () => {
    if (selectableCustomerIds.length === 0) {
      return;
    }

    if (allVisibleSelected) {
      setSelectedCustomerIds([]);
      return;
    }

    setSelectedCustomerIds(selectableCustomerIds);
  };

  // ===================================================
  // CLEAR
  // ===================================================

  const handleClearSelection = () => {
    setSelectedCustomerIds([]);
  };

  return {
    selectedCustomerIds,
    setSelectedCustomerIds,

    selectedCount,

    cardCustomerIds,

    selectableCustomerIds,

    allVisibleSelected,

    handleToggleCustomerSelection,
    handleSelectAllCustomers,
    handleClearSelection,
  };
}
