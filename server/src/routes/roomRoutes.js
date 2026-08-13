const express = require("express");

const router = express.Router();

const {
  getRooms,
  getRoom,
  getRoomsByHotel,
  createRoom,
  updateRoom,
  deleteRoom,
} = require("../controllers/roomController");

const auth = require("../middleware/auth");
const permission = require("../middleware/permission");

// ALL ROOMS

router.get("/", auth, permission("rooms.read"), getRooms);

// ROOMS OF ONE HOTEL

router.get("/hotel/:hotelId", auth, permission("rooms.read"), getRoomsByHotel);

// ONE ROOM

router.get("/:id", auth, permission("rooms.read"), getRoom);

// CREATE

router.post("/", auth, permission("rooms.create"), createRoom);

// UPDATE

router.put("/:id", auth, permission("rooms.update"), updateRoom);

// DELETE

router.delete("/:id", auth, permission("rooms.delete"), deleteRoom);

module.exports = router;
