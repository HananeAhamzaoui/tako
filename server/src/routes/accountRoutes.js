const express = require("express");

const router = express.Router();

const {
  getAccounts,
  getAccountsByTrip,
  getAccount,
  createAccount,
  updateAccount,
  moveAccountTrip,
  deleteAccount,
} = require("../controllers/accountController");

const auth = require("../middleware/auth");
const permission = require("../middleware/permission");

// =====================================================
// GET ALL
// =====================================================

router.get("/", auth, permission("accounts.read"), getAccounts);

// =====================================================
// GET ACCOUNTS BY TRIP
// =====================================================

router.get(
  "/trip/:tripId",
  auth,
  permission("accounts.read"),
  getAccountsByTrip,
);

// =====================================================
// MOVE ENTIRE ACCOUNT TO ANOTHER TRIP
// =====================================================

router.put(
  "/:id/move-trip",
  auth,
  permission("accounts.update"),
  moveAccountTrip,
);

// =====================================================
// GET ONE
// =====================================================

router.get("/:id", auth, permission("accounts.read"), getAccount);

// =====================================================
// CREATE
// =====================================================

router.post("/", auth, permission("accounts.create"), createAccount);

// =====================================================
// UPDATE
// =====================================================

router.put("/:id", auth, permission("accounts.update"), updateAccount);

// =====================================================
// DELETE
// =====================================================

router.delete("/:id", auth, permission("accounts.delete"), deleteAccount);

module.exports = router;
