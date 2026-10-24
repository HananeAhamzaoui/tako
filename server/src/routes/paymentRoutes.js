const express = require("express");

const {
  getPayments,
  getPayment,
  getAccountPayments,
  checkAccountPayments,
  createPayment,
  // updatePayment,
  deletePayment,
} = require("../controllers/paymentController");

const auth = require("../middleware/auth");
const permission = require("../middleware/permission");

const router = express.Router();

// GET ALL
router.get("/", auth, permission("payments.read"), getPayments);

// GET ACCOUNT PAYMENTS
router.get(
  "/account/:accountId",
  auth,
  permission("payments.read"),
  getAccountPayments,
);

// Check whether an account has payments
router.get(
  "/account/:accountId/check",
  checkAccountPayments
);

// GET ONE
router.get("/:id", auth, permission("payments.read"), getPayment);

// CREATE
router.post("/", auth, permission("payments.create"), createPayment);

// UPDATE
// router.put("/:id", auth, permission("payments.update"), updatePayment);

// DELETE
router.delete("/:id", auth, permission("payments.delete"), deletePayment);

module.exports = router;
