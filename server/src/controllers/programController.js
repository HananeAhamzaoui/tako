const Program = require("../models/Program");
const TripProgram = require("../models/TripProgram");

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

    res.status(201).json({
      ...program.toObject(),

      number: tripProgram?.number ?? null,

      tripProgramId: tripProgram?._id ?? null,

      tripId: tripProgram?.trip ?? null,
    });
  } catch (error) {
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
    const { name, type, image } = req.body;

    const program = await Program.findByIdAndUpdate(
      req.params.id,
      {
        name,
        type,
        image,
      },
      {
        new: true,
        runValidators: true,
      },
    );

    if (!program) {
      return res.status(404).json({
        message: "Program not found",
      });
    }

    res.json(program);
  } catch (error) {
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

    const tripProgram = await TripProgram.findOneAndUpdate(
      {
        trip: tripId,
        program: req.params.id,
      },
      {
        number,
      },
      {
        new: true,
        runValidators: true,
      },
    );

    if (!tripProgram) {
      return res.status(404).json({
        message: "Program is not attached to this trip",
      });
    }

    res.json(tripProgram);
  } catch (error) {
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
    const program = await Program.findById(req.params.id);

    if (!program) {
      return res.status(404).json({
        message: "Program not found",
      });
    }

    // ===============================================
    // DELETE RELATIONSHIPS FIRST
    // ===============================================

    await TripProgram.deleteMany({
      program: program._id,
    });

    // ===============================================
    // DELETE PROGRAM
    // ===============================================

    await Program.findByIdAndDelete(program._id);

    res.json({
      message: "Program deleted",
    });
  } catch (error) {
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

    const existing = await TripProgram.findOne({
      trip: tripId,
      program: program._id,
    });

    if (existing) {
      return res.status(400).json({
        message: "Program is already attached to this trip",
      });
    }

    const tripProgram = await TripProgram.create({
      trip: tripId,
      program: program._id,
      number,
    });

    res.status(201).json({
      ...program.toObject(),

      number: tripProgram.number,

      tripProgramId: tripProgram._id,

      tripId: tripProgram.trip,
    });
  } catch (error) {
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

    const tripProgram = await TripProgram.findOneAndDelete({
      trip: tripId,
      program: req.params.id,
    });

    if (!tripProgram) {
      return res.status(404).json({
        message: "Program is not attached to this trip",
      });
    }

    res.json({
      message: "Program removed from trip",
    });
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};
