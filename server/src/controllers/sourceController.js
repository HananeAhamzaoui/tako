const mongoose = require("mongoose");

const Source = require("../models/Source");
const Customer = require("../models/Customer");

const {
  auditSourceCreated,
  auditSourceUpdated,
  auditSourceDeleted,
} = require("../audits");

// =====================================================
// HELPERS
// =====================================================

// Audit failures should not prevent the main operation.
const runAudit = async (auditFunction, data) => {
  try {
    return await auditFunction(data);
  } catch (error) {
    return null;
  }
};

// Validate MongoDB ObjectId.
const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

// Standard validation error response.
const handleError = (res, error) => {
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

  if (error.name === "CastError") {
    return res.status(400).json({
      message: "Invalid ID",
    });
  }

  return res.status(500).json({
    message: error.message,
  });
};

// =====================================================
// GET ALL SOURCES
// Includes customer count for every source.
// =====================================================

exports.getSources = async (req, res) => {
  try {
    const sources = await Source.aggregate([
      {
        $lookup: {
          from: Customer.collection.name,
          let: {
            sourceId: "$_id",
          },
          pipeline: [
            {
              $match: {
                $expr: {
                  $eq: ["$sourceId", "$$sourceId"],
                },
              },
            },
            {
              $count: "total",
            },
          ],
          as: "customerStats",
        },
      },
      {
        $addFields: {
          customerCount: {
            $ifNull: [
              {
                $arrayElemAt: [
                  "$customerStats.total",
                  0,
                ],
              },
              0,
            ],
          },
        },
      },
      {
        $project: {
          customerStats: 0,
        },
      },
      {
        $sort: {
          name: 1,
        },
      },
    ]);

    res.json(sources);
  } catch (error) {
    handleError(res, error);
  }
};

// =====================================================
// GET ONE SOURCE
// Includes customer count.
// =====================================================

exports.getSource = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({
        message: "Invalid source ID",
      });
    }

    const source = await Source.findById(req.params.id).lean();

    if (!source) {
      return res.status(404).json({
        message: "Source not found",
      });
    }

    const customerCount = await Customer.countDocuments({
      sourceId: source._id,
    });

    res.json({
      ...source,
      customerCount,
    });
  } catch (error) {
    handleError(res, error);
  }
};

// =====================================================
// GET SOURCE CUSTOMERS
// Returns only customer names and their trip names.
// =====================================================

exports.getSourceCustomers = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({
        message: "Invalid source ID",
      });
    }

    const source = await Source.findById(req.params.id).lean();

    if (!source) {
      return res.status(404).json({
        message: "Source not found",
      });
    }

    const customers = await Customer.find({
      sourceId: source._id,
    })
      .select("arFirstName arLastName frFirstName frLastName tripId")
      .populate({
        path: "tripId",
        select: "name",
      })
      .sort({
        arFirstName: 1,
        arLastName: 1,
      })
      .lean();

    res.json({
      source,
      customerCount: customers.length,
      customers: customers.map((customer) => ({
        _id: customer._id,

        name:
          `${customer.arFirstName || ""} ${customer.arLastName || ""}`.trim() ||
          `${customer.frFirstName || ""} ${customer.frLastName || ""}`.trim() ||
          "بدون اسم",

        tripName: customer.tripId?.name || "بدون رحلة",
      })),
    });
  } catch (error) {
    handleError(res, error);
  }
};

// =====================================================
// CREATE SOURCE
// =====================================================

exports.createSource = async (req, res) => {
  try {
    const { type, name, phone } = req.body;

    // BASIC VALIDATION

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

    // CREATE SOURCE

    const source = await Source.create({
      type,
      name: String(name).trim(),
      phone: phone ? String(phone).trim() : "",
    });

    // AUDIT

    await runAudit(auditSourceCreated, {
      source,
      userId: req.user?._id || req.user?.id,
    });

    // RESPONSE

    res.status(201).json(source);
  } catch (error) {
    handleError(res, error);
  }
};

// =====================================================
// UPDATE SOURCE
// Supports partial updates.
// =====================================================

exports.updateSource = async (req, res) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({
        message: "Invalid source ID",
      });
    }

    // GET OLD SOURCE

    const oldSource = await Source.findById(req.params.id);

    if (!oldSource) {
      return res.status(404).json({
        message: "Source not found",
      });
    }

    const oldSourceData = oldSource.toObject();

    // BUILD UPDATE DATA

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

    // NO CHANGES

    if (Object.keys(updateData).length === 0) {
      return res.json(oldSource);
    }

    // UPDATE SOURCE

    const source = await Source.findByIdAndUpdate(
      req.params.id,
      {
        $set: updateData,
      },
      {
        returnDocument: "after",
        runValidators: true,
      },
    );

    if (!source) {
      return res.status(404).json({
        message: "Source not found",
      });
    }

    // AUDIT

    await runAudit(auditSourceUpdated, {
      oldRecord: oldSourceData,
      newRecord: source,
      userId: req.user?._id || req.user?.id,
    });

    // RESPONSE

    res.json(source);
  } catch (error) {
    handleError(res, error);
  }
};

// =====================================================
// DELETE SOURCE
// Unlinks customers and deletes source atomically.
// =====================================================

exports.deleteSource = async (req, res) => {
  let session;

  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({
        message: "Invalid source ID",
      });
    }

    session = await mongoose.startSession();

    let sourceData = null;
    let updatedCustomers = 0;

    // TRANSACTION

    await session.withTransaction(async () => {
      // GET SOURCE

      const source = await Source.findById(
        req.params.id,
      ).session(session);

      if (!source) {
        const error = new Error("Source not found");
        error.statusCode = 404;
        throw error;
      }

      sourceData = source.toObject();

      // UNLINK CUSTOMERS

      const result = await Customer.updateMany(
        {
          sourceId: source._id,
        },
        {
          $set: {
            sourceId: null,
          },
        },
        {
          session,
        },
      );

      updatedCustomers = result.modifiedCount || 0;

      // DELETE SOURCE

      await Source.findByIdAndDelete(source._id, {
        session,
      });
    });

    // CLOSE SESSION

    await session.endSession();
    session = null;

    // AUDIT AFTER SUCCESSFUL TRANSACTION

    await runAudit(auditSourceDeleted, {
      source: sourceData,
      userId: req.user?._id || req.user?.id,
    });

    // RESPONSE

    res.json({
      message: "Source deleted",
      updatedCustomers,
    });
  } catch (error) {
    if (session) {
      await session.endSession();
    }

    if (error.statusCode === 404) {
      return res.status(404).json({
        message: error.message,
      });
    }

    handleError(res, error);
  }
};