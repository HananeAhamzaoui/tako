const Room = require("../models/Room");
const Hotel = require("../models/Hotel");
const Trip = require("../models/Trip");

const logAudit = require("../utils/auditLogger");

// =====================================================
// GET ALL ROOMS
// =====================================================

exports.getRooms = async (req, res) => {
  try {
    const rooms = await Room.find()
      .populate("tripId")
      .populate("hotelId")
      .sort({
        number: 1,
      });

    res.json(rooms);
  } catch (error) {
    console.error("GET ROOMS ERROR:", error);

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
    const room = await Room.findById(req.params.id)
      .populate("tripId")
      .populate("hotelId");

    if (!room) {
      return res.status(404).json({
        message: "Room not found",
      });
    }

    res.json(room);
  } catch (error) {
    console.error("GET ROOM ERROR:", error);

    res.status(500).json({
      message: error.message,
    });
  }
};

// =====================================================
// GET ROOMS BY HOTEL
// =====================================================
//
// GET /rooms/hotel/:hotelId?tripId=XXXXXXXX
//
// Both tripId and hotelId are required.
//
// IMPORTANT:
// The hotel must belong to the trip.
//
// =====================================================

exports.getRoomsByHotel = async (req, res) => {
  try {
    const { hotelId } = req.params;
    const { tripId } = req.query;

    // =================================================
    // VALIDATE TRIP ID
    // =================================================

    if (!tripId) {
      return res.status(400).json({
        message: "Trip is required",
      });
    }

    // =================================================
    // FIND TRIP
    // =================================================

    const trip = await Trip.findById(tripId);

    if (!trip) {
      return res.status(404).json({
        message: "Trip not found",
      });
    }

    // =================================================
    // FIND HOTEL
    // =================================================

    const hotel = await Hotel.findById(hotelId);

    if (!hotel) {
      return res.status(404).json({
        message: "Hotel not found",
      });
    }

    // =================================================
    // CHECK HOTEL BELONGS TO TRIP
    // =================================================

    const hotelAttachedToTrip = trip.hotelIds?.some(
      (id) => id.toString() === hotel._id.toString(),
    );

    if (!hotelAttachedToTrip) {
      return res.status(400).json({
        message: "This hotel is not connected to this trip",
      });
    }

    // =================================================
    // GET ROOMS
    // =================================================

    const rooms = await Room.find({
      tripId,
      hotelId,
    })
      .populate("tripId")
      .populate("hotelId")
      .sort({
        number: 1,
      });

    res.json(rooms);
  } catch (error) {
    console.error("GET ROOMS BY HOTEL ERROR:", error);

    res.status(500).json({
      message: error.message,
    });
  }
};

// =====================================================
// GET ROOMS BY TRIP
// =====================================================
//
// GET /rooms/trip/:tripId
//
// Returns all rooms belonging to this trip.
//
// =====================================================

exports.getRoomsByTrip = async (req, res) => {
  try {
    const { tripId } = req.params;

    // =================================================
    // FIND TRIP
    // =================================================

    const trip = await Trip.findById(tripId);

    if (!trip) {
      return res.status(404).json({
        message: "Trip not found",
      });
    }

    // =================================================
    // GET ROOMS
    // =================================================

    const rooms = await Room.find({
      tripId,
    })
      .populate("tripId")
      .populate("hotelId")
      .sort({
        hotelId: 1,
        number: 1,
      });

    res.json(rooms);
  } catch (error) {
    console.error("GET ROOMS BY TRIP ERROR:", error);

    res.status(500).json({
      message: error.message,
    });
  }
};

// =====================================================
// GET ROOMS BY TRIP + HOTEL
// =====================================================
//
// GET /rooms/trip/:tripId/hotel/:hotelId
//
// =====================================================

exports.getRoomsByTripAndHotel = async (req, res) => {
  try {
    const { tripId, hotelId } = req.params;

    // =================================================
    // FIND TRIP
    // =================================================

    const trip = await Trip.findById(tripId);

    if (!trip) {
      return res.status(404).json({
        message: "Trip not found",
      });
    }

    // =================================================
    // FIND HOTEL
    // =================================================

    const hotel = await Hotel.findById(hotelId);

    if (!hotel) {
      return res.status(404).json({
        message: "Hotel not found",
      });
    }

    // =================================================
    // CHECK HOTEL BELONGS TO TRIP
    // =================================================

    const hotelAttachedToTrip = trip.hotelIds?.some(
      (id) => id.toString() === hotel._id.toString(),
    );

    if (!hotelAttachedToTrip) {
      return res.status(400).json({
        message: "This hotel is not connected to this trip",
      });
    }

    // =================================================
    // GET ROOMS
    // =================================================

    const rooms = await Room.find({
      tripId,
      hotelId,
    })
      .populate("tripId")
      .populate("hotelId")
      .sort({
        number: 1,
      });

    res.json(rooms);
  } catch (error) {
    console.error("GET ROOMS BY TRIP AND HOTEL ERROR:", error);

    res.status(500).json({
      message: error.message,
    });
  }
};

// =====================================================
// CREATE ROOM
// =====================================================
//
// Body:
//
// {
//   tripId,
//   hotelId,
//   type,
//   capacity,
//   note
// }
//
// IMPORTANT:
//
// The hotel MUST already be attached to the trip.
//
// =====================================================

exports.createRoom = async (req, res) => {
  try {
    const { tripId, hotelId, type, capacity, note } = req.body;

    // =================================================
    // VALIDATE TRIP
    // =================================================

    if (!tripId) {
      return res.status(400).json({
        message: "Trip is required",
      });
    }

    // =================================================
    // VALIDATE HOTEL
    // =================================================

    if (!hotelId) {
      return res.status(400).json({
        message: "Hotel is required",
      });
    }

    // =================================================
    // VALIDATE ROOM TYPE
    // =================================================

    if (!type) {
      return res.status(400).json({
        message: "Room type is required",
      });
    }

    // =================================================
    // VALIDATE CAPACITY
    // =================================================

    if (capacity === undefined || capacity === null) {
      return res.status(400).json({
        message: "Room capacity is required",
      });
    }

    // =================================================
    // FIND TRIP
    // =================================================

    const trip = await Trip.findById(tripId);

    if (!trip) {
      return res.status(404).json({
        message: "Trip not found",
      });
    }

    // =================================================
    // FIND HOTEL
    // =================================================

    const hotel = await Hotel.findById(hotelId);

    if (!hotel) {
      return res.status(404).json({
        message: "Hotel not found",
      });
    }

    // =================================================
    // IMPORTANT:
    // CHECK HOTEL IS ATTACHED TO THIS TRIP
    // =================================================

    const hotelAttachedToTrip = trip.hotelIds?.some(
      (id) => id.toString() === hotel._id.toString(),
    );

    if (!hotelAttachedToTrip) {
      return res.status(400).json({
        message:
          "This hotel is not connected to this trip. Add the hotel to the trip first.",
      });
    }

    // =================================================
    // VALIDATE ROOM TYPE
    // =================================================

    const allowedTypes = ["عائلة", "رجال", "نساء"];

    if (!allowedTypes.includes(type)) {
      return res.status(400).json({
        message: "Invalid room type",
      });
    }

    // =================================================
    // PARSE CAPACITY
    // =================================================

    const parsedCapacity = Number(capacity);

    if (
      !Number.isInteger(parsedCapacity) ||
      parsedCapacity < 1 ||
      parsedCapacity > 5
    ) {
      return res.status(400).json({
        message: "Room capacity must be between 1 and 5",
      });
    }

    // =================================================
    // FIND LAST ROOM
    // =================================================
    //
    // Room numbers restart for every:
    //
    // Trip + Hotel
    //
    // Example:
    //
    // Trip A / Anjum
    // Room 1
    // Room 2
    //
    // Trip A / Saraya
    // Room 1
    //
    // Trip B / Anjum
    // Room 1
    //
    // =================================================

    const lastRoom = await Room.findOne({
      tripId,
      hotelId,
    }).sort({
      number: -1,
    });

    // =================================================
    // AUTO ROOM NUMBER
    // =================================================

    const number = lastRoom ? lastRoom.number + 1 : 1;

    // =================================================
    // CREATE ROOM
    // =================================================

    const room = await Room.create({
      tripId,
      hotelId,
      number,
      type,
      capacity: parsedCapacity,
      note: typeof note === "string" ? note.trim() : "",
    });

    // =================================================
    // AUDIT LOG
    // =================================================

    await logAudit({
      action: "CREATE",

      entity: "Room",

      entityId: room._id,

      userId: req.user.id,

      description:
        `Created room ${room.number} in ${hotel.name || "hotel"} ` +
        `for ${trip.name || "trip"}`,

      oldData: null,

      newData: {
        tripId: room.tripId,
        hotelId: room.hotelId,
        number: room.number,
        type: room.type,
        capacity: room.capacity,
        note: room.note,
      },
    });

    // =================================================
    // POPULATE RESULT
    // =================================================

    const populatedRoom = await Room.findById(room._id)
      .populate("tripId")
      .populate("hotelId");

    // =================================================
    // RESPONSE
    // =================================================

    res.status(201).json(populatedRoom);
  } catch (error) {
    console.error("CREATE ROOM ERROR:", error);

    // =================================================
    // DUPLICATE ROOM
    // =================================================

    if (error.code === 11000) {
      return res.status(409).json({
        message: "رقم الغرفة موجود بالفعل في هذا الفندق وهذه الرحلة",
      });
    }

    // =================================================
    // VALIDATION ERROR
    // =================================================

    if (error.name === "ValidationError") {
      return res.status(400).json({
        message: "Validation failed",

        errors: Object.fromEntries(
          Object.entries(error.errors).map(([field, value]) => [
            field,
            value.message,
          ]),
        ),
      });
    }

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
    // =================================================
    // GET OLD ROOM
    // =================================================

    const oldRoom = await Room.findById(req.params.id);

    if (!oldRoom) {
      return res.status(404).json({
        message: "Room not found",
      });
    }

    // =================================================
    // SAVE OLD DATA
    // =================================================

    const oldData = {
      tripId: oldRoom.tripId,
      hotelId: oldRoom.hotelId,
      number: oldRoom.number,
      type: oldRoom.type,
      capacity: oldRoom.capacity,
      note: oldRoom.note,
    };

    // =================================================
    // DETERMINE NEW TRIP/HOTEL
    // =================================================

    const newTripId = req.body.tripId || oldRoom.tripId;

    const newHotelId = req.body.hotelId || oldRoom.hotelId;

    // =================================================
    // FIND NEW TRIP
    // =================================================

    const trip = await Trip.findById(newTripId);

    if (!trip) {
      return res.status(404).json({
        message: "Trip not found",
      });
    }

    // =================================================
    // FIND NEW HOTEL
    // =================================================

    const hotel = await Hotel.findById(newHotelId);

    if (!hotel) {
      return res.status(404).json({
        message: "Hotel not found",
      });
    }

    // =================================================
    // CHECK HOTEL BELONGS TO TRIP
    // =================================================

    const hotelAttachedToTrip = trip.hotelIds?.some(
      (id) => id.toString() === hotel._id.toString(),
    );

    if (!hotelAttachedToTrip) {
      return res.status(400).json({
        message:
          "This hotel is not connected to this trip. Add the hotel to the trip first.",
      });
    }

    // =================================================
    // PREPARE UPDATE DATA
    // =================================================

    const updateData = {
      ...req.body,
      tripId: newTripId,
      hotelId: newHotelId,
    };

    // =================================================
    // UPDATE ROOM
    // =================================================

    const room = await Room.findByIdAndUpdate(req.params.id, updateData, {
      new: true,
      runValidators: true,
    })
      .populate("tripId")
      .populate("hotelId");

    if (!room) {
      return res.status(404).json({
        message: "Room not found",
      });
    }

    // =================================================
    // AUDIT LOG
    // =================================================

    await logAudit({
      action: "UPDATE",

      entity: "Room",

      entityId: room._id,

      userId: req.user.id,

      description: `Updated room ${room.number}`,

      oldData,

      newData: {
        tripId: room.tripId?._id || room.tripId,

        hotelId: room.hotelId?._id || room.hotelId,

        number: room.number,

        type: room.type,

        capacity: room.capacity,

        note: room.note,
      },
    });

    // =================================================
    // RESPONSE
    // =================================================

    res.json(room);
  } catch (error) {
    console.error("UPDATE ROOM ERROR:", error);

    // =================================================
    // DUPLICATE ROOM
    // =================================================

    if (error.code === 11000) {
      return res.status(409).json({
        message: "رقم الغرفة موجود بالفعل في هذا الفندق وهذه الرحلة",
      });
    }

    // =================================================
    // VALIDATION ERROR
    // =================================================

    if (error.name === "ValidationError") {
      return res.status(400).json({
        message: "Validation failed",

        errors: Object.fromEntries(
          Object.entries(error.errors).map(([field, value]) => [
            field,
            value.message,
          ]),
        ),
      });
    }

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
    // =================================================
    // FIND ROOM
    // =================================================

    const room = await Room.findById(req.params.id);

    if (!room) {
      return res.status(404).json({
        message: "Room not found",
      });
    }

    // =================================================
    // SAVE OLD DATA
    // =================================================

    const oldData = {
      tripId: room.tripId,
      hotelId: room.hotelId,
      number: room.number,
      type: room.type,
      capacity: room.capacity,
      note: room.note,
    };

    // =================================================
    // DELETE ROOM
    // =================================================

    await Room.findByIdAndDelete(req.params.id);

    // =================================================
    // AUDIT LOG
    // =================================================

    await logAudit({
      action: "DELETE",

      entity: "Room",

      entityId: room._id,

      userId: req.user.id,

      description: `Deleted room ${room.number}`,

      oldData,

      newData: null,
    });

    // =================================================
    // RESPONSE
    // =================================================

    res.json({
      message: "Room deleted",
    });
  } catch (error) {
    console.error("DELETE ROOM ERROR:", error);

    res.status(500).json({
      message: error.message,
    });
  }
};
