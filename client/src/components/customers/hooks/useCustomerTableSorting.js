import { useState } from "react";

export default function useCustomerTableSorting() {
  const [sortConfig, setSortConfig] = useState({
    key: null,
    direction: null,
  });

  const toggleSort = (key) => {
    setSortConfig((prev) => {
      if (prev.key !== key) {
        return {
          key,
          direction: "asc",
        };
      }

      if (prev.direction === "asc") {
        return {
          key,
          direction: "desc",
        };
      }

      return {
        key: null,
        direction: null,
      };
    });
  };

  const clearSort = () => {
    setSortConfig({
      key: null,
      direction: null,
    });
  };

  const resetSort = () => {
    setSortConfig({
      key: null,
      direction: null,
    });
  };

  const hasActiveSort =
    Boolean(sortConfig.key) &&
    Boolean(sortConfig.direction);

  return {
    sortConfig,
    setSortConfig,
    toggleSort,
    clearSort,
    resetSort,
    hasActiveSort,
  };
}