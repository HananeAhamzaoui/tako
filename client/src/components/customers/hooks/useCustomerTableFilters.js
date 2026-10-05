import { useState } from "react";

export default function useCustomerTableFilters() {
  const [columnFilters, setColumnFilters] = useState({});

  const setColumnFilter = (key, value) => {
    setColumnFilters((prev) => {
      if (!value) {
        const next = {
          ...prev,
        };

        delete next[key];

        return next;
      }

      return {
        ...prev,
        [key]: value,
      };
    });
  };

  const clearAllFilters = () => {
    setColumnFilters({});
  };

  const activeFilterCount = Object.values(
    columnFilters
  ).filter(
    (value) =>
      String(value || "").trim() !== ""
  ).length;

  return {
    columnFilters,
    setColumnFilters,
    setColumnFilter,
    clearAllFilters,
    activeFilterCount,
  };
}