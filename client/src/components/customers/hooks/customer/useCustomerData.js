import { useQuery } from "@tanstack/react-query";

import { getTripRequest, getTripCustomersRequest } from "./customerRequests";

import { sortCustomerHotels } from "../../utils/customerUtils";

// =====================================================
// CUSTOMER DATA
// =====================================================

export default function useCustomerData(tripId) {
  // ===================================================
  // TRIP
  // ===================================================

  const { data: trip = null, isLoading: isTripLoading } = useQuery({
    queryKey: ["trip", tripId],

    queryFn: () => getTripRequest(tripId),

    enabled: !!tripId,
  });

  // ===================================================
  // CUSTOMERS
  // ===================================================

  const {
    data = [],
    isLoading,
    isFetching,
  } = useQuery({
    queryKey: ["customers", tripId],

    queryFn: async () => {
      const responseData = await getTripCustomersRequest(tripId);

      return sortCustomerHotels(responseData);
    },

    enabled: !!tripId,
  });

  return {
    trip,
    isTripLoading,

    data,

    isLoading,
    isFetching,
  };
}
