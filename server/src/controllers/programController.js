const Program = require("../models/Program");
const TripProgram = require("../models/TripProgram");
const Customer = require("../models/Customer");
const Trip = require("../models/Trip");

const logAudit = require("../utils/auditLogger");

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
    // AUDIT LOG
    // ===============================================

    let description = `تم إضافة البرنامج ${name || "غير محدد"}.`;

    if (tripId) {
      const trip = await Trip.findById(tripId).select("name");

      description = `تم إضافة البرنامج ${
        name || "غير محدد"
      } وربطه بالرحلة ${trip?.name || tripId}.`;
    }

    await logAudit({
      action: "CREATE",

      entity: "Program",

      entityId: program._id,

      userId: req.user.id,

      description,

      oldData: null,

      newData: {
        program: program.toObject(),
        tripProgram: tripProgram ? tripProgram.toObject() : null,
      },
    });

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
    // OLD DATA
    // ===============================================

    const oldData = program.toObject();

    // ===============================================
    // UPDATE ONLY PROGRAM INFORMATION
    // ===============================================

    if (name !== undefined) {
      program.name = name;
    }

    if (type !== undefined) {
      program.type = type;
    }

    // IMPORTANT:
    // Do not update program.image here.
    // Keep the existing Cloudinary image unchanged.
    // A new image is handled by uploadProgramFile.

    await program.save();

    // ===============================================
    // NEW DATA
    // ===============================================

    const newData = program.toObject();

    // ===============================================
    // AUDIT LOG
    // ===============================================

    await logAudit({
      action: "UPDATE",

      entity: "Program",

      entityId: program._id,

      userId: req.user.id,

      description: `تم تحديث البرنامج ${program.name || "غير محدد"}.`,

      oldData,

      newData,
    });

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
    // OLD DATA
    // ===============================================

    const oldData = tripProgram.toObject();

    // ===============================================
    // UPDATE NUMBER
    // ===============================================

    tripProgram.number = number;

    await tripProgram.save();

    // ===============================================
    // NEW DATA
    // ===============================================

    const newData = tripProgram.toObject();

    // ===============================================
    // GET PROGRAM + TRIP
    // ===============================================

    const program = await Program.findById(req.params.id).select("name");

    const trip = await Trip.findById(tripId).select("name");

    // ===============================================
    // AUDIT LOG
    // ===============================================

    await logAudit({
      action: "UPDATE",

      entity: "Program",

      entityId: program?._id || req.params.id,

      userId: req.user.id,

      description: `تم تحديث رقم البرنامج ${
        program?.name || req.params.id
      } إلى ${number} في الرحلة ${trip?.name || tripId}.`,

      oldData,

      newData,
    });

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
//
// RULE:
//
// Customers using this program are NOT deleted.
//
// Their programId is simply changed to null.
//
// DELETE:
//   1. Set Customer.programId to null
//   2. Delete all TripProgram relationships
//   3. Delete the Program
//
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
    // SAVE OLD PROGRAM DATA
    // ===============================================

    const oldData = program.toObject();

    // ===============================================
    // SAVE TRIP RELATIONSHIPS
    // ===============================================

    const tripPrograms = await TripProgram.find({
      program: program._id,
    });

    // ===============================================
    // FIND CUSTOMERS USING THIS PROGRAM
    // ===============================================

    const customers = await Customer.find({
      programId: program._id,
    }).select("_id programId");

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
    // AUDIT LOG
    // ===============================================

    await logAudit({
      action: "DELETE",

      entity: "Program",

      entityId: program._id,

      userId: req.user.id,

      description: `تم حذف البرنامج ${program.name || "غير محدد"}.`,

      oldData: {
        program: oldData,

        tripPrograms: tripPrograms.map((item) => item.toObject()),

        customersAffected: customers.map((customer) => customer.toObject()),
      },

      newData: null,
    });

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
    // GET TRIP
    // ===============================================

    const trip = await Trip.findById(tripId).select("name");

    // ===============================================
    // AUDIT LOG
    // ===============================================

    await logAudit({
      action: "CREATE",

      entity: "Program",

      entityId: program._id,

      userId: req.user.id,

      description: `تم إضافة البرنامج ${program.name || "غير محدد"} إلى الرحلة ${
        trip?.name || tripId
      }.`,

      oldData: null,

      newData: {
        tripProgram: tripProgram.toObject(),

        program: {
          _id: program._id,
          name: program.name,
        },
      },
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
    // SAVE OLD DATA
    // ===============================================

    const oldData = tripProgram.toObject();

    // ===============================================
    // GET PROGRAM + TRIP
    // ===============================================

    const program = await Program.findById(req.params.id).select("name");

    const trip = await Trip.findById(tripId).select("name");

    // ===============================================
    // DELETE RELATIONSHIP
    // ===============================================

    await TripProgram.findByIdAndDelete(tripProgram._id);

    // ===============================================
    // AUDIT LOG
    // ===============================================

    await logAudit({
      action: "DELETE",

      entity: "Program",

      entityId: program?._id || req.params.id,

      userId: req.user.id,

      description: `تم حذف البرنامج ${
        program?.name || req.params.id
      } من الرحلة ${trip?.name || tripId}.`,

      oldData,

      newData: null,
    });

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
