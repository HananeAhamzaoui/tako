
import { useEffect, useMemo, useState } from "react";

// =====================================================
// CUSTOMER SELECTION
// =====================================================

export default function useCustomerSelection(cardCustomers) {
  const [selectedCustomerIds, setSelectedCustomerIds] = useState([]);

  // ===================================================
  // CUSTOMER IDS
  // ===================================================

  const cardCustomerIds = useMemo(() => {
    return (cardCustomers || [])
      .map((customer) => customer?._id)
      .filter(Boolean)
      .map(String);
  }, [cardCustomers]);

  // ===================================================
  // SELECTABLE IDS
  // All customers can be selected regardless of
  // update or delete permissions.
  // ===================================================

  const selectableCustomerIds = cardCustomerIds;

  // ===================================================
  // COUNT
  // ===================================================

  const selectedCount = selectedCustomerIds.length;

  // ===================================================
  // ALL SELECTED
  // ===================================================

  const allVisibleSelected =
    selectableCustomerIds.length > 0 &&
    selectableCustomerIds.every((id) =>
      selectedCustomerIds.includes(id)
    );

  // ===================================================
  // CLEAN SELECTION
  // ===================================================

  useEffect(() => {
    if (!selectedCustomerIds.length) {
      return;
    }

    const validIds = new Set(cardCustomerIds);

    setSelectedCustomerIds((current) =>
      current.filter((id) => validIds.has(String(id)))
    );
  }, [cardCustomerIds, selectedCustomerIds.length]);

  // ===================================================
  // TOGGLE
  // No permission check here.
  // ===================================================

  const handleToggleCustomerSelection = (customer) => {
    const customerId = customer?._id;

    if (!customerId) {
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

    setSelectedCustomerIds([...selectableCustomerIds]);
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
