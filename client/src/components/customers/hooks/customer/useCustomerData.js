
import { useQuery } from "@tanstack/react-query";
import {
  getTripRequest,
  getTripCustomersRequest,
} from "./customerRequests";
import { sortCustomerHotels } from "../../utils/customerUtils";

// =====================================================
// CUSTOMER DATA
// =====================================================

export default function useCustomerData(tripId) {
  // MongoDB ObjectIds must contain exactly 24 hexadecimal characters.
  const isValidTripId =
    typeof tripId === "string" && /^[a-f\d]{24}$/i.test(tripId);

  // ===================================================
  // TRIP
  // ===================================================

  const {
    data: trip = null,
    isLoading: isTripLoading,
    isError: isTripError,
    error: tripError,
  } = useQuery({
    queryKey: ["trip", tripId],
    queryFn: () => getTripRequest(tripId),
    enabled: isValidTripId,
    retry: (failureCount, error) => {
      if (
        error?.response?.status === 404 ||
        error?.response?.status === 400
      ) {
        return false;
      }

      return failureCount < 2;
    },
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
    enabled: isValidTripId && !!trip && !isTripError,
  });

  return {
    trip,
    isTripLoading,
    isTripError,
    tripError,
    data,
    isLoading,
    isFetching,
  };
}
