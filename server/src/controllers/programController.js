const Program = require("../models/Program");

// GET ALL PROGRAMS
exports.getPrograms = async (req, res) => {
  try {
    const programs = await Program.find().populate("tripIds");

    res.json(programs);
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

// GET ONE PROGRAM
exports.getProgram = async (req, res) => {
  try {
    const program = await Program.findById(req.params.id).populate("tripIds");

    res.json(program);
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

// CREATE PROGRAM
exports.createProgram = async (req, res) => {
  try {
    const program = await Program.create(req.body);

    res.status(201).json(program);
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

// UPDATE PROGRAM
exports.updateProgram = async (req, res) => {
  try {
    const program = await Program.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
    });

    res.json(program);
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

// DELETE PROGRAM
exports.deleteProgram = async (req, res) => {
  try {
    await Program.findByIdAndDelete(req.params.id);

    res.json({
      message: "Program deleted",
    });
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};
