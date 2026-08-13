const express = require("express");

const router = express.Router();

const {
  getHotels,
  getHotelsByTrip,
  getHotel,
  createHotel,
  updateHotel,
  deleteHotel,
} = require("../controllers/hotelController");

const auth = require("../middleware/auth");
const permission = require("../middleware/permission");

router.get("/", auth, permission("hotels.read"), getHotels);

router.get("/:id", auth, permission("hotels.read"), getHotel);

router.post("/", auth, permission("hotels.create"), createHotel);

router.put("/:id", auth, permission("hotels.update"), updateHotel);

router.delete("/:id", auth, permission("hotels.delete"), deleteHotel);

module.exports = router;
