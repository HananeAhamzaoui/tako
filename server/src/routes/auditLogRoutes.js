const express = require("express");

const router = express.Router();

const auth = require("../middleware/auth");

const auditLogController = require("../controllers/auditLogController");

// =====================================================
// AUDIT LOGS
// =====================================================

// Get all audit logs
//
// GET /api/audit-logs
//
// Examples:
//
// /api/audit-logs
// /api/audit-logs?action=CREATE
// /api/audit-logs?action=UPDATE
// /api/audit-logs?action=DELETE
// /api/audit-logs&entity=Customer
// /api/audit-logs&userId=...
// /api/audit-logs&entityId=...
// /api/audit-logs&search=customer
//
router.get("/", auth, auditLogController.getAuditLogs);

// =====================================================
// GET ONE AUDIT LOG
// =====================================================

// GET /api/audit-logs/:id

router.get("/:id", auth, auditLogController.getAuditLog);

// =====================================================
// GET LOGS FOR ENTITY
// =====================================================

// GET /api/audit-logs/entity/Customer/:entityId

router.get(
  "/entity/:entity/:entityId",
  auth,
  auditLogController.getEntityAuditLogs,
);

// =====================================================
// GET LOGS FOR USER
// =====================================================

// GET /api/audit-logs/user/:userId

router.get("/user/:userId", auth, auditLogController.getUserAuditLogs);

module.exports = router;
