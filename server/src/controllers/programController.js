const Program = require("../models/Program");
const TripProgram = require("../models/TripProgram");
const Customer = require("../models/Customer");
const Trip = require("../models/Trip");

// =====================================================
// GET ALL PROGRAMS
// =====================================================

exports.getPrograms = async (req, res) => {
  try {
    const programs = await Program.find().sort({
      createdAt: -1,
    });

    const result = await Promise.all(
      programs.map(async (program) => {
        const tripPrograms = await TripProgram.find({
          program: program._id,
        })
          .populate("trip")
          .sort({
            number: 1,
          });

        return {
          ...program.toObject(),

          trips: tripPrograms.map((tripProgram) => ({
            _id: tripProgram.trip?._id,
            name: tripProgram.trip?.name,
            startDate: tripProgram.trip?.startDate,
            endDate: tripProgram.trip?.endDate,

            number: tripProgram.number,
            tripProgramId: tripProgram._id,
          })),
        };
      }),
    );

    res.json(result);
  } catch (error) {
    console.error("GET PROGRAMS ERROR:", error);

    res.status(500).json({
      message: error.message,
    });
  }
};

// =====================================================
// GET ONE PROGRAM
// =====================================================

exports.getProgram = async (req, res) => {
  try {
    const program = await Program.findById(req.params.id);

    if (!program) {
      return res.status(404).json({
        message: "Program not found",
      });
    }

    const tripPrograms = await TripProgram.find({
      program: program._id,
    })
      .populate("trip")
      .sort({
        number: 1,
      });

    res.json({
      ...program.toObject(),

      trips: tripPrograms.map((tripProgram) => ({
        _id: tripProgram.trip?._id,
        name: tripProgram.trip?.name,
        startDate: tripProgram.trip?.startDate,
        endDate: tripProgram.trip?.endDate,

        number: tripProgram.number,
        tripProgramId: tripProgram._id,
      })),
    });
  } catch (error) {
    console.error("GET PROGRAM ERROR:", error);

    res.status(500).json({
      message: error.message,
    });
  }
};

// =====================================================
// GET PROGRAMS FOR ONE TRIP
// =====================================================

exports.getProgramsByTrip = async (req, res) => {
  try {
    const tripPrograms = await TripProgram.find({
      trip: req.params.tripId,
    })
      .populate("program")
      .sort({
        number: 1,
      });

    const programs = tripPrograms.map((tripProgram) => ({
      ...tripProgram.program.toObject(),
      number: tripProgram.number,
      tripProgramId: tripProgram._id,
      tripId: tripProgram.trip,
    }));

    res.json(programs);
  } catch (error) {
    console.error("GET PROGRAMS BY TRIP ERROR:", error);

    res.status(500).json({
      message: error.message,
    });
  }
};

// =====================================================
// CREATE PROGRAM
// =====================================================

exports.createProgram = async (req, res) => {
  try {
    const { tripId, number, name, type, image } = req.body;

    // ===============================================
    // CREATE PROGRAM
    // ===============================================

    const program = await Program.create({
      name,
      type,
      image,
    });

    // ===============================================
    // ATTACH PROGRAM TO TRIP
    // ===============================================

    let tripProgram = null;

    if (tripId) {
      tripProgram = await TripProgram.create({
        trip: tripId,
        program: program._id,
        number,
      });
    }

    // ===============================================
    // RESPONSE
    // ===============================================

    res.status(201).json({
      ...program.toObject(),

      number: tripProgram?.number ?? null,

      tripProgramId: tripProgram?._id ?? null,

      tripId: tripProgram?.trip ?? null,
    });
  } catch (error) {
    console.error("CREATE PROGRAM ERROR:", error);

    res.status(500).json({
      message: error.message,
    });
  }
};

// =====================================================
// UPDATE PROGRAM
// =====================================================

exports.updateProgram = async (req, res) => {
  try {
    const { name, type } = req.body;

    const program = await Program.findById(req.params.id);

    if (!program) {
      return res.status(404).json({
        message: "Program not found",
      });
    }

    // ===============================================
    // UPDATE ONLY PROGRAM INFORMATION
    // ===============================================

    if (name !== undefined) {
      program.name = name;
    }

    if (type !== undefined) {
      program.type = type;
    }

    await program.save();

    // ===============================================
    // RESPONSE
    // ===============================================

    res.json(program);
  } catch (error) {
    console.error("UPDATE PROGRAM ERROR:", error);

    res.status(500).json({
      message: error.message,
    });
  }
};

// =====================================================
// UPDATE PROGRAM NUMBER FOR A TRIP
// =====================================================

exports.updateProgramNumber = async (req, res) => {
  try {
    const { tripId, number } = req.body;

    // ===============================================
    // FIND EXISTING RELATIONSHIP
    // ===============================================

    const tripProgram = await TripProgram.findOne({
      trip: tripId,
      program: req.params.id,
    });

    if (!tripProgram) {
      return res.status(404).json({
        message: "Program is not attached to this trip",
      });
    }

    // ===============================================
    // UPDATE NUMBER
    // ===============================================

    tripProgram.number = number;

    await tripProgram.save();

    // ===============================================
    // RESPONSE
    // ===============================================

    res.json(tripProgram);
  } catch (error) {
    console.error("UPDATE PROGRAM NUMBER ERROR:", error);

    res.status(500).json({
      message: error.message,
    });
  }
};

// =====================================================
// DELETE PROGRAM
// =====================================================

exports.deleteProgram = async (req, res) => {
  try {
    const { id } = req.params;

    // ===============================================
    // FIND PROGRAM
    // ===============================================

    const program = await Program.findById(id);

    if (!program) {
      return res.status(404).json({
        message: "Program not found",
      });
    }

    // ===============================================
    // SAVE TRIP RELATIONSHIPS
    // ===============================================

    const tripPrograms = await TripProgram.find({
      program: program._id,
    });

    // ===============================================
    // SET CUSTOMER PROGRAM ID TO NULL
    // ===============================================

    const updatedCustomers = await Customer.updateMany(
      {
        programId: program._id,
      },
      {
        $set: {
          programId: null,
        },
      },
    );

    // ===============================================
    // DELETE TRIP RELATIONSHIPS
    // ===============================================

    await TripProgram.deleteMany({
      program: program._id,
    });

    // ===============================================
    // DELETE PROGRAM
    // ===============================================

    await Program.findByIdAndDelete(program._id);

    // ===============================================
    // RESPONSE
    // ===============================================

    res.json({
      message: "Program deleted",

      deletedTripPrograms: tripPrograms.length,

      customersUpdated: updatedCustomers.modifiedCount ?? 0,
    });
  } catch (error) {
    console.error("DELETE PROGRAM ERROR:", error);

    res.status(500).json({
      message: error.message,
    });
  }
};

// =====================================================
// ATTACH EXISTING PROGRAM TO TRIP
// =====================================================

exports.attachProgramToTrip = async (req, res) => {
  try {
    const { tripId, number } = req.body;

    const program = await Program.findById(req.params.id);

    if (!program) {
      return res.status(404).json({
        message: "Program not found",
      });
    }

    // ===============================================
    // CHECK EXISTING RELATIONSHIP
    // ===============================================

    const existing = await TripProgram.findOne({
      trip: tripId,
      program: program._id,
    });

    if (existing) {
      return res.status(400).json({
        message: "Program is already attached to this trip",
      });
    }

    // ===============================================
    // CREATE RELATIONSHIP
    // ===============================================

    const tripProgram = await TripProgram.create({
      trip: tripId,
      program: program._id,
      number,
    });

    // ===============================================
    // RESPONSE
    // ===============================================

    res.status(201).json({
      ...program.toObject(),
      number: tripProgram.number,
      tripProgramId: tripProgram._id,
      tripId: tripProgram.trip,
    });
  } catch (error) {
    console.error("ATTACH PROGRAM TO TRIP ERROR:", error);

    res.status(500).json({
      message: error.message,
    });
  }
};

// =====================================================
// DETACH PROGRAM FROM TRIP
// =====================================================

exports.detachProgramFromTrip = async (req, res) => {
  try {
    const { tripId } = req.body;

    // ===============================================
    // FIND RELATIONSHIP
    // ===============================================

    const tripProgram = await TripProgram.findOne({
      trip: tripId,
      program: req.params.id,
    });

    if (!tripProgram) {
      return res.status(404).json({
        message: "Program is not attached to this trip",
      });
    }

    // ===============================================
    // DELETE RELATIONSHIP
    // ===============================================

    await TripProgram.findByIdAndDelete(tripProgram._id);

    // ===============================================
    // RESPONSE
    // ===============================================

    res.json({
      message: "Program removed from trip",
    });
  } catch (error) {
    console.error("DETACH PROGRAM FROM TRIP ERROR:", error);

    res.status(500).json({
      message: error.message,
    });
  }
};