const express = require("express");

const router = express.Router();

// =====================================================
// CONTROLLER
// =====================================================

const { getDashboard } = require("../controllers/dashboardController");

// =====================================================
// AUTH & PERMISSIONS
// =====================================================

const auth = require("../middleware/auth");
const permission = require("../middleware/permission");

// =====================================================
// GET DASHBOARD
// =====================================================

router.get("/", auth, getDashboard);

// =====================================================
// EXPORT
// =====================================================

module.exports = router;
