const mongoose = require("mongoose");

const AuditLog = require("../models/AuditLog");

// =====================================================
// HELPERS
// =====================================================

const isValidObjectId = (id) => {
  return id && mongoose.Types.ObjectId.isValid(id);
};

// =====================================================
// GET ALL AUDIT LOGS
// =====================================================

exports.getAuditLogs = async (req, res) => {
  try {
    const {
      action,
      entity,
      userId,
      entityId,
      search,
      page = 1,
      limit = 50,
    } = req.query;

    const filter = {};

    // ===================================================
    // ACTION
    // ===================================================

    if (action) {
      const allowedActions = ["CREATE", "UPDATE", "DELETE"];

      if (!allowedActions.includes(action.toUpperCase())) {
        return res.status(400).json({
          message: "Invalid audit action",
        });
      }

      filter.action = action.toUpperCase();
    }

    // ===================================================
    // ENTITY
    // ===================================================

    if (entity) {
      filter.entity = entity.trim();
    }

    // ===================================================
    // USER
    // ===================================================

    if (userId) {
      if (!isValidObjectId(userId)) {
        return res.status(400).json({
          message: "Invalid user ID",
        });
      }

      filter.userId = userId;
    }

    // ===================================================
    // ENTITY ID
    // ===================================================

    if (entityId) {
      if (!isValidObjectId(entityId)) {
        return res.status(400).json({
          message: "Invalid entity ID",
        });
      }

      filter.entityId = entityId;
    }

    // ===================================================
    // SEARCH
    // ===================================================

    if (search && search.trim()) {
      const searchRegex = new RegExp(search.trim(), "i");

      filter.$or = [
        {
          description: searchRegex,
        },
        {
          entity: searchRegex,
        },
        {
          action: searchRegex,
        },
      ];
    }

    // ===================================================
    // PAGINATION
    // ===================================================

    const currentPage = Math.max(Number(page) || 1, 1);

    const perPage = Math.min(Math.max(Number(limit) || 50, 1), 200);

    const skip = (currentPage - 1) * perPage;

    // ===================================================
    // QUERY
    // ===================================================

    const [logs, total] = await Promise.all([
      AuditLog.find(filter)
        .populate({
          path: "userId",
          select: "username role agencyId",
          populate: {
            path: "agencyId",
          },
        })
        .sort({
          createdAt: -1,
        })
        .skip(skip)
        .limit(perPage)
        .lean(),

      AuditLog.countDocuments(filter),
    ]);

    // ===================================================
    // RESPONSE
    // ===================================================

    res.json({
      logs,

      pagination: {
        page: currentPage,
        limit: perPage,
        total,
        pages: Math.ceil(total / perPage),
      },
    });
  } catch (error) {
    console.error("GET AUDIT LOGS ERROR:", error);

    res.status(500).json({
      message: error.message,
    });
  }
};

// =====================================================
// GET ONE AUDIT LOG
// =====================================================

exports.getAuditLog = async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidObjectId(id)) {
      return res.status(400).json({
        message: "Invalid audit log ID",
      });
    }

    const auditLog = await AuditLog.findById(id)
      .populate({
        path: "userId",
        select: "username role agencyId",
        populate: {
          path: "agencyId",
        },
      })
      .lean();

    if (!auditLog) {
      return res.status(404).json({
        message: "Audit log not found",
      });
    }

    res.json(auditLog);
  } catch (error) {
    console.error("GET AUDIT LOG ERROR:", error);

    res.status(500).json({
      message: error.message,
    });
  }
};

// =====================================================
// GET AUDIT LOGS FOR ENTITY
// =====================================================

exports.getEntityAuditLogs = async (req, res) => {
  try {
    const { entity, entityId } = req.params;

    if (!entity) {
      return res.status(400).json({
        message: "Entity is required",
      });
    }

    if (!isValidObjectId(entityId)) {
      return res.status(400).json({
        message: "Invalid entity ID",
      });
    }

    const logs = await AuditLog.find({
      entity,
      entityId,
    })
      .populate({
        path: "userId",
        select: "username role agencyId",
        populate: {
          path: "agencyId",
        },
      })
      .sort({
        createdAt: -1,
      })
      .lean();

    res.json(logs);
  } catch (error) {
    console.error("GET ENTITY AUDIT LOGS ERROR:", error);

    res.status(500).json({
      message: error.message,
    });
  }
};

// =====================================================
// GET AUDIT LOGS FOR USER
// =====================================================

exports.getUserAuditLogs = async (req, res) => {
  try {
    const { userId } = req.params;

    if (!isValidObjectId(userId)) {
      return res.status(400).json({
        message: "Invalid user ID",
      });
    }

    const logs = await AuditLog.find({
      userId,
    })
      .populate({
        path: "userId",
        select: "username role agencyId",
        populate: {
          path: "agencyId",
        },
      })
      .sort({
        createdAt: -1,
      })
      .lean();

    res.json(logs);
  } catch (error) {
    console.error("GET USER AUDIT LOGS ERROR:", error);

    res.status(500).json({
      message: error.message,
    });
  }
};
