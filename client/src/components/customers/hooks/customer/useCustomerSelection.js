import { useEffect, useMemo, useState } from "react";

import { swalWarning } from "../../../../utils/swal";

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
      await swalWarning(
        "ليس لديك صلاحية",
        "لا تملك صلاحية تنفيذ إجراءات جماعية على هذا المعتمر."
      );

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
