const mongoose = require("mongoose");

const Room = require("../models/Room");
const Hotel = require("../models/Hotel");
const Trip = require("../models/Trip");
const TripHotel = require("../models/TripHotel");
const Customer = require("../models/Customer");

const {
  auditRoomCreated,
  auditRoomUpdated,
  auditRoomDeleted,
  snapshotData,
} = require("../audits");

// =====================================================
// HELPERS
// =====================================================

const isValidObjectId = (id) => {
  return id && mongoose.Types.ObjectId.isValid(id);
};

const allowedRoomTypes = ["عائلة", "رجال", "نساء"];

const getUserId = (req) =>
  req.user?._id || req.user?.id || null;

const safeAudit = async (auditName, auditAction) => {
  try {
    await auditAction();
  } catch (error) {
    console.error(`${ auditName } ERROR: `, error);
  }
};

// =====================================================
// NORMALIZE NOTES
// =====================================================

const normalizeNotes = (note) => {
  if (!Array.isArray(note)) {
    return [];
  }

  return note
    .filter((item) => typeof item === "string")
    .map((item) => item.trim())
    .filter(Boolean);
};

// =====================================================
// BUILD ROOM AUDIT CONTEXT
// =====================================================

const buildRoomAuditContext = ({
  roomNumber,
  hotel,
  trip,
}) => ({
  roomNumber,
  hotelName: hotel?.name || "",
  tripName: trip?.name || trip?.title || "",
});

// =====================================================
// CHECK HOTEL BELONGS TO TRIP
// =====================================================

const isHotelAttachedToTrip = async (tripId, hotelId) => {
  const relation = await TripHotel.findOne({
    tripId,
    hotelId,
  }).lean();

  return !!relation;
};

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
      })
      .lean();

    // =================================================
    // GET OCCUPANCY FOR EACH ROOM
    // =================================================

    const roomIds = rooms.map((room) => room._id);

    const occupancy = await Customer.aggregate([
      {
        $match: {
          roomId: {
            $in: roomIds,
          },
        },
      },
      {
        $group: {
          _id: "$roomId",
          count: {
            $sum: 1,
          },
        },
      },
    ]);

    // =================================================
    // CREATE OCCUPANCY MAP
    // =================================================

    const occupancyMap = new Map(
      occupancy.map((item) => [
        String(item._id),
        item.count,
      ]),
    );

    // =================================================
    // ADD CURRENT OCCUPANCY TO ROOMS
    // =================================================

    const roomsWithOccupancy = rooms.map((room) => ({
      ...room,
      currentOccupancy:
        occupancyMap.get(String(room._id)) || 0,
    }));

    // =================================================
    // RESPONSE
    // =================================================

    res.json(roomsWithOccupancy);
  } catch (error) {
    console.error("GET ROOMS ERROR:", error);

    res.status(500).json({
      message: error.message || "Server error",
    });
  }
};

// =====================================================
// GET ONE ROOM
// =====================================================

exports.getRoom = async (req, res) => {
  try {
    const { id } = req.params;

    // =================================================
    // VALIDATE ID
    // =================================================

    if (!isValidObjectId(id)) {
      return res.status(400).json({
        message: "Invalid room ID",
      });
    }

    // =================================================
    // FIND ROOM
    // =================================================

    const room = await Room.findById(id)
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
      message: error.message || "Server error",
    });
  }
};

// =====================================================
// GET ROOMS BY HOTEL
// =====================================================

exports.getRoomsByHotel = async (req, res) => {
  try {
    const { hotelId } = req.params;
    const { tripId } = req.query;

    // =================================================
    // VALIDATE HOTEL ID
    // =================================================

    if (!isValidObjectId(hotelId)) {
      return res.status(400).json({
        message: "Invalid hotel ID",
      });
    }

    // =================================================
    // VALIDATE TRIP ID
    // =================================================

    if (!isValidObjectId(tripId)) {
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
    // CHECK TRIP + HOTEL RELATION
    // =================================================

    const hotelAttachedToTrip =
      await isHotelAttachedToTrip(tripId, hotelId);

    if (!hotelAttachedToTrip) {
      return res.status(400).json({
        message:
          "This hotel is not connected to this trip. Add the hotel to the trip first.",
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
      message: error.message || "Server error",
    });
  }
};

// =====================================================
// GET ROOMS BY TRIP
// =====================================================

exports.getRoomsByTrip = async (req, res) => {
  try {
    const { tripId } = req.params;

    // =================================================
    // VALIDATE ID
    // =================================================

    if (!isValidObjectId(tripId)) {
      return res.status(400).json({
        message: "Invalid trip ID",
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
      message: error.message || "Server error",
    });
  }
};

// =====================================================
// GET ROOMS BY TRIP + HOTEL
// =====================================================

exports.getRoomsByTripAndHotel = async (req, res) => {
  try {
    const { tripId, hotelId } = req.params;

    // =================================================
    // VALIDATE TRIP ID
    // =================================================

    if (!isValidObjectId(tripId)) {
      return res.status(400).json({
        message: "Invalid trip ID",
      });
    }

    // =================================================
    // VALIDATE HOTEL ID
    // =================================================

    if (!isValidObjectId(hotelId)) {
      return res.status(400).json({
        message: "Invalid hotel ID",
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
    // CHECK TRIP + HOTEL RELATION
    // =================================================

    const hotelAttachedToTrip =
      await isHotelAttachedToTrip(tripId, hotelId);

    if (!hotelAttachedToTrip) {
      return res.status(400).json({
        message:
          "This hotel is not connected to this trip. Add the hotel to the trip first.",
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
    console.error(
      "GET ROOMS BY TRIP AND HOTEL ERROR:",
      error,
    );

    res.status(500).json({
      message: error.message || "Server error",
    });
  }
};

// =====================================================
// CREATE ROOM
// =====================================================

exports.createRoom = async (req, res) => {
  try {
    const {
      tripId,
      hotelId,
      type,
      capacity,
      note,
    } = req.body;

    // =================================================
    // VALIDATE TRIP ID
    // =================================================

    if (!isValidObjectId(tripId)) {
      return res.status(400).json({
        message: "Trip is required",
      });
    }

    // =================================================
    // VALIDATE HOTEL ID
    // =================================================

    if (!isValidObjectId(hotelId)) {
      return res.status(400).json({
        message: "Hotel is required",
      });
    }

    // =================================================
    // VALIDATE TYPE
    // =================================================

    if (!type) {
      return res.status(400).json({
        message: "Room type is required",
      });
    }

    if (!allowedRoomTypes.includes(type)) {
      return res.status(400).json({
        message: "Invalid room type",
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
    // VALIDATE NOTE
    // =================================================

    if (note !== undefined && !Array.isArray(note)) {
      return res.status(400).json({
        message: "Note must be an array",
      });
    }

    const normalizedNote = normalizeNotes(note);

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
    // CHECK TRIP + HOTEL RELATION
    // =================================================

    const hotelAttachedToTrip =
      await isHotelAttachedToTrip(tripId, hotelId);

    if (!hotelAttachedToTrip) {
      return res.status(400).json({
        message:
          "This hotel is not connected to this trip. Add the hotel to the trip first.",
      });
    }

    // =================================================
    // FIND LAST ROOM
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

    const number = lastRoom
      ? Number(lastRoom.number) + 1
      : 1;

    // =================================================
    // CREATE ROOM
    // =================================================

    const room = await Room.create({
      tripId,
      hotelId,
      number,
      type,
      capacity: parsedCapacity,
      note: normalizedNote,
    });

    // =================================================
    // POPULATE RESULT
    // =================================================

    const populatedRoom = await Room.findById(room._id)
      .populate("tripId")
      .populate("hotelId");

    // =================================================
    // AUDIT: ROOM CREATED
    // =================================================

    await safeAudit("AUDIT ROOM CREATED", () =>
      auditRoomCreated({
        room: populatedRoom,
        userId: getUserId(req),
        context: buildRoomAuditContext({
          roomNumber: populatedRoom?.number,
          hotel: populatedRoom?.hotelId,
          trip: populatedRoom?.tripId,
        }),
      }),
    );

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
        message:
          "رقم الغرفة موجود بالفعل في هذا الفندق وهذه الرحلة",
      });
    }

    // =================================================
    // VALIDATION ERROR
    // =================================================

    if (error.name === "ValidationError") {
      return res.status(400).json({
        message: "Validation failed",

        errors: Object.fromEntries(
          Object.entries(error.errors).map(
            ([field, value]) => [
              field,
              value.message,
            ],
          ),
        ),
      });
    }

    res.status(500).json({
      message: error.message || "Server error",
    });
  }
};

// =====================================================
// UPDATE ROOM
// =====================================================

exports.updateRoom = async (req, res) => {
  try {
    const { id } = req.params;

    // =================================================
    // VALIDATE ROOM ID
    // =================================================

    if (!isValidObjectId(id)) {
      return res.status(400).json({
        message: "Invalid room ID",
      });
    }

    // =================================================
    // GET ROOM
    // =================================================

    const room = await Room.findById(id);

    if (!room) {
      return res.status(404).json({
        message: "Room not found",
      });
    }

    // =================================================
    // SAVE ORIGINAL DATA FOR AUDIT
    // =================================================

    const oldRecord = snapshotData(room);

    // =================================================
    // GET TRIP AND HOTEL FOR AUDIT CONTEXT
    // =================================================

    const [trip, hotel] = await Promise.all([
      Trip.findById(room.tripId),
      Hotel.findById(room.hotelId),
    ]);

    const auditContext = buildRoomAuditContext({
      roomNumber: room.number,
      hotel,
      trip,
    });

    // =================================================
    // ONLY ACCEPT EDITABLE FIELDS
    // =================================================

    const { type, capacity, note } = req.body;

    // =================================================
    // VALIDATE TYPE
    // =================================================

    if (type !== undefined) {
      if (!allowedRoomTypes.includes(type)) {
        return res.status(400).json({
          message: "Invalid room type",
        });
      }
    }

    // =================================================
    // VALIDATE CAPACITY
    // =================================================

    let parsedCapacity;

    if (capacity !== undefined) {
      parsedCapacity = Number(capacity);

      if (
        !Number.isInteger(parsedCapacity) ||
        parsedCapacity < 1 ||
        parsedCapacity > 5
      ) {
        return res.status(400).json({
          message: "Room capacity must be between 1 and 5",
        });
      }
    }

    // =================================================
    // VALIDATE NOTE
    // =================================================

    let normalizedNote;

    if (note !== undefined) {
      if (!Array.isArray(note)) {
        return res.status(400).json({
          message: "Note must be an array",
        });
      }

      normalizedNote = normalizeNotes(note);
    }

    // =================================================
    // PREPARE UPDATE
    // =================================================

    const updateData = {};

    if (type !== undefined) {
      updateData.type = type;
    }

    if (capacity !== undefined) {
      updateData.capacity = parsedCapacity;
    }

    if (note !== undefined) {
      updateData.note = normalizedNote;
    }

    // =================================================
    // UPDATE
    // =================================================

    const updatedRoom = await Room.findByIdAndUpdate(
      id,
      {
        $set: updateData,
      },
      {
        returnDocument: "after",
        runValidators: true,
      },
    )
      .populate("tripId")
      .populate("hotelId");

    if (!updatedRoom) {
      return res.status(404).json({
        message: "Room not found",
      });
    }

    // =================================================
    // AUDIT: ROOM UPDATED
    // =================================================

    await safeAudit("AUDIT ROOM UPDATED", () =>
      auditRoomUpdated({
        oldRecord,
        newRecord: updatedRoom,
        userId: getUserId(req),
        context: buildRoomAuditContext({
          roomNumber: updatedRoom.number,
          hotel: updatedRoom.hotelId,
          trip: updatedRoom.tripId,
        }),
      }),
    );

    // =================================================
    // RESPONSE
    // =================================================

    res.json(updatedRoom);
  } catch (error) {
    console.error("UPDATE ROOM ERROR:", error);

    // =================================================
    // DUPLICATE ROOM
    // =================================================

    if (error.code === 11000) {
      return res.status(409).json({
        message:
          "رقم الغرفة موجود بالفعل في هذا الفندق وهذه الرحلة",
      });
    }

    // =================================================
    // VALIDATION ERROR
    // =================================================

    if (error.name === "ValidationError") {
      return res.status(400).json({
        message: "Validation failed",

        errors: Object.fromEntries(
          Object.entries(error.errors).map(
            ([field, value]) => [
              field,
              value.message,
            ],
          ),
        ),
      });
    }

    // =================================================
    // SERVER ERROR
    // =================================================

    res.status(500).json({
      message: error.message || "Server error",
    });
  }
};

// =====================================================
// DELETE ROOM
// =====================================================

exports.deleteRoom = async (req, res) => {
  try {
    const { id } = req.params;

    // =================================================
    // VALIDATE ROOM ID
    // =================================================

    if (!isValidObjectId(id)) {
      return res.status(400).json({
        message: "Invalid room ID",
      });
    }

    // =================================================
    // GET ROOM
    // =================================================

    const room = await Room.findById(id);

    if (!room) {
      return res.status(404).json({
        message: "Room not found",
      });
    }

    // =================================================
    // CHECK CUSTOMERS
    // =================================================

    const customersCount = await Customer.countDocuments({
      roomId: room._id,
    });

    if (customersCount > 0) {
      return res.status(400).json({
        message:
          "Cannot delete this room because customers are assigned to it.",

        customersCount,
      });
    }

    // =================================================
    // SAVE ORIGINAL DATA FOR AUDIT
    // =================================================

    const deletedRoomSnapshot = snapshotData(room);

    // =================================================
    // GET TRIP AND HOTEL FOR AUDIT CONTEXT
    // =================================================

    const [trip, hotel] = await Promise.all([
      Trip.findById(room.tripId),
      Hotel.findById(room.hotelId),
    ]);

    const auditContext = buildRoomAuditContext({
      roomNumber: room.number,
      hotel,
      trip,
    });

    // =================================================
    // DELETE
    // =================================================

    await Room.findByIdAndDelete(id);

    // =================================================
    // AUDIT: ROOM DELETED
    // =================================================

    await safeAudit("AUDIT ROOM DELETED", () =>
      auditRoomDeleted({
        room: deletedRoomSnapshot,
        userId: getUserId(req),
        context: auditContext,
      }),
    );

    // =================================================
    // RESPONSE
    // =================================================

    res.json({
      message: "Room deleted",
    });
  } catch (error) {
    console.error("DELETE ROOM ERROR:", error);

    res.status(500).json({
      message: error.message || "Server error",
    });
  }
};