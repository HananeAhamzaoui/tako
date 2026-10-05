import { useMemo } from "react";

export default function useCustomerTableSelection({
  selectedCustomerIds = [],
  selectableCustomerIds = [],
  onToggleSelect,
  onSelectAll,
  onClearSelection,
}) {
  const selectedSet = useMemo(
    () =>
      new Set(
        selectedCustomerIds.map(String)
      ),
    [selectedCustomerIds]
  );

  const selectableSet = useMemo(
    () =>
      new Set(
        selectableCustomerIds.map(String)
      ),
    [selectableCustomerIds]
  );

  const allVisibleSelected =
    selectableCustomerIds.length > 0 &&
    selectableCustomerIds.every((id) =>
      selectedSet.has(String(id))
    );

  const selectedCount =
    selectedCustomerIds.length;

  const handleToggleSelect = (customer) => {
    if (!customer?._id) return;

    const customerId = String(
      customer._id
    );

    if (!selectableSet.has(customerId)) {
      return;
    }

    onToggleSelect?.(customer);
  };

  const handleSelectAll = () => {
    if (selectableCustomerIds.length === 0) {
      return;
    }

    if (allVisibleSelected) {
      onClearSelection?.();
      return;
    }

    onSelectAll?.();
  };

  return {
    selectedSet,
    selectableSet,
    allVisibleSelected,
    selectedCount,
    handleToggleSelect,
    handleSelectAll,
  };
}