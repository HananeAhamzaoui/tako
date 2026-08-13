const Room = require("../models/Room");
const Hotel = require("../models/Hotel");

// =====================================================
// GET ALL ROOMS
// =====================================================

exports.getRooms = async (req, res) => {
  try {
    const rooms = await Room.find().populate("hotelId").sort({ number: 1 });

    res.json(rooms);
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

// =====================================================
// GET ONE ROOM
// =====================================================

exports.getRoom = async (req, res) => {
  try {
    const room = await Room.findById(req.params.id).populate("hotelId");

    if (!room) {
      return res.status(404).json({
        message: "Room not found",
      });
    }

    res.json(room);
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

// =====================================================
// GET ROOMS BY HOTEL
// =====================================================

exports.getRoomsByHotel = async (req, res) => {
  try {
    const rooms = await Room.find({
      hotelId: req.params.hotelId,
    }).sort({ number: 1 });

    res.json(rooms);
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

// =====================================================
// CREATE ROOM
// =====================================================

exports.createRoom = async (req, res) => {
  try {
    const { hotelId, type, capacity, note } = req.body;

    if (!hotelId) {
      return res.status(400).json({
        message: "Hotel is required",
      });
    }

    const hotel = await Hotel.findById(hotelId);

    if (!hotel) {
      return res.status(404).json({
        message: "Hotel not found",
      });
    }

    if (!type) {
      return res.status(400).json({
        message: "Room type is required",
      });
    }

    if (!capacity) {
      return res.status(400).json({
        message: "Room capacity is required",
      });
    }

    // Find last room number in this hotel
    const lastRoom = await Room.findOne({
      hotelId,
    }).sort({
      number: -1,
    });

    const number = lastRoom ? lastRoom.number + 1 : 1;

    const room = await Room.create({
      hotelId,
      number,
      type,
      capacity,
      note: note || "",
    });

    res.status(201).json(room);
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

// =====================================================
// UPDATE ROOM
// =====================================================

exports.updateRoom = async (req, res) => {
  try {
    const room = await Room.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });

    if (!room) {
      return res.status(404).json({
        message: "Room not found",
      });
    }

    res.json(room);
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

// =====================================================
// DELETE ROOM
// =====================================================

exports.deleteRoom = async (req, res) => {
  try {
    const room = await Room.findById(req.params.id);

    if (!room) {
      return res.status(404).json({
        message: "Room not found",
      });
    }

    await Room.findByIdAndDelete(req.params.id);

    res.json({
      message: "Room deleted",
    });
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};
