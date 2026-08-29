const Source = require("../models/Source");

const logAudit = require("../utils/auditLogger");

// =====================================================
// GET ALL
// =====================================================

exports.getSources = async (req, res) => {
  try {
    const sources = await Source.find().sort({ name: 1 }).lean();

    res.json(sources);
  } catch (error) {
    console.error("GET SOURCES ERROR:", error);

    res.status(500).json({
      message: error.message,
    });
  }
};

// =====================================================
// GET ONE
// =====================================================

exports.getSource = async (req, res) => {
  try {
    const source = await Source.findById(req.params.id).lean();

    if (!source) {
      return res.status(404).json({
        message: "Source not found",
      });
    }

    res.json(source);
  } catch (error) {
    console.error("GET SOURCE ERROR:", error);

    res.status(500).json({
      message: error.message,
    });
  }
};

// =====================================================
// CREATE
// =====================================================

exports.createSource = async (req, res) => {
  try {
    const source = await Source.create(req.body);

    // ===================================================
    // AUDIT LOG
    // ===================================================

    await logAudit({
      action: "CREATE",

      entity: "Source",

      entityId: source._id,

      userId: req.user.id,

      description: `Created source ${source.name || "source"}`,

      oldData: null,

      newData: {
        name: source.name,
        ...source.toObject(),
      },
    });

    res.status(201).json(source);
  } catch (error) {
    console.error("CREATE SOURCE ERROR:", error);

    res.status(500).json({
      message: error.message,
    });
  }
};

// =====================================================
// UPDATE
// =====================================================

exports.updateSource = async (req, res) => {
  try {
    // ===================================================
    // GET OLD SOURCE
    // ===================================================

    const oldSource = await Source.findById(req.params.id);

    if (!oldSource) {
      return res.status(404).json({
        message: "Source not found",
      });
    }

    // ===================================================
    // SAVE OLD DATA
    // ===================================================

    const oldData = oldSource.toObject();

    // ===================================================
    // UPDATE SOURCE
    // ===================================================

    const source = await Source.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });

    if (!source) {
      return res.status(404).json({
        message: "Source not found",
      });
    }

    // ===================================================
    // AUDIT LOG
    // ===================================================

    await logAudit({
      action: "UPDATE",

      entity: "Source",

      entityId: source._id,

      userId: req.user.id,

      description: `Updated source ${source.name || oldSource.name || "source"}`,

      oldData,

      newData: source.toObject(),
    });

    // ===================================================
    // RESPONSE
    // ===================================================

    res.json(source);
  } catch (error) {
    console.error("UPDATE SOURCE ERROR:", error);

    res.status(500).json({
      message: error.message,
    });
  }
};

// =====================================================
// DELETE
// =====================================================

exports.deleteSource = async (req, res) => {
  try {
    // ===================================================
    // GET SOURCE FIRST
    // ===================================================

    const source = await Source.findById(req.params.id);

    if (!source) {
      return res.status(404).json({
        message: "Source not found",
      });
    }

    // ===================================================
    // SAVE OLD DATA
    // ===================================================

    const oldData = source.toObject();

    // ===================================================
    // DELETE SOURCE
    // ===================================================

    await Source.findByIdAndDelete(req.params.id);

    // ===================================================
    // AUDIT LOG
    // ===================================================

    await logAudit({
      action: "DELETE",

      entity: "Source",

      entityId: source._id,

      userId: req.user.id,

      description: `Deleted source ${source.name || "source"}`,

      oldData,

      newData: null,
    });

    // ===================================================
    // RESPONSE
    // ===================================================

    res.json({
      message: "Source deleted",
    });
  } catch (error) {
    console.error("DELETE SOURCE ERROR:", error);

    res.status(500).json({
      message: error.message,
    });
  }
};
