
import { useCallback, useState } from "react";

import { useNavigate, useParams } from "react-router-dom";

import { getCurrentUser } from "./customer/customerHelpers";

import {
  getCustomerPermissions,
  getCustomerNames,
  getCustomerAccountData,
  getCustomerResponsibleName,
  getCustomerCreatedByData,
  formatCustomerDateTime,
  formatCustomerDate,
  normalizeCustomerNotes,
  getCustomerTripRoom,
  getCustomerHotelName,
  getCustomerRoomCapacity,
  getCustomerRoomId,
  getCustomerRoomRelation,
  getCustomerDocumentsStatus,
} from "./customer/customerHelpers";

import {
  updateCustomerNotesRequest,
  getCustomerRequest,
  deleteCustomerRequest,
} from "./customer/customerRequests";

import useCustomerData from "./customer/useCustomerData";
import useCustomerFilters from "./customer/useCustomerFilters";
import useCustomerSelection from "./customer/useCustomerSelection";
import useCustomerActions from "./customer/useCustomerActions";
import useCustomerHotels from "./customer/useCustomerHotels";
import useCustomerBulk from "./customer/useCustomerBulk";

import { useQueryClient } from "@tanstack/react-query";

import { sortCustomerHotels } from "../utils/customerUtils";

// =====================================================
// PUBLIC HOOK
// =====================================================

export default function useCustomers() {
  const queryClient = useQueryClient();

  const navigate = useNavigate();

  const params = useParams();

  const user = getCurrentUser();

  // ===================================================
  // PERMISSIONS
  // ===================================================

  const hasPermission = useCallback(
    (permission) => {
      const permissions = Array.isArray(user?.permissions)
        ? user.permissions
        : Array.isArray(user?.role?.permissions)
          ? user.role.permissions
          : [];

      return permissions.some((item) =>
        typeof item === "string"
          ? item === permission
          : item?.key === permission,
      );
    },
    [user],
  );

  // ===================================================
  // TRIP
  // ===================================================

  const tripId = params?.tripId || params?.id || null;

  // ===================================================
  // DATA
  // ===================================================

  const {
    trip,
    isTripLoading,
    isTripError,
    tripError,
    data,
    isLoading,
    isFetching,
  } = useCustomerData(tripId);

  // ===================================================
  // FILTERS
  // ===================================================

  const {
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
  } = useCustomerFilters(data);

  // ===================================================
  // SELECTION
  // ===================================================

  const {
    selectedCustomerIds,
    setSelectedCustomerIds,
    selectedCount,
    cardCustomerIds,
    selectableCustomerIds,
    allVisibleSelected,
    handleToggleCustomerSelection,
    handleSelectAllCustomers,
    handleClearSelection,
  } = useCustomerSelection(cardCustomers, user);

  // ===================================================
  // ACTIONS
  // ===================================================

  const {
    getCustomer,
    refreshCustomers,
    updateCustomer,
    handleDeleteCustomer,
  } = useCustomerActions(tripId, setSelectedCustomerIds);

  // ===================================================
  // HOTELS / ROOMS
  // ===================================================

  const {
    handleAddHotel,
    handleHotelAdded,
    handleOpenRoom,
    handleOpenRoomEdit,
    handleDeleteRoom,
    handleOpenCustomer,
  } = useCustomerHotels(tripId, refreshCustomers);

  // ===================================================
  // BULK
  // ===================================================

  const bulk = useCustomerBulk({
    tripId,
    selectedCustomerIds,
    setSelectedCustomerIds,
    hasPermission,
    refreshCustomers,
  });

  // ===================================================
  // VIEW
  // ===================================================

  const [viewMode, setViewMode] = useState("cards");

  // ===================================================
  // SEAT STATISTICS
  // ===================================================
  // ===================================================
  // SEAT STATISTICS
  // ===================================================

  const totalSeats = Number(trip?.bookedSeats || 0);

  // Get all customers from all hotels and rooms
  const allCustomers = (data || []).flatMap((hotel) =>
    (hotel.rooms || []).flatMap((room) =>
      room.customers || []
    )
  );

  // Count only customers who require a ticket
  const customers = allCustomers.filter(
    (customer) => customer.ticketRequired === true
  ).length;

  const freeSeats = Math.max(totalSeats - customers, 0);

  const seatStatistics = {
    totalSeats,
    freeSeats,
  };

  // ===================================================
  // TRIP CHANGE
  // ===================================================

  const handleTripChange = (id) => {
    const nextTripId = id || null;

    setSearch("");
    setStatusFilter("all");
    setHotelFilter("all");
    setSelectedCustomerIds([]);

    if (!nextTripId) {
      navigate("/customers");
      return;
    }

    navigate(`/customers/${nextTripId}`);
  };

  // ===================================================
  // RETURN
  // ===================================================

  return {
    tripId,

    trip,
    isTripLoading,
    isTripError,
    tripError,

    handleTripChange,

    data,

    filteredHotels,
    filterHotels,

    tableCustomers,
    cardCustomers,
    cardCustomerIds,

    getCustomer,

    isLoading,
    isFetching,

    statistics,
    seatStatistics,

    search,
    setSearch,

    statusFilter,
    setStatusFilter,

    hotelFilter,
    setHotelFilter,

    resetFilters,

    viewMode,
    setViewMode,

    hasPermission,

    updateCustomer,
    handleDeleteCustomer,

    handleAddHotel,
    handleHotelAdded,

    handleOpenRoom,
    handleOpenRoomEdit,
    handleDeleteRoom,
    handleOpenCustomer,

    refreshCustomers,

    selectedCustomerIds,
    setSelectedCustomerIds,

    selectedCount,
    selectableCustomerIds,
    allVisibleSelected,

    handleToggleCustomerSelection,
    handleSelectAllCustomers,
    handleClearSelection,

    // =================================================
    // BULK DELETE
    // =================================================

    bulkDeleteLoading: bulk.bulkDeleteLoading,

    handleBulkDelete: bulk.handleBulkDelete,
  };
}

// =====================================================
// KEEP ALL EXISTING NAMED EXPORTS
// =====================================================

export {
  getCurrentUser,
  getCustomerPermissions,
  getCustomerNames,
  getCustomerAccountData,
  getCustomerResponsibleName,
  getCustomerCreatedByData,
  formatCustomerDateTime,
  formatCustomerDate,
  normalizeCustomerNotes,
  getCustomerTripRoom,
  getCustomerHotelName,
  getCustomerRoomCapacity,
  getCustomerRoomId,
  getCustomerRoomRelation,
  getCustomerDocumentsStatus,
  updateCustomerNotesRequest,
  getCustomerRequest,
  deleteCustomerRequest,
};
