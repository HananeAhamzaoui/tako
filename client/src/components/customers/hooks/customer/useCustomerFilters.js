import { useMemo, useState } from "react";

import {
  filterCustomerHotels,
  getCustomerStatistics,
  getUniqueHotels,
} from "../../utils/customerUtils";

// =====================================================
// CUSTOMER FILTERS
// =====================================================

export default function useCustomerFilters(data) {
  const [search, setSearch] = useState("");

  const [statusFilter, setStatusFilter] = useState("all");

  const [hotelFilter, setHotelFilter] = useState("all");

  // ===================================================
  // STATISTICS
  // ===================================================

  const statistics = useMemo(() => getCustomerStatistics(data), [data]);

  // ===================================================
  // FILTERED HOTELS
  // ===================================================

  const filteredHotels = useMemo(
    () =>
      filterCustomerHotels({
        data,
        search,
        statusFilter,
        hotelFilter,
      }),
    [data, search, statusFilter, hotelFilter],
  );

  // ===================================================
  // FILTER HOTELS
  // ===================================================

  const filterHotels = useMemo(() => getUniqueHotels(data), [data]);

  // ===================================================
  // TABLE CUSTOMERS
  // ===================================================

  const tableCustomers = useMemo(() => {
    return filteredHotels.flatMap((hotelItem) => {
      const hotel = hotelItem?.hotel || hotelItem || null;

      const rooms = Array.isArray(hotelItem?.rooms) ? hotelItem.rooms : [];

      return rooms.flatMap((room) => {
        const customers = Array.isArray(room?.customers) ? room.customers : [];

        return customers.map((customer) => ({
          customer,
          hotel,
          room,
        }));
      });
    });
  }, [filteredHotels]);

  // ===================================================
  // CARD CUSTOMERS
  // ===================================================

  const cardCustomers = useMemo(() => {
    return filteredHotels.flatMap((hotelItem) => {
      const rooms = Array.isArray(hotelItem?.rooms) ? hotelItem.rooms : [];

      return rooms.flatMap((room) => {
        const customers = Array.isArray(room?.customers) ? room.customers : [];

        return customers;
      });
    });
  }, [filteredHotels]);

  // ===================================================
  // RESET
  // ===================================================

  const resetFilters = () => {
    setSearch("");
    setStatusFilter("all");
    setHotelFilter("all");
  };

  return {
    search,
    setSearch,

    statusFilter,
    setStatusFilter,

    hotelFilter,
    setHotelFilter,

    resetFilters,

    statistics,

    filteredHotels,
    filterHotels,

    tableCustomers,
    cardCustomers,
  };
}
