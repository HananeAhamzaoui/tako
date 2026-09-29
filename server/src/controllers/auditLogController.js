const mongoose = require("mongoose");

const AuditLog = require("../models/AuditLog");

// =====================================================
// HELPERS
// =====================================================

const isValidObjectId = (id) => {
  return id && mongoose.Types.ObjectId.isValid(id);
};

const PER_PAGE = 50;

// =====================================================
// GET ALL AUDIT LOGS
// =====================================================

exports.getAuditLogs = async (req, res) => {
  try {
    const { action, entity, userId, entityId, search, page = 1 } = req.query;

    const filter = {};

    // ===================================================
    // ACTION
    // ===================================================

    if (action) {
      const allowedActions = ["CREATE", "UPDATE", "DELETE", "UPLOAD"];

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
    // =====================================================

    const currentPage = Math.max(Number(page) || 1, 1);

    const skip = (currentPage - 1) * PER_PAGE;

    // =====================================================
    // QUERY
    // =====================================================

    const [logs, total] = await Promise.all([
      AuditLog.find(filter)
        .populate({
          path: "userId",
          select: "username role agencyId",
        })
        .sort({
          createdAt: -1,
        })
        .skip(skip)
        .limit(PER_PAGE)
        .lean(),

      AuditLog.countDocuments(filter),
    ]);

    // =====================================================
    // RESPONSE
    // =====================================================

    return res.json({
      logs,

      pagination: {
        page: currentPage,
        limit: PER_PAGE,
        total,
        pages: Math.ceil(total / PER_PAGE),
      },
    });
  } catch (error) {
    console.error("GET AUDIT LOGS ERROR:", error);

    return res.status(500).json({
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

    return res.json(auditLog);
  } catch (error) {
    console.error("GET AUDIT LOG ERROR:", error);

    return res.status(500).json({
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
    const { page = 1 } = req.query;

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

    const currentPage = Math.max(Number(page) || 1, 1);

    const skip = (currentPage - 1) * PER_PAGE;

    const filter = {
      entity,
      entityId,
    };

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
        .limit(PER_PAGE)
        .lean(),

      AuditLog.countDocuments(filter),
    ]);

    return res.json({
      logs,

      pagination: {
        page: currentPage,
        limit: PER_PAGE,
        total,
        pages: Math.ceil(total / PER_PAGE),
      },
    });
  } catch (error) {
    console.error("GET ENTITY AUDIT LOGS ERROR:", error);

    return res.status(500).json({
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
    const { page = 1 } = req.query;

    if (!isValidObjectId(userId)) {
      return res.status(400).json({
        message: "Invalid user ID",
      });
    }

    const currentPage = Math.max(Number(page) || 1, 1);

    const skip = (currentPage - 1) * PER_PAGE;

    const filter = {
      userId,
    };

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
        .limit(PER_PAGE)
        .lean(),

      AuditLog.countDocuments(filter),
    ]);

    return res.json({
      logs,

      pagination: {
        page: currentPage,
        limit: PER_PAGE,
        total,
        pages: Math.ceil(total / PER_PAGE),
      },
    });
  } catch (error) {
    console.error("GET USER AUDIT LOGS ERROR:", error);

    return res.status(500).json({
      message: error.message,
    });
  }
};
