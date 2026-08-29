import { useMemo, useState } from "react";

import { useNavigate, useParams } from "react-router-dom";

import { useQuery, useQueryClient } from "@tanstack/react-query";

import api from "../../../api";

import {
  sortCustomerHotels,
  filterCustomerHotels,
  getCustomerStatistics,
  getUniqueHotels,
} from "../utils/customerUtils";

export default function useCustomers() {
  const queryClient = useQueryClient();

  const navigate = useNavigate();

  const { tripId: urlTripId } = useParams();

  // =====================================================
  // TRIP
  // =====================================================

  const tripId = urlTripId || null;

  // =====================================================
  // FILTERS
  // =====================================================

  const [search, setSearch] = useState("");

  const [statusFilter, setStatusFilter] = useState("all");

  const [hotelFilter, setHotelFilter] = useState("all");

  // =====================================================
  // LOAD DATA
  // =====================================================

  const {
    data = [],
    isLoading,
    isFetching,
  } = useQuery({
    queryKey: ["customers", tripId],

    queryFn: async () => {
      if (!tripId) {
        return [];
      }

      const response = await api.get(`/customers/trip/${tripId}`);

      const responseData = Array.isArray(response.data) ? response.data : [];

      return sortCustomerHotels(responseData);
    },

    enabled: !!tripId,
  });

  // =====================================================
  // STATISTICS
  // =====================================================

  const statistics = useMemo(() => getCustomerStatistics(data), [data]);

  // =====================================================
  // FILTERED HOTELS
  // =====================================================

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

  // =====================================================
  // HOTELS FOR SELECT
  // =====================================================

  const filterHotels = useMemo(() => getUniqueHotels(data), [data]);

  // =====================================================
  // TRIP CHANGE
  // =====================================================

  const handleTripChange = (id) => {
    const nextTripId = id || null;

    // Reset filters
    setSearch("");
    setStatusFilter("all");
    setHotelFilter("all");

    // Close any currently selected trip
    if (!nextTripId) {
      navigate("/customers");
      return;
    }

    // Selected trip becomes part of the URL
    navigate(`/customers/${nextTripId}`);
  };

  // =====================================================
  // UPDATE CUSTOMER LOCALLY
  // =====================================================

  const updateCustomer = (customerId, updates) => {
    if (!tripId || !customerId) {
      return;
    }

    queryClient.setQueryData(["customers", tripId], (oldData) => {
      if (!Array.isArray(oldData)) {
        return oldData;
      }

      const updatedData = oldData.map((customer) => {
        if (customer._id !== customerId) {
          return customer;
        }

        return {
          ...customer,
          ...updates,
        };
      });

      return sortCustomerHotels(updatedData);
    });
  };

  // =====================================================
  // REFRESH
  // =====================================================

  const refreshCustomers = async () => {
    if (!tripId) {
      return;
    }

    await queryClient.invalidateQueries({
      queryKey: ["customers", tripId],
    });
  };

  // =====================================================
  // RESET FILTERS
  // =====================================================

  const resetFilters = () => {
    setSearch("");
    setStatusFilter("all");
    setHotelFilter("all");
  };

  // =====================================================
  // RETURN
  // =====================================================

  return {
    tripId,

    data,
    filteredHotels,
    filterHotels,

    isLoading,
    isFetching,

    statistics,

    search,
    setSearch,

    statusFilter,
    setStatusFilter,

    hotelFilter,
    setHotelFilter,

    handleTripChange,
    refreshCustomers,
    resetFilters,
    updateCustomer,
  };
}
