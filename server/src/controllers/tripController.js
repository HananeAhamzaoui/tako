const Trip = require("../models/Trip");
const TripProgram = require("../models/TripProgram");
const TripHotel = require("../models/TripHotel");
const Room = require("../models/Room");

// =====================================================
// TRIP AUDITS
// =====================================================

const {
  auditTripCreated,
  auditTripUpdated,
  auditTripDeleted,
} = require("../audits");

// =====================================================
// SAFE TRIP AUDIT
// =====================================================

const safeTripAudit = async (label, callback) => {
  try {
    const result = await callback();

    return result;
  } catch (error) {
    // An audit failure must not break the trip operation.
    return null;
  }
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
    if (
      !segment ||
      typeof segment !== "object" ||
      Array.isArray(segment)
    ) {
      return null;
    }

    const pnr = String(segment.pnr || "").trim();

    const from = String(segment.from || "")
      .trim()
      .toUpperCase();

    const to = String(segment.to || "")
      .trim()
      .toUpperCase();

    const departureTime = String(
      segment.departureTime || ""
    ).trim();

    const arrivalTime = String(
      segment.arrivalTime || ""
    ).trim();

    // -------------------------------------------------
    // DATE
    // -------------------------------------------------

    let date = "";

    if (segment.date) {
      const input = String(segment.date).trim();
      const match = input.match(/^(\d{4}-\d{2}-\d{2})/);

      if (match) {
        const [year, month, day] = match[1]
          .split("-")
          .map(Number);

        const parsedDate = new Date(
          Date.UTC(year, month - 1, day)
        );

        if (
          parsedDate.getUTCFullYear() === year &&
          parsedDate.getUTCMonth() === month - 1 &&
          parsedDate.getUTCDate() === day
        ) {
          date = match[1];
        }
      }
    }

    // -------------------------------------------------
    // IGNORE COMPLETELY EMPTY SEGMENTS
    // -------------------------------------------------

    if (
      !pnr &&
      !date &&
      !from &&
      !to &&
      !departureTime &&
      !arrivalTime
    ) {
      return null;
    }

    // -------------------------------------------------
    // KEEP PARTIALLY COMPLETED SEGMENTS
    // -------------------------------------------------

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
// NORMALIZE NOTES
// =====================================================

const normalizeNotes = (notes) => {
  if (Array.isArray(notes)) {
    return notes
      .map((note) => String(note || "").trim())
      .filter(Boolean);
  }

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

      if (Number.isInteger(yearNumber)) {
        const startOfYear = new Date(yearNumber, 0, 1);
        const startOfNextYear = new Date(yearNumber + 1, 0, 1);

        filter.startDate = {
          $gte: startOfYear,
          $lt: startOfNextYear,
        };
      } else {
        return res.status(400).json({
          message: "Invalid year",
        });
      }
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

        const startOfMonth = new Date(
          yearNumber,
          monthNumber - 1,
          1
        );

        const startOfNextMonth = new Date(
          yearNumber,
          monthNumber,
          1
        );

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
          programs: tripPrograms
            .map((item) => item.program)
            .filter(Boolean),
        };
      })
    );

    res.json(tripsWithPrograms);
  } catch (error) {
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
      programs: tripPrograms
        .map((item) => item.program)
        .filter(Boolean),
    };

    res.json(tripWithPrograms);
  } catch (error) {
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
    const {
      programs,
      route,
      airline,
      notes,
      ...tripData
    } = req.body;

    // =================================================
    // NORMALIZE ROUTE
    // =================================================

    const normalizedRoute = normalizeRoute(route);

    // =================================================
    // NORMALIZE NOTES
    // =================================================

    const normalizedNotes = normalizeNotes(notes);

    // =================================================
    // CREATE TRIP
    // =================================================

    const trip = await Trip.create({
      ...tripData,

      airline:
        typeof airline === "string"
          ? airline.trim()
          : airline,

      route: normalizedRoute,

      notes: normalizedNotes,
    });

    // =================================================
    // CREATE TRIP-PROGRAM RELATIONSHIPS
    // =================================================

    if (Array.isArray(programs) && programs.length > 0) {
      const uniquePrograms = [
        ...new Set(
          programs.filter(Boolean).map((id) => String(id))
        ),
      ];

      const tripProgramDocuments = uniquePrograms.map(
        (programId) => ({
          trip: trip._id,
          program: programId,
        })
      );

      if (tripProgramDocuments.length > 0) {
        await TripProgram.insertMany(tripProgramDocuments, {
          ordered: false,
        });
      }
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
      programs: tripPrograms
        .map((item) => item.program)
        .filter(Boolean),
    };

    // =================================================
    // AUDIT TRIP CREATED
    // =================================================

    await safeTripAudit("AUDIT TRIP CREATED", () =>
      auditTripCreated({
        trip,
        userId: req.user?.id,
      })
    );

    // =================================================
    // RESPONSE
    // =================================================

    res.status(201).json(result);
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

// =====================================================
// UPDATE TRIP
// No required-field or route validation.
// =====================================================

exports.updateTrip = async (req, res) => {
  try {
    const {
      programs,
      route,
      airline,
      notes,
      ...tripData
    } = req.body;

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
    // SAVE OLD DATA FOR AUDIT
    // =================================================

    const oldRecord = oldTrip.toObject();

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
        typeof airline === "string"
          ? airline.trim()
          : airline;
    }

    // =================================================
    // ROUTE
    // =================================================

    if (route !== undefined) {
      updateData.route = normalizeRoute(route);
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

    const trip = await Trip.findByIdAndUpdate(
      req.params.id,
      updateData,
      {
        returnDocument: "after",
        runValidators: true,
      }
    );

    // =================================================
    // UPDATE PROGRAM RELATIONSHIPS
    // =================================================

    if (Array.isArray(programs)) {
      await TripProgram.deleteMany({
        trip: trip._id,
      });

      const uniquePrograms = [
        ...new Set(
          programs.filter(Boolean).map((id) => String(id))
        ),
      ];

      if (uniquePrograms.length > 0) {
        const tripProgramDocuments = uniquePrograms.map(
          (programId) => ({
            trip: trip._id,
            program: programId,
          })
        );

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
      programs: tripPrograms
        .map((item) => item.program)
        .filter(Boolean),
    };

    // =================================================
    // AUDIT TRIP UPDATED
    // =================================================

    await safeTripAudit("AUDIT TRIP UPDATED", () =>
      auditTripUpdated({
        oldRecord,
        newRecord: trip,
        userId: req.user?.id,
      })
    );

    // =================================================
    // RESPONSE
    // =================================================

    res.json(result);
  } catch (error) {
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
    // SAVE TRIP DATA FOR AUDIT
    // =================================================

    const deletedTrip = trip.toObject();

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
    // AUDIT TRIP DELETED
    // =================================================

    await safeTripAudit("AUDIT TRIP DELETED", () =>
      auditTripDeleted({
        trip: deletedTrip,
        userId: req.user?.id,
      })
    );

    // =================================================
    // RESPONSE
    // =================================================

    res.json({
      message: "Trip deleted",
    });
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};