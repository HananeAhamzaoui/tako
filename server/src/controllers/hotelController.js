const Hotel = require("../models/Hotel");
const Trip = require("../models/Trip");
const TripHotel = require("../models/TripHotel");
const Room = require("../models/Room");
const Customer = require("../models/Customer");

const logAudit = require("../utils/auditLogger");

// =====================================================
// GET ALL HOTELS
// =====================================================

exports.getHotels = async (req, res) => {
  try {
    const hotels = await Hotel.find().sort({
      name: 1,
    });

    res.json(hotels);
  } catch (error) {
    console.error("GET HOTELS ERROR:", error);

    res.status(500).json({
      message: error.message,
    });
  }
};

// =====================================================
// GET HOTELS OF ONE TRIP
// =====================================================

exports.getHotelsByTrip = async (req, res) => {
  try {
    const { tripId } = req.params;

    // =================================================
    // CHECK TRIP
    // =================================================

    const trip = await Trip.findById(tripId);

    if (!trip) {
      return res.status(404).json({
        message: "Trip not found",
      });
    }

    // =================================================
    // GET HOTELS CONNECTED TO THIS TRIP
    // =================================================

    const tripHotels = await TripHotel.find({
      tripId,
    })
      .populate("hotelId")
      .sort({
        createdAt: 1,
      });

    // =================================================
    // BUILD RESPONSE
    // =================================================

    const result = await Promise.all(
      tripHotels.map(async (tripHotel) => {
        const hotel = tripHotel.hotelId;

        // =================================================
        // SAFETY CHECK
        // =================================================

        if (!hotel) {
          return {
            _id: tripHotel._id,
            tripHotelId: tripHotel._id,
            hotel: null,
            rooms: [],
          };
        }

        // =================================================
        // GET ROOMS FOR THIS TRIP + HOTEL
        // =================================================

        const rooms = await Room.find({
          tripId,
          hotelId: hotel._id,
        }).sort({
          number: 1,
        });

        return {
          _id: tripHotel._id,
          tripHotelId: tripHotel._id,
          hotel,
          rooms,
        };
      }),
    );

    res.json(result);
  } catch (error) {
    console.error("GET HOTELS BY TRIP ERROR:", error);

    res.status(500).json({
      message: error.message,
    });
  }
};

// =====================================================
// GET ONE HOTEL
// =====================================================

exports.getHotel = async (req, res) => {
  try {
    const hotel = await Hotel.findById(req.params.id);

    if (!hotel) {
      return res.status(404).json({
        message: "Hotel not found",
      });
    }

    res.json(hotel);
  } catch (error) {
    console.error("GET HOTEL ERROR:", error);

    res.status(500).json({
      message: error.message,
    });
  }
};

// =====================================================
// CREATE HOTEL
// =====================================================

exports.createHotel = async (req, res) => {
  try {
    const { name, city, type, note } = req.body;

    // =================================================
    // VALIDATION
    // =================================================

    if (!name || !name.trim()) {
      return res.status(400).json({
        message: "Hotel name is required",
      });
    }

    if (!city || !city.trim()) {
      return res.status(400).json({
        message: "Hotel city is required",
      });
    }

    // =================================================
    // CREATE HOTEL
    // =================================================

    const hotel = await Hotel.create({
      name: name.trim(),
      city: city.trim(),
      type: type || "اقتصادي",
      note: note?.trim() || "",
    });

    // =================================================
    // AUDIT
    // =================================================

    // CREATE HOTEL
    await logAudit({
      action: "CREATE",
      entity: "Hotel",
      entityId: hotel._id,
      userId: req.user.id,
      description: `تم إضافة الفندق ${hotel.name}.`,
      oldData: null,
      newData: hotel.toObject(),
    });

    res.status(201).json(hotel);
  } catch (error) {
    console.error("CREATE HOTEL ERROR:", error);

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
// ATTACH EXISTING HOTEL TO TRIP
// =====================================================

exports.attachHotelToTrip = async (req, res) => {
  try {
    const { tripId, hotelId } = req.body;

    // =================================================
    // VALIDATION
    // =================================================

    if (!tripId) {
      return res.status(400).json({
        message: "Trip ID is required",
      });
    }

    if (!hotelId) {
      return res.status(400).json({
        message: "Hotel ID is required",
      });
    }

    // =================================================
    // CHECK TRIP
    // =================================================

    const trip = await Trip.findById(tripId);

    if (!trip) {
      return res.status(404).json({
        message: "Trip not found",
      });
    }

    // =================================================
    // CHECK HOTEL
    // =================================================

    const hotel = await Hotel.findById(hotelId);

    if (!hotel) {
      return res.status(404).json({
        message: "Hotel not found",
      });
    }

    // =================================================
    // CHECK EXISTING RELATIONSHIP
    // =================================================

    const existing = await TripHotel.findOne({
      tripId,
      hotelId,
    });

    if (existing) {
      return res.status(409).json({
        message: "Hotel is already connected to this trip",
        tripHotelId: existing._id,
        hotel,
      });
    }

    // =================================================
    // CREATE RELATIONSHIP
    // =================================================

    const tripHotel = await TripHotel.create({
      tripId,
      hotelId,
    });

    // =================================================
    // AUDIT
    // =================================================

    // ATTACH HOTEL TO TRIP
    await logAudit({
      action: "CREATE",
      entity: "Trip",
      entityId: tripHotel._id,
      userId: req.user.id,
      description: `تم إضافة الفندق ${hotel.name} إلى الرحلة ${
        trip.name || "غير محددة"
      }.`,
      oldData: null,
      newData: tripHotel.toObject(),
    });

    // =================================================
    // RESPONSE
    // =================================================

    res.status(201).json({
      message: "Hotel added to trip",
      tripHotel,
      hotel,
      tripId: trip._id,
    });
  } catch (error) {
    console.error("ATTACH HOTEL TO TRIP ERROR:", error);

    if (error.code === 11000) {
      return res.status(409).json({
        message: "Hotel is already connected to this trip",
      });
    }

    res.status(500).json({
      message: error.message,
    });
  }
};

// =====================================================
// CREATE HOTEL + ATTACH TO TRIP
// =====================================================

exports.createHotelForTrip = async (req, res) => {
  try {
    const { tripId, name, city, type, note } = req.body;

    // =================================================
    // VALIDATION
    // =================================================

    if (!tripId) {
      return res.status(400).json({
        message: "Trip ID is required",
      });
    }

    if (!name || !name.trim()) {
      return res.status(400).json({
        message: "Hotel name is required",
      });
    }

    if (!city || !city.trim()) {
      return res.status(400).json({
        message: "Hotel city is required",
      });
    }

    // =================================================
    // CHECK TRIP
    // =================================================

    const trip = await Trip.findById(tripId);

    if (!trip) {
      return res.status(404).json({
        message: "Trip not found",
      });
    }

    // =================================================
    // CREATE HOTEL
    // =================================================

    const hotel = await Hotel.create({
      name: name.trim(),
      city: city.trim(),
      type: type || "اقتصادي",
      note: note?.trim() || "",
    });

    // =================================================
    // CREATE TRIP HOTEL RELATIONSHIP
    // =================================================

    const tripHotel = await TripHotel.create({
      tripId,
      hotelId: hotel._id,
    });

    // =================================================
    // AUDIT
    // =================================================

    // CREATE HOTEL + ATTACH TO TRIP
    await logAudit({
      action: "CREATE",
      entity: "Trip",
      entityId: tripHotel._id,
      userId: req.user.id,
      description: `تم إضافة الفندق ${hotel.name} وربطه بالرحلة ${
        trip.name || "غير محددة"
      }.`,
      oldData: null,
      newData: {
        hotel: hotel.toObject(),
        tripHotel: tripHotel.toObject(),
      },
    });

    // =================================================
    // RESPONSE
    // =================================================

    res.status(201).json({
      message: "Hotel created and added to trip",
      hotel,
      tripHotel,
      tripId: trip._id,
    });
  } catch (error) {
    console.error("CREATE HOTEL FOR TRIP ERROR:", error);

    if (error.name === "ValidationError") {
      return res.status(400).json({
        message: "Validation failed",
      });
    }

    if (error.code === 11000) {
      return res.status(409).json({
        message: "Hotel is already connected to this trip",
      });
    }

    res.status(500).json({
      message: error.message,
    });
  }
};

// =====================================================
// REMOVE HOTEL FROM ONE TRIP
// =====================================================
//
// RULE:
//
// "Can I remove this hotel's rooms from THIS trip?"
//
// Customers in those rooms -> ❌ NO
// No customers          -> ✅ YES
//
// IMPORTANT:
// This does NOT delete the hotel from the system.
// It only removes:
//   1. Rooms belonging to this hotel in this trip
//   2. The TripHotel relationship
//
// =====================================================

exports.removeHotelFromTrip = async (req, res) => {
  try {
    const { tripId, hotelId } = req.params;

    // =================================================
    // FIND RELATIONSHIP
    // =================================================

    const tripHotel = await TripHotel.findOne({
      tripId,
      hotelId,
    });

    if (!tripHotel) {
      return res.status(404).json({
        message: "Hotel is not connected to this trip",
      });
    }

    // =================================================
    // CHECK TRIP
    // =================================================

    const trip = await Trip.findById(tripId);

    if (!trip) {
      return res.status(404).json({
        message: "Trip not found",
      });
    }

    // =================================================
    // CHECK HOTEL
    // =================================================

    const hotel = await Hotel.findById(hotelId);

    if (!hotel) {
      return res.status(404).json({
        message: "Hotel not found",
      });
    }

    // =================================================
    // FIND ROOMS OF THIS HOTEL + THIS TRIP
    // =================================================

    const rooms = await Room.find({
      tripId,
      hotelId,
    }).select("_id");

    const roomIds = rooms.map((room) => room._id);

    // =================================================
    // CHECK CUSTOMERS
    // =================================================
    //
    // We ONLY check customers assigned to rooms
    // belonging to THIS hotel in THIS trip.
    //
    // Customers in other hotels or other trips
    // do NOT block this operation.
    //
    // =================================================

    const customersCount =
      roomIds.length > 0
        ? await Customer.countDocuments({
            roomId: {
              $in: roomIds,
            },
          })
        : 0;

    // =================================================
    // BLOCK IF CUSTOMERS EXIST
    // =================================================

    if (customersCount > 0) {
      return res.status(400).json({
        message:
          "Cannot remove this hotel from this trip because customers are assigned to its rooms.",
        customersCount,
      });
    }

    // =================================================
    // DELETE ROOMS
    // =================================================

    const deletedRooms = await Room.deleteMany({
      tripId,
      hotelId,
    });

    // =================================================
    // DELETE TRIP HOTEL RELATIONSHIP
    // =================================================

    await TripHotel.findByIdAndDelete(tripHotel._id);

    // =================================================
    // AUDIT
    // =================================================

    // REMOVE HOTEL FROM TRIP
    await logAudit({
      action: "DELETE",
      entity: "Trip",
      entityId: tripHotel._id,
      userId: req.user.id,
      description: `تم حذف الفندق ${hotel.name} من الرحلة ${
        trip.name || "غير محددة"
      }.`,
      oldData: {
        tripHotel: tripHotel.toObject(),
        deletedRooms: deletedRooms.deletedCount,
      },
      newData: null,
    });

    // =================================================
    // RESPONSE
    // =================================================

    res.json({
      message: "Hotel removed from trip",
      deletedRooms: deletedRooms.deletedCount,
    });
  } catch (error) {
    console.error("REMOVE HOTEL FROM TRIP ERROR:", error);

    res.status(500).json({
      message: error.message,
    });
  }
};

// =====================================================
// UPDATE HOTEL
// =====================================================

exports.updateHotel = async (req, res) => {
  try {
    const hotel = await Hotel.findById(req.params.id);

    if (!hotel) {
      return res.status(404).json({
        message: "Hotel not found",
      });
    }

    const oldData = hotel.toObject();

    // =================================================
    // NAME
    // =================================================

    if (req.body.name !== undefined) {
      if (!req.body.name || !req.body.name.trim()) {
        return res.status(400).json({
          message: "Hotel name is required",
        });
      }

      hotel.name = req.body.name.trim();
    }

    // =================================================
    // CITY
    // =================================================

    if (req.body.city !== undefined) {
      if (!req.body.city || !req.body.city.trim()) {
        return res.status(400).json({
          message: "Hotel city is required",
        });
      }

      hotel.city = req.body.city.trim();
    }

    // =================================================
    // TYPE
    // =================================================

    if (req.body.type !== undefined) {
      hotel.type = req.body.type;
    }

    // =================================================
    // NOTE
    // =================================================

    if (req.body.note !== undefined) {
      hotel.note =
        typeof req.body.note === "string"
          ? req.body.note.trim()
          : req.body.note;
    }

    // =================================================
    // SAVE
    // =================================================

    await hotel.save();

    const newData = hotel.toObject();

    // =================================================
    // AUDIT
    // =================================================

    // UPDATE HOTEL
    await logAudit({
      action: "UPDATE",
      entity: "Hotel",
      entityId: hotel._id,
      userId: req.user.id,
      description: `تم تحديث الفندق ${hotel.name}.`,
      oldData,
      newData,
    });

    res.json(hotel);
  } catch (error) {
    console.error("UPDATE HOTEL ERROR:", error);

    if (error.name === "ValidationError") {
      return res.status(400).json({
        message: "Validation failed",
      });
    }

    res.status(500).json({
      message: error.message,
    });
  }
};

// =====================================================
// DELETE HOTEL COMPLETELY
// =====================================================
//
// RULE:
//
// "Can I remove this hotel and ALL its rooms
//  from the whole system?"
//
// Customers in ANY of its rooms -> ❌ NO
// No customers anywhere          -> ✅ YES
//
// If blocked:
//   NOTHING is deleted.
//
// If allowed:
//   1. Delete all TripHotel relationships
//   2. Delete all Rooms of this hotel
//   3. Delete the Hotel
//
// =====================================================

exports.deleteHotel = async (req, res) => {
  try {
    const { id } = req.params;

    // =================================================
    // FIND HOTEL
    // =================================================

    const hotel = await Hotel.findById(id);

    if (!hotel) {
      return res.status(404).json({
        message: "Hotel not found",
      });
    }

    // =================================================
    // FIND ALL ROOMS BELONGING TO THIS HOTEL
    // =================================================
    //
    // IMPORTANT:
    // We intentionally do NOT filter by tripId.
    //
    // This checks every room of this hotel
    // across the entire system.
    //
    // =================================================

    const rooms = await Room.find({
      hotelId: hotel._id,
    }).select("_id");

    const roomIds = rooms.map((room) => room._id);

    // =================================================
    // CHECK CUSTOMERS IN ANY OF THESE ROOMS
    // =================================================

    const customersCount =
      roomIds.length > 0
        ? await Customer.countDocuments({
            roomId: {
              $in: roomIds,
            },
          })
        : 0;

    // =================================================
    // BLOCK DELETE
    // =================================================

    if (customersCount > 0) {
      return res.status(400).json({
        message:
          "Cannot delete this hotel because customers are assigned to its rooms.",
        customersCount,
      });
    }

    // =================================================
    // SAVE OLD DATA FOR AUDIT
    // =================================================

    const oldData = {
      hotel: hotel.toObject(),
      roomsCount: rooms.length,
      roomIds,
    };

    // =================================================
    // DELETE ALL TRIP RELATIONSHIPS
    // =================================================

    const deletedTripHotels = await TripHotel.deleteMany({
      hotelId: hotel._id,
    });

    // =================================================
    // DELETE ALL ROOMS
    // =================================================

    const deletedRooms = await Room.deleteMany({
      hotelId: hotel._id,
    });

    // =================================================
    // DELETE HOTEL
    // =================================================

    await Hotel.findByIdAndDelete(hotel._id);

    // =================================================
    // AUDIT
    // =================================================

    // DELETE HOTEL COMPLETELY
    await logAudit({
      action: "DELETE",
      entity: "Hotel",
      entityId: hotel._id,
      userId: req.user.id,
      description: `تم حذف الفندق ${hotel.name} بالكامل.`,
      oldData: {
        ...oldData,
        deletedTripHotels: deletedTripHotels.deletedCount,
        deletedRooms: deletedRooms.deletedCount,
      },
      newData: null,
    });

    // =================================================
    // RESPONSE
    // =================================================

    res.json({
      message: "Hotel deleted completely",
      deletedRooms: deletedRooms.deletedCount,
      deletedTripHotels: deletedTripHotels.deletedCount,
    });
  } catch (error) {
    console.error("DELETE HOTEL ERROR:", error);

    res.status(500).json({
      message: error.message,
    });
  }
};
