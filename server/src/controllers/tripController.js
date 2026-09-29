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
// NORMALIZE ROUTE
// =====================================================

const normalizeRoute = (route) => {
  if (!route || typeof route !== "object" || Array.isArray(route)) {
    return {
      outbound: [],
      inbound: [],
    };
  }

  const normalizeSegment = (segment) => {
    if (!segment || typeof segment !== "object" || Array.isArray(segment)) {
      return null;
    }

    const pnr = String(segment.pnr || "").trim();

    const from = String(segment.from || "")
      .trim()
      .toUpperCase();

    const to = String(segment.to || "")
      .trim()
      .toUpperCase();

    const departureTime = String(segment.departureTime || "").trim();

    const arrivalTime = String(segment.arrivalTime || "").trim();

    // -------------------------------------------------
    // DATE
    // -------------------------------------------------

    let date = null;

    if (segment.date) {
      const parsedDate = new Date(segment.date);

      if (!Number.isNaN(parsedDate.getTime())) {
        date = parsedDate;
      }
    }

    // -------------------------------------------------
    // IGNORE COMPLETELY EMPTY SEGMENTS
    // -------------------------------------------------

    if (!pnr && !date && !from && !to && !departureTime && !arrivalTime) {
      return null;
    }

    return {
      pnr,
      date,
      from,
      to,
      departureTime,
      arrivalTime,
    };
  };

  return {
    outbound: Array.isArray(route.outbound)
      ? route.outbound.map(normalizeSegment).filter(Boolean)
      : [],

    inbound: Array.isArray(route.inbound)
      ? route.inbound.map(normalizeSegment).filter(Boolean)
      : [],
  };
};

// =====================================================
// VALIDATE ROUTE
// =====================================================

const validateRoute = (route) => {
  const allSegments = [...route.outbound, ...route.inbound];

  if (allSegments.length === 0) {
    return "Trip route must contain at least one flight segment";
  }

  for (const segment of allSegments) {
    if (!segment.pnr) {
      return "Every flight segment must have a PNR";
    }

    if (!segment.date) {
      return "Every flight segment must have a valid date";
    }

    if (!segment.from) {
      return "Every flight segment must have a departure airport";
    }

    if (!segment.to) {
      return "Every flight segment must have an arrival airport";
    }

    if (!segment.departureTime) {
      return "Every flight segment must have a departure time";
    }

    if (!segment.arrivalTime) {
      return "Every flight segment must have an arrival time";
    }
  }

  return null;
};

// =====================================================
// NORMALIZE NOTES
// =====================================================

const normalizeNotes = (notes) => {
  // -------------------------------------------------
  // ARRAY
  // -------------------------------------------------

  if (Array.isArray(notes)) {
    return notes.map((note) => String(note || "").trim()).filter(Boolean);
  }

  // -------------------------------------------------
  // STRING
  // -------------------------------------------------

  if (typeof notes === "string") {
    const cleanedNote = notes.trim();

    return cleanedNote ? [cleanedNote] : [];
  }

  return [];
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
    // GET PROGRAMS
    // =================================================

    const tripsWithPrograms = await Promise.all(
      trips.map(async (trip) => {
        const tripPrograms = await TripProgram.find({
          trip: trip._id,
        }).populate("program");

        const tripObject = trip.toObject();

        return {
          ...tripObject,

          notes: normalizeNotes(tripObject.notes),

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

    const tripObject = trip.toObject();

    const tripWithPrograms = {
      ...tripObject,

      notes: normalizeNotes(tripObject.notes),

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
    const { programs, route, airline, notes, ...tripData } = req.body;

    // =================================================
    // NORMALIZE ROUTE
    // =================================================

    const normalizedRoute = normalizeRoute(route);

    // =================================================
    // VALIDATE ROUTE
    // =================================================

    const routeError = validateRoute(normalizedRoute);

    if (routeError) {
      return res.status(400).json({
        message: routeError,
      });
    }

    // =================================================
    // NORMALIZE NOTES
    // =================================================

    const normalizedNotes = normalizeNotes(notes);

    // =================================================
    // CREATE TRIP
    // =================================================

    const trip = await Trip.create({
      ...tripData,

      airline: typeof airline === "string" ? airline.trim() : airline,

      route: normalizedRoute,

      notes: normalizedNotes,
    });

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

    const tripObject = trip.toObject();

    const result = {
      ...tripObject,

      notes: normalizeNotes(tripObject.notes),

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

      description: `تم إنشاء الرحلة ${trip.name || "غير محددة"}.`,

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
    const { programs, route, airline, notes, ...tripData } = req.body;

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

    const oldTripObject = oldTrip.toObject();

    const oldData = {
      ...oldTripObject,

      notes: normalizeNotes(oldTripObject.notes),

      programs: oldTripPrograms.map((item) => item.program).filter(Boolean),
    };

    // =================================================
    // PREPARE UPDATE DATA
    // =================================================

    const updateData = {
      ...tripData,
    };

    // =================================================
    // AIRLINE
    // =================================================

    if (airline !== undefined) {
      updateData.airline =
        typeof airline === "string" ? airline.trim() : airline;
    }

    // =================================================
    // ROUTE
    // =================================================

    if (route !== undefined) {
      const normalizedRoute = normalizeRoute(route);

      const routeError = validateRoute(normalizedRoute);

      if (routeError) {
        return res.status(400).json({
          message: routeError,
        });
      }

      updateData.route = normalizedRoute;
    }

    // =================================================
    // NOTES
    // =================================================

    if (notes !== undefined) {
      updateData.notes = normalizeNotes(notes);
    }

    // =================================================
    // UPDATE TRIP
    // =================================================

    const trip = await Trip.findByIdAndUpdate(req.params.id, updateData, {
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
    // GET UPDATED PROGRAMS
    // =================================================

    const tripPrograms = await TripProgram.find({
      trip: trip._id,
    }).populate("program");

    const tripObject = trip.toObject();

    const result = {
      ...tripObject,

      notes: normalizeNotes(tripObject.notes),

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

      description: `تم تحديث الرحلة ${trip.name || "غير محددة"}.`,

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

    const tripObject = trip.toObject();

    const oldData = {
      ...tripObject,

      notes: normalizeNotes(tripObject.notes),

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
    // DELETE ROOMS
    // =================================================

    await Room.deleteMany({
      tripId: trip._id,
    });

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

      description: `تم حذف الرحلة ${trip.name || "غير محددة"}.`,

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
