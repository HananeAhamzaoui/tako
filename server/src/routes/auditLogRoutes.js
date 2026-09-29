const express = require("express");

const router = express.Router();

const auth = require("../middleware/auth");

const auditLogController = require("../controllers/auditLogController");

// =====================================================
// AUDIT LOGS
// =====================================================

router.get("/", auth, auditLogController.getAuditLogs);

// =====================================================
// GET ONE AUDIT LOG
// =====================================================

// GET /api/audit-logs/:id

router.get("/:id", auth, auditLogController.getAuditLog);

// =====================================================
// GET LOGS FOR ENTITY
// =====================================================


router.get(
  "/entity/:entity/:entityId",
  auth,
  auditLogController.getEntityAuditLogs,
);

// =====================================================
// GET LOGS FOR USER
// =====================================================

router.get("/user/:userId", auth, auditLogController.getUserAuditLogs);

module.exports = router;
