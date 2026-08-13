const mongoose = require("mongoose");

const receiptSchema = new mongoose.Schema(
  {
    // =====================================================
    // PAYMENT
    // =====================================================

    paymentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Payment",
      required: true,
      unique: true,
    },

    // =====================================================
    // ACCOUNT
    // =====================================================

    accountId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Account",
      required: true,
    },

    // =====================================================
    // RECEIPT NUMBER
    // =====================================================

    receiptNumber: {
      type: String,
      required: true,
      unique: true,
    },

    pdfPath: {
      type: String,
      default: "",
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  {
    timestamps: true,
  },
);

module.exports = mongoose.model("Receipt", receiptSchema);
