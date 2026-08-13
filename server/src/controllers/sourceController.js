const Source = require("../models/Source");

// GET ALL
exports.getSources = async (req, res) => {
  try {
    const sources = await Source.find()
      .populate("branchId")
      .populate("agencyId");

    res.json(sources);
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

// GET ONE
exports.getSource = async (req, res) => {
  try {
    const source = await Source.findById(req.params.id)
      .populate("branchId")
      .populate("agencyId");

    if (!source) {
      return res.status(404).json({
        message: "Source not found",
      });
    }

    res.json(source);
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

// CREATE
exports.createSource = async (req, res) => {
  try {
    const source = await Source.create(req.body);

    res.status(201).json(source);
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

// UPDATE
exports.updateSource = async (req, res) => {
  try {
    const source = await Source.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
    });

    res.json(source);
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

// DELETE
exports.deleteSource = async (req, res) => {
  try {
    await Source.findByIdAndDelete(req.params.id);

    res.json({
      message: "Source deleted",
    });
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};
