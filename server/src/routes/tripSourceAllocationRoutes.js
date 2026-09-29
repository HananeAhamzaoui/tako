// const express = require("express");

// const router = express.Router();

// const {
//   getTripAllocations,
//   getTripSeatStatistics,
//   createTripAllocation,
//   updateTripAllocation,
//   deleteTripAllocation,
// } = require("../controllers/tripSourceAllocationController");

// const auth = require("../middleware/auth");
// const permission = require("../middleware/permission");

// // =====================================================
// // GET ALLOCATIONS FOR TRIP
// // =====================================================

// router.get("/trip/:tripId", auth, permission("trips.read"), getTripAllocations);

// // =====================================================
// // GET TRIP SEAT STATISTICS
// // =====================================================

// router.get(
//   "/trip/:tripId/statistics",
//   auth,
//   permission("trips.read"),
//   getTripSeatStatistics,
// );

// // =====================================================
// // CREATE ALLOCATION
// // =====================================================

// router.post("/", auth, permission("trips.create"), createTripAllocation);

// // =====================================================
// // UPDATE ALLOCATION
// // =====================================================

// router.put("/:id", auth, permission("trips.update"), updateTripAllocation);

// // =====================================================
// // DELETE / RELEASE ALLOCATION
// // =====================================================

// router.delete("/:id", auth, permission("trips.delete"), deleteTripAllocation);

// module.exports = router;
