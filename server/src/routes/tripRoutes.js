const express = require("express");

const router = express.Router();

const {
  getTrips,
  getTrip,
  createTrip,
  updateTrip,
  deleteTrip,
} = require("../controllers/tripController");

const auth = require("../middleware/auth");
const permission = require("../middleware/permission");

router.get("/", auth, permission("trips.read"), getTrips);

router.get("/:id", auth, permission("trips.read"), getTrip);

router.post("/", auth, permission("trips.create"), createTrip);

router.put("/:id", auth, permission("trips.update"), updateTrip);

router.delete("/:id", auth, permission("trips.delete"), deleteTrip);

module.exports = router;
