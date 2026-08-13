const express = require("express");

const {
  getReceipts,
  getReceipt,
  getReceiptByPayment,
  getAccountReceipts,
  downloadReceiptPdf,
} = require("../controllers/receiptController");

const auth = require("../middleware/auth");
const permission = require("../middleware/permission");

const router = express.Router();

// =====================================================
// GET ALL RECEIPTS
// =====================================================

router.get("/", auth, permission("payments.read"), getReceipts);

// =====================================================
// GET RECEIPTS FOR ACCOUNT
// =====================================================

router.get(
  "/account/:accountId",
  auth,
  permission("payments.read"),
  getAccountReceipts,
);

// =====================================================
// GET RECEIPT FOR PAYMENT
// =====================================================

router.get(
  "/payment/:paymentId",
  auth,
  permission("payments.read"),
  getReceiptByPayment,
);

// =====================================================
// PDF
// IMPORTANT: PUT THIS BEFORE /:id
// =====================================================

router.get("/:id/pdf", auth, permission("payments.read"), downloadReceiptPdf);

// =====================================================
// GET ONE RECEIPT
// =====================================================

router.get("/:id", auth, permission("payments.read"), getReceipt);

module.exports = router;
