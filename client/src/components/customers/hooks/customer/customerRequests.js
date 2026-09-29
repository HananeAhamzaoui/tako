import api from "../../../../api";

// =====================================================
// CUSTOMER REQUESTS
// =====================================================

export const updateCustomerNotesRequest = (customerId, notes) => {
  return api.put(`/customers/${customerId}`, {
    note: notes,
  });
};

export const getCustomerRequest = async (customerId) => {
  if (!customerId) {
    return null;
  }

  const response = await api.get(`/customers/${customerId}`);

  return response?.data || null;
};

export const deleteCustomerRequest = (customerId) => {
  return api.delete(`/customers/${customerId}`);
};

// =====================================================
// TRIP
// =====================================================

export const getTripRequest = async (tripId) => {
  if (!tripId) {
    return null;
  }

  const response = await api.get(`/trips/${tripId}`);

  return response?.data || null;
};

// =====================================================
// CUSTOMERS
// =====================================================

export const getTripCustomersRequest = async (tripId) => {
  if (!tripId) {
    return [];
  }

  const response = await api.get(`/customers/trip/${tripId}`);

  return Array.isArray(response?.data) ? response.data : [];
};

// =====================================================
// BULK TRIPS
// =====================================================

export const getTripsRequest = async () => {
  const response = await api.get("/trips");

  return Array.isArray(response?.data)
    ? response.data
    : Array.isArray(response?.data?.trips)
      ? response.data.trips
      : Array.isArray(response?.data?.data)
        ? response.data.data
        : [];
};

// =====================================================
// BULK HOTELS
// =====================================================

export const getTripHotelsRequest = async (tripId) => {
  if (!tripId) {
    return [];
  }

  const response = await api.get(`/hotels/trip/${tripId}`);

  return Array.isArray(response?.data)
    ? response.data
    : Array.isArray(response?.data?.hotels)
      ? response.data.hotels
      : Array.isArray(response?.data?.data)
        ? response.data.data
        : [];
};

// =====================================================
// BULK ROOMS
// =====================================================

export const getTripRoomsRequest = async (tripId) => {
  if (!tripId) {
    return [];
  }

  try {
    const response = await api.get(`/rooms?tripId=${tripId}`);

    return Array.isArray(response?.data)
      ? response.data
      : Array.isArray(response?.data?.rooms)
        ? response.data.rooms
        : Array.isArray(response?.data?.data)
          ? response.data.data
          : [];
  } catch (error) {
    const fallbackResponse = await api.get(`/rooms/trip/${tripId}`);

    return Array.isArray(fallbackResponse?.data)
      ? fallbackResponse.data
      : Array.isArray(fallbackResponse?.data?.rooms)
        ? fallbackResponse.data.rooms
        : Array.isArray(fallbackResponse?.data?.data)
          ? fallbackResponse.data.data
          : [];
  }
};

// =====================================================
// DELETE ROOM
// =====================================================

export const deleteRoomRequest = (roomId) => {
  return api.delete(`/rooms/${roomId}`);
};

// =====================================================
// BULK MOVE
// =====================================================

export const moveCustomersRequest = (payload) => {
  return api.put("/customers/move-many", payload);
};

// =====================================================
// BULK DELETE
// =====================================================

export const deleteCustomersRequest = (customerIds) => {
  return api.delete("/customers/delete-many", {
    data: {
      customerIds,
    },
  });
};
