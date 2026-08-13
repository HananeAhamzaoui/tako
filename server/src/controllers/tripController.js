
const Trip = require("../models/Trip");
const fs = require("fs");
const path = require("path");

// =====================================================
// UPLOADS FOLDER
// =====================================================

const uploadRoot = path.join(
  __dirname,
  "..",
  "uploads"
);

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
  const tripFolder =
    `${cleanTripName(trip.name)}_${trip._id}`;

  const tripPath = path.join(
    uploadRoot,
    tripFolder
  );

  fs.mkdirSync(
    path.join(tripPath, "passports"),
    { recursive: true }
  );

  fs.mkdirSync(
    path.join(tripPath, "visas"),
    { recursive: true }
  );

  fs.mkdirSync(
    path.join(tripPath, "tickets"),
    { recursive: true }
  );
};

// =====================================================
// GET ALL
// =====================================================

exports.getTrips = async (req, res) => {
  try {
    const trips = await Trip.find()
      .populate("programIds");

    res.json(trips);
  } catch (error) {
    console.error(
      "GET TRIPS ERROR:",
      error
    );

    res.status(500).json({
      message: error.message,
    });
  }
};

// =====================================================
// GET ONE
// =====================================================

exports.getTrip = async (req, res) => {
  try {
    const trip = await Trip.findById(
      req.params.id
    ).populate("programIds");

    if (!trip) {
      return res.status(404).json({
        message: "Trip not found",
      });
    }

    res.json(trip);
  } catch (error) {
    console.error(
      "GET TRIP ERROR:",
      error
    );

    res.status(500).json({
      message: error.message,
    });
  }
};

// =====================================================
// CREATE
// =====================================================

exports.createTrip = async (req, res) => {
  try {
    const trip = await Trip.create(
      req.body
    );

    // Create:
    // uploads/
    //   TripName_TripId/
    //      passports/
    //      visas/
    //      tickets/

    createTripFolders(trip);

    res.status(201).json(trip);
  } catch (error) {
    console.error(
      "CREATE TRIP ERROR:",
      error
    );

    res.status(500).json({
      message: error.message,
    });
  }
};

// =====================================================
// UPDATE
// =====================================================

exports.updateTrip = async (req, res) => {
  try {
    const trip =
      await Trip.findByIdAndUpdate(
        req.params.id,
        req.body,
        {
          new: true,
          runValidators: true,
        }
      );

    if (!trip) {
      return res.status(404).json({
        message: "Trip not found",
      });
    }

    res.json(trip);
  } catch (error) {
    console.error(
      "UPDATE TRIP ERROR:",
      error
    );

    res.status(500).json({
      message: error.message,
    });
  }
};

// =====================================================
// DELETE
// =====================================================

exports.deleteTrip = async (req, res) => {
  try {
    const trip =
      await Trip.findByIdAndDelete(
        req.params.id
      );

    if (!trip) {
      return res.status(404).json({
        message: "Trip not found",
      });
    }

    res.json({
      message: "Trip deleted",
    });
  } catch (error) {
    console.error(
      "DELETE TRIP ERROR:",
      error
    );

    res.status(500).json({
      message: error.message,
    });
  }
};
