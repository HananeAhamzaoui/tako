
const mongoose = require("mongoose");

const AuditLog = require("../models/AuditLog");

// =====================================================
// HELPERS
// =====================================================

const PER_PAGE = 10;

const isValidObjectId = (id) => {
  return Boolean(id && mongoose.Types.ObjectId.isValid(id));
};

const getPagination = (page) => {
  const parsedPage = Number.parseInt(page, 10);

  const currentPage =
    Number.isSafeInteger(parsedPage) && parsedPage > 0
      ? parsedPage
      : 1;

  return {
    page: currentPage,
    limit: PER_PAGE,
    skip: (currentPage - 1) * PER_PAGE,
  };
};

const getPaginationResponse = (page, total) => ({
  page,
  limit: PER_PAGE,
  total,
  pages: Math.ceil(total / PER_PAGE),
});

// =====================================================
// GET ALL AUDIT LOGS
// GET /api/audit-logs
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
    } = req.query;

    const filter = {};

    // ACTION
    if (action) {
      const normalizedAction = action.trim().toUpperCase();

      const allowedActions = [
        "CREATE",
        "UPDATE",
        "DELETE",
        "UPLOAD",
        "CLEAR",
      ];

      if (!allowedActions.includes(normalizedAction)) {
        return res.status(400).json({
          message: "Invalid audit action",
        });
      }

      filter.action = normalizedAction;
    }

    // ENTITY
    if (entity) {
      filter.entity = entity.trim();
    }

    // USER
    if (userId) {
      if (!isValidObjectId(userId)) {
        return res.status(400).json({
          message: "Invalid user ID",
        });
      }

      filter.userId = userId;
    }

    // ENTITY ID
    if (entityId) {
      if (!isValidObjectId(entityId)) {
        return res.status(400).json({
          message: "Invalid entity ID",
        });
      }

      filter.entityId = entityId;
    }

    // SEARCH
    if (search && search.trim()) {
      const escapedSearch = search
        .trim()
        .replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

      const searchRegex = new RegExp(escapedSearch, "i");

      filter.$or = [
        { description: searchRegex },
        { entity: searchRegex },
        { action: searchRegex },
      ];
    }

    // PAGINATION
    const pagination = getPagination(page);

    // QUERY
    const [logs, total] = await Promise.all([
      AuditLog.find(filter)
        .populate({
          path: "userId",
          select: "username role agencyId",
        })
        .sort({
          createdAt: -1,
          _id: -1,
        })
        .skip(pagination.skip)
        .limit(PER_PAGE)
        .lean(),

      AuditLog.countDocuments(filter),
    ]);

    // RESPONSE
    return res.json({
      logs,
      pagination: getPaginationResponse(
        pagination.page,
        total,
      ),
    });
  } catch (error) {
    return res.status(500).json({
      message: error.message,
    });
  }
};

// =====================================================
// GET ONE AUDIT LOG
// GET /api/audit-logs/:id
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
    return res.status(500).json({
      message: error.message,
    });
  }
};

// =====================================================
// GET AUDIT LOGS FOR ENTITY
// GET /api/audit-logs/entity/:entity/:entityId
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

    const pagination = getPagination(page);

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
          _id: -1,
        })
        .skip(pagination.skip)
        .limit(PER_PAGE)
        .lean(),

      AuditLog.countDocuments(filter),
    ]);

    return res.json({
      logs,
      pagination: getPaginationResponse(
        pagination.page,
        total,
      ),
    });
  } catch (error) {
    return res.status(500).json({
      message: error.message,
    });
  }
};

// =====================================================
// GET AUDIT LOGS FOR USER
// GET /api/audit-logs/user/:userId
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

    const pagination = getPagination(page);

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
          _id: -1,
        })
        .skip(pagination.skip)
        .limit(PER_PAGE)
        .lean(),

      AuditLog.countDocuments(filter),
    ]);

    return res.json({
      logs,
      pagination: getPaginationResponse(
        pagination.page,
        total,
      ),
    });
  } catch (error) {
    return res.status(500).json({
      message: error.message,
    });
  }
};
