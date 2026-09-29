const Source = require("../models/Source");
const Customer = require("../models/Customer");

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
    const { type, name, phone } = req.body;

    // ===================================================
    // BASIC VALIDATION
    // ===================================================

    if (!type) {
      return res.status(400).json({
        message: "Source type is required",
      });
    }

    if (!["agency", "person"].includes(type)) {
      return res.status(400).json({
        message: "Invalid source type",
      });
    }

    if (!name || !String(name).trim()) {
      return res.status(400).json({
        message: "Source name is required",
      });
    }

    // ===================================================
    // CREATE SOURCE
    // ===================================================

    const source = await Source.create({
      type,
      name: String(name).trim(),
      phone: phone ? String(phone).trim() : "",
    });

    // ===================================================
    // AUDIT LOG
    // ===================================================

    await logAudit({
      action: "CREATE",

      entity: "Source",

      entityId: source._id,

      userId: req.user.id,

      description: `تم إنشاء المصدر ${source.name}.`,

      oldData: null,

      newData: source.toObject(),
    });

    // ===================================================
    // RESPONSE
    // ===================================================

    res.status(201).json(source);
  } catch (error) {
    console.error("CREATE SOURCE ERROR:", error);

    // ===================================================
    // VALIDATION ERROR
    // ===================================================

    if (error.name === "ValidationError") {
      return res.status(400).json({
        message: "Validation failed",

        errors: Object.fromEntries(
          Object.entries(error.errors).map(([field, value]) => [
            field,
            value.message,
          ]),
        ),
      });
    }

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
    // BUILD UPDATE DATA
    // ===================================================

    const updateData = {};

    if (req.body.type !== undefined) {
      if (!["agency", "person"].includes(req.body.type)) {
        return res.status(400).json({
          message: "Invalid source type",
        });
      }

      updateData.type = req.body.type;
    }

    if (req.body.name !== undefined) {
      const name = String(req.body.name).trim();

      if (!name) {
        return res.status(400).json({
          message: "Source name is required",
        });
      }

      updateData.name = name;
    }

    if (req.body.phone !== undefined) {
      updateData.phone = String(req.body.phone).trim();
    }

    // ===================================================
    // UPDATE SOURCE
    // ===================================================

    const source = await Source.findByIdAndUpdate(
      req.params.id,
      {
        $set: updateData,
      },
      {
        new: true,
        runValidators: true,
      },
    );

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

      description: `تم تحديث المصدر ${
        source.name || oldSource.name || "غير محدد"
      }. `,

      oldData,

      newData: source.toObject(),
    });

    // ===================================================
    // RESPONSE
    // ===================================================

    res.json(source);
  } catch (error) {
    console.error("UPDATE SOURCE ERROR:", error);

    // ===================================================
    // VALIDATION ERROR
    // ===================================================

    if (error.name === "ValidationError") {
      return res.status(400).json({
        message: "Validation failed",

        errors: Object.fromEntries(
          Object.entries(error.errors).map(([field, value]) => [
            field,
            value.message,
          ]),
        ),
      });
    }

    res.status(500).json({
      message: error.message,
    });
  }
};

// =====================================================
// DELETE SOURCE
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
    // SAVE OLD SOURCE DATA
    // ===================================================

    const oldData = source.toObject();

    // ===================================================
    // FIND CUSTOMERS USING THIS SOURCE
    // ===================================================

    const customersUsingSource = await Customer.find({
      sourceId: source._id,
    })
      .select("_id")
      .lean();

    const customerIds = customersUsingSource.map((customer) => customer._id);

    // ===================================================
    // CLEAR SOURCE FROM CUSTOMERS
    // ===================================================

    let updatedCustomers = 0;

    if (customerIds.length > 0) {
      const result = await Customer.updateMany(
        {
          sourceId: source._id,
        },
        {
          $set: {
            sourceId: null,
          },
        },
      );

      updatedCustomers = result.modifiedCount || 0;
    }

    // ===================================================
    // DELETE SOURCE
    // ===================================================

    await Source.findByIdAndDelete(source._id);

    // ===================================================
    // AUDIT LOG
    // ===================================================

    await logAudit({
      action: "DELETE",

      entity: "Source",

      entityId: source._id,

      userId: req.user.id,

      description: `تم حذف المصدر ${
        source.name || "غير محدد"
      } وإزالة ارتباطه من ${updatedCustomers} عميل.`,

      oldData: {
        source: oldData,

        affectedCustomers: customerIds,

        affectedCustomersCount: customerIds.length,
      },

      newData: null,
    });

    // ===================================================
    // RESPONSE
    // ===================================================

    res.json({
      message: "Source deleted",

      updatedCustomers,
    });
  } catch (error) {
    console.error("DELETE SOURCE ERROR:", error);

    res.status(500).json({
      message: error.message,
    });
  }
};
