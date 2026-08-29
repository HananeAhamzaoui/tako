const Trip = require("../models/Trip");
const TripProgram = require("../models/TripProgram");
const TripHotel = require("../models/TripHotel");
const Room = require("../models/Room");

const fs = require("fs");
const path = require("path");

const logAudit = require("../utils/auditLogger");

// =====================================================
// UPLOADS FOLDER
// =====================================================

const uploadRoot = path.join(__dirname, "..", "uploads");

// =====================================================
// CLEAN NAME
// =====================================================

const cleanTripName = (name) => {
  return String(name || "trip")
    .trim()
    .replace(/[<>:"/\\|?*]/g, "")
    .replace(/\s+/g, "_");
};

// =====================================================
// CREATE TRIP FOLDERS
// =====================================================

const createTripFolders = (trip) => {
  const tripFolder = `${cleanTripName(trip.name)}_${trip._id}`;

  const tripPath = path.join(uploadRoot, tripFolder);

  fs.mkdirSync(path.join(tripPath, "passports"), {
    recursive: true,
  });

  fs.mkdirSync(path.join(tripPath, "visas"), {
    recursive: true,
  });

  fs.mkdirSync(path.join(tripPath, "tickets"), {
    recursive: true,
  });
};

// =====================================================
// GET TRIPS
// =====================================================

exports.getTrips = async (req, res) => {
  try {
    const { year, month } = req.query;

    const filter = {};

    // =================================================
    // YEAR FILTER
    // =================================================

    if (year) {
      const yearNumber = Number(year);

      if (!Number.isInteger(yearNumber)) {
        return res.status(400).json({
          message: "Invalid year",
        });
      }

      const startOfYear = new Date(yearNumber, 0, 1);

      const startOfNextYear = new Date(yearNumber + 1, 0, 1);

      filter.startDate = {
        $gte: startOfYear,
        $lt: startOfNextYear,
      };
    }

    // =================================================
    // MONTH FILTER
    // =================================================

    if (month) {
      const monthNumber = Number(month);

      if (
        !Number.isInteger(monthNumber) ||
        monthNumber < 1 ||
        monthNumber > 12
      ) {
        return res.status(400).json({
          message: "Invalid month",
        });
      }

      // -------------------------------------------------
      // MONTH + YEAR
      // -------------------------------------------------

      if (year) {
        const yearNumber = Number(year);

        const startOfMonth = new Date(yearNumber, monthNumber - 1, 1);

        const startOfNextMonth = new Date(yearNumber, monthNumber, 1);

        filter.startDate = {
          $gte: startOfMonth,
          $lt: startOfNextMonth,
        };
      }
    }

    // =================================================
    // GET TRIPS
    // =================================================

    const trips = await Trip.find(filter).sort({
      startDate: 1,
    });

    // =================================================
    // GET PROGRAMS FOR EACH TRIP
    // =================================================

    const tripsWithPrograms = await Promise.all(
      trips.map(async (trip) => {
        const tripPrograms = await TripProgram.find({
          trip: trip._id,
        }).populate("program");

        return {
          ...trip.toObject(),

          programs: tripPrograms.map((item) => item.program).filter(Boolean),
        };
      }),
    );

    res.json(tripsWithPrograms);
  } catch (error) {
    console.error("GET TRIPS ERROR:", error);

    res.status(500).json({
      message: error.message,
    });
  }
};

// =====================================================
// GET ONE TRIP
// =====================================================

exports.getTrip = async (req, res) => {
  try {
    const trip = await Trip.findById(req.params.id);

    if (!trip) {
      return res.status(404).json({
        message: "Trip not found",
      });
    }

    // =================================================
    // GET PROGRAMS
    // =================================================

    const tripPrograms = await TripProgram.find({
      trip: trip._id,
    }).populate("program");

    const tripWithPrograms = {
      ...trip.toObject(),

      programs: tripPrograms.map((item) => item.program).filter(Boolean),
    };

    res.json(tripWithPrograms);
  } catch (error) {
    console.error("GET TRIP ERROR:", error);

    res.status(500).json({
      message: error.message,
    });
  }
};

// =====================================================
// CREATE TRIP
// =====================================================

exports.createTrip = async (req, res) => {
  try {
    const { programs, ...tripData } = req.body;

    // =================================================
    // CREATE TRIP
    // =================================================

    const trip = await Trip.create(tripData);

    // =================================================
    // CREATE FOLDERS
    // =================================================

    createTripFolders(trip);

    // =================================================
    // CREATE TRIP-PROGRAM RELATIONSHIPS
    // =================================================

    if (Array.isArray(programs) && programs.length > 0) {
      const uniquePrograms = [
        ...new Set(programs.filter(Boolean).map((id) => String(id))),
      ];

      const tripProgramDocuments = uniquePrograms.map((programId) => ({
        trip: trip._id,
        program: programId,
      }));

      await TripProgram.insertMany(tripProgramDocuments, {
        ordered: false,
      });
    }

    // =================================================
    // GET PROGRAMS
    // =================================================

    const tripPrograms = await TripProgram.find({
      trip: trip._id,
    }).populate("program");

    const result = {
      ...trip.toObject(),

      programs: tripPrograms.map((item) => item.program).filter(Boolean),
    };

    // =================================================
    // AUDIT LOG
    // =================================================

    await logAudit({
      action: "CREATE",

      entity: "Trip",

      entityId: trip._id,

      userId: req.user.id,

      description: `Created trip ${trip.name || ""}`.trim(),

      oldData: null,

      newData: result,
    });

    // =================================================
    // RESPONSE
    // =================================================

    res.status(201).json(result);
  } catch (error) {
    console.error("CREATE TRIP ERROR:", error);

    res.status(500).json({
      message: error.message,
    });
  }
};

// =====================================================
// UPDATE TRIP
// =====================================================

exports.updateTrip = async (req, res) => {
  try {
    const { programs, ...tripData } = req.body;

    // =================================================
    // GET OLD TRIP
    // =================================================

    const oldTrip = await Trip.findById(req.params.id);

    if (!oldTrip) {
      return res.status(404).json({
        message: "Trip not found",
      });
    }

    // =================================================
    // GET OLD PROGRAMS
    // =================================================

    const oldTripPrograms = await TripProgram.find({
      trip: oldTrip._id,
    }).populate("program");

    const oldData = {
      ...oldTrip.toObject(),

      programs: oldTripPrograms.map((item) => item.program).filter(Boolean),
    };

    // =================================================
    // UPDATE TRIP
    // =================================================

    const trip = await Trip.findByIdAndUpdate(req.params.id, tripData, {
      new: true,
      runValidators: true,
    });

    // =================================================
    // UPDATE PROGRAM RELATIONSHIPS
    // =================================================

    if (Array.isArray(programs)) {
      await TripProgram.deleteMany({
        trip: trip._id,
      });

      const uniquePrograms = [
        ...new Set(programs.filter(Boolean).map((id) => String(id))),
      ];

      if (uniquePrograms.length > 0) {
        const tripProgramDocuments = uniquePrograms.map((programId) => ({
          trip: trip._id,
          program: programId,
        }));

        await TripProgram.insertMany(tripProgramDocuments, {
          ordered: false,
        });
      }
    }

    // =================================================
    // RETURN UPDATED TRIP WITH PROGRAMS
    // =================================================

    const tripPrograms = await TripProgram.find({
      trip: trip._id,
    }).populate("program");

    const result = {
      ...trip.toObject(),

      programs: tripPrograms.map((item) => item.program).filter(Boolean),
    };

    // =================================================
    // AUDIT LOG
    // =================================================

    await logAudit({
      action: "UPDATE",

      entity: "Trip",

      entityId: trip._id,

      userId: req.user.id,

      description: `Updated trip ${trip.name || ""}`.trim(),

      oldData,

      newData: result,
    });

    // =================================================
    // RESPONSE
    // =================================================

    res.json(result);
  } catch (error) {
    console.error("UPDATE TRIP ERROR:", error);

    res.status(500).json({
      message: error.message,
    });
  }
};

// =====================================================
// DELETE TRIP
// =====================================================

exports.deleteTrip = async (req, res) => {
  try {
    // =================================================
    // FIND TRIP FIRST
    // =================================================

    const trip = await Trip.findById(req.params.id);

    if (!trip) {
      return res.status(404).json({
        message: "Trip not found",
      });
    }

    // =================================================
    // GET PROGRAMS BEFORE DELETE
    // =================================================

    const tripPrograms = await TripProgram.find({
      trip: trip._id,
    }).populate("program");

    // =================================================
    // GET HOTELS BEFORE DELETE
    // =================================================
    //
    // IMPORTANT:
    //
    // TripHotel uses `tripId`, NOT `trip`.
    //
    // =================================================

    const tripHotels = await TripHotel.find({
      tripId: trip._id,
    }).populate("hotelId");

    // =================================================
    // GET ROOMS BEFORE DELETE
    // =================================================

    const rooms = await Room.find({
      tripId: trip._id,
    });

    // =================================================
    // AUDIT DATA
    // =================================================

    const oldData = {
      ...trip.toObject(),

      programs: tripPrograms.map((item) => item.program).filter(Boolean),

      hotels: tripHotels.map((item) => item.hotelId).filter(Boolean),

      rooms,
    };

    // =================================================
    // DELETE TRIP-PROGRAM RELATIONSHIPS
    // =================================================

    await TripProgram.deleteMany({
      trip: trip._id,
    });

    // =================================================
    // DELETE TRIP-HOTEL RELATIONSHIPS
    // =================================================

    await TripHotel.deleteMany({
      tripId: trip._id,
    });

    // =================================================
    // DELETE ROOMS BELONGING TO THIS TRIP
    // =================================================
    //
    // IMPORTANT:
    //
    // Rooms are trip-specific.
    //
    // Deleting the trip should not leave
    // orphaned rooms in the database.
    //
    // =================================================

    await Room.deleteMany({
      tripId: trip._id,
    });

    // =================================================
    // IMPORTANT
    //
    // DO NOT DELETE HOTEL DOCUMENTS.
    //
    // Hotels are master records and can be used
    // by other trips.
    //
    // =================================================

    // =================================================
    // DELETE TRIP
    // =================================================

    await Trip.findByIdAndDelete(trip._id);

    // =================================================
    // AUDIT LOG
    // =================================================

    await logAudit({
      action: "DELETE",

      entity: "Trip",

      entityId: trip._id,

      userId: req.user.id,

      description: `Deleted trip ${trip.name || ""}`.trim(),

      oldData,

      newData: null,
    });

    // =================================================
    // RESPONSE
    // =================================================

    res.json({
      message: "Trip deleted",
    });
  } catch (error) {
    console.error("DELETE TRIP ERROR:", error);

    res.status(500).json({
      message: error.message,
    });
  }
};
