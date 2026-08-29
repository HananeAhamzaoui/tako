const express = require("express");

const router = express.Router();

const {
  getHotels,
  getHotelsByTrip,
  getHotel,
  createHotel,
  createHotelForTrip,
  attachHotelToTrip,
  removeHotelFromTrip,
  updateHotel,
  deleteHotel,
} = require("../controllers/hotelController");

const auth = require("../middleware/auth");
const permission = require("../middleware/permission");

// =====================================================
// GET ALL HOTELS
// =====================================================

router.get("/", auth, permission("hotels.read"), getHotels);

// =====================================================
// GET HOTELS OF TRIP
// =====================================================
//
// IMPORTANT:
// This MUST come before /:id
//
// GET /hotels/trip/:tripId
//
// =====================================================

router.get("/trip/:tripId", auth, permission("hotels.read"), getHotelsByTrip);

// =====================================================
// ATTACH EXISTING HOTEL TO TRIP
// =====================================================
//
// POST /hotels/attach-to-trip
//
// =====================================================

router.post(
  "/attach-to-trip",
  auth,
  permission("hotels.create"),
  attachHotelToTrip,
);

// =====================================================
// CREATE HOTEL + ATTACH TO TRIP
// =====================================================
//
// POST /hotels/create-for-trip
//
// =====================================================

router.post(
  "/create-for-trip",
  auth,
  permission("hotels.create"),
  createHotelForTrip,
);

// =====================================================
// REMOVE HOTEL FROM TRIP
// =====================================================

router.delete(
  "/trip/:tripId/hotel/:hotelId",
  auth,
  permission("hotels.update"),
  removeHotelFromTrip,
);

// =====================================================
// CREATE HOTEL
// =====================================================

router.post("/", auth, permission("hotels.create"), createHotel);

// =====================================================
// GET ONE HOTEL
// =====================================================

router.get("/:id", auth, permission("hotels.read"), getHotel);

// =====================================================
// UPDATE HOTEL
// =====================================================

router.put("/:id", auth, permission("hotels.update"), updateHotel);

// =====================================================
// DELETE HOTEL
// =====================================================

router.delete("/:id", auth, permission("hotels.delete"), deleteHotel);

module.exports = router;
