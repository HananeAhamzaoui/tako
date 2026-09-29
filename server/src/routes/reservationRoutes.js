const express = require("express");

const router = express.Router();

const reservationController = require("../controllers/reservationController");

const auth = require("../middleware/auth");
const permission = require("../middleware/permission");

// =====================================================
// GET ALL RESERVATIONS
// =====================================================

router.get(
  "/",
  auth,
  permission("reservations.read"),
  reservationController.getReservations,
);

// =====================================================
// GET RESERVATIONS BY TRIP
// =====================================================

router.get(
  "/trip/:tripId",
  auth,
  permission("reservations.read"),
  reservationController.getReservationsByTrip,
);

// =====================================================
// GET ALL CUSTOMERS FOR TRIP
// =====================================================

router.get(
  "/trip/:tripId/customers",
  auth,
  permission("reservations.read"),
  reservationController.getCustomersForTrip,
);

// =====================================================
// GET ONE RESERVATION
// =====================================================

router.get(
  "/:id",
  auth,
  permission("reservations.read"),
  reservationController.getReservation,
);

// =====================================================
// CREATE RESERVATION
// =====================================================

router.post(
  "/",
  auth,
  permission("reservations.create"),
  reservationController.createReservation,
);

// =====================================================
// ASSIGN CUSTOMER TO RESERVATION
// =====================================================

router.post(
  "/:reservationId/customers",
  auth,
  permission("reservations.update"),
  reservationController.assignCustomerToReservation,
);

// =====================================================
// REMOVE CUSTOMER FROM RESERVATION
// =====================================================

router.delete(
  "/:reservationId/customers/:customerId",
  auth,
  permission("reservations.update"),
  reservationController.removeCustomerFromReservation,
);

// =====================================================
// UPDATE RESERVATION
// =====================================================

router.put(
  "/:id",
  auth,
  permission("reservations.update"),
  reservationController.updateReservation,
);

// =====================================================
// DELETE RESERVATION
// =====================================================

router.delete(
  "/:id",
  auth,
  permission("reservations.delete"),
  reservationController.deleteReservation,
);

module.exports = router;
