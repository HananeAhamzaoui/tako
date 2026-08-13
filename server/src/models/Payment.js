const mongoose = require("mongoose");

const paymentSchema = new mongoose.Schema(
  {
    // =====================================================
    // ACCOUNT
    // =====================================================

    accountId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Account",
      required: true,
    },

    // =====================================================
    // CUSTOMER WHO PAID
    // =====================================================

    paidByCustomerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Customer",
      required: true,
    },

    // =====================================================
    // AMOUNT
    // =====================================================

    amount: {
      type: Number,
      required: true,
      min: 0,
    },

    // =====================================================
    // AMOUNT IN WORDS
    // =====================================================

    amountInWords: {
      type: String,
      required: true,
      trim: true,
    },

    // =====================================================
    // PAYMENT METHOD
    // =====================================================

    method: {
      type: String,
      enum: ["espece", "cheque", "virement", "versement"],
      required: true,
    },

    // =====================================================
    // PAYMENT DATE
    // =====================================================

    paymentDate: {
      type: Date,
      required: true,
    },

    // =====================================================
    // RECEIPT ISSUE DATE
    // =====================================================

    issueDate: {
      type: Date,
      default: Date.now,
      required: true,
    },

    // =====================================================
    // BANK
    // =====================================================

    bank: {
      type: String,
      default: null,
    },

    // =====================================================
    // REFERENCE
    // =====================================================

    reference: {
      type: String,
      default: "",
    },

    // =====================================================
    // CHEQUE NUMBER
    // =====================================================

    chequeNumber: {
      type: String,
      default: null,
    },

    // =====================================================
    // NOTE
    // =====================================================

    note: {
      type: String,
      default: "",
    },

    // =====================================================
    // RECEIPT
    // =====================================================

    receiptId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Receipt",
      default: null,
    },

    // =====================================================
    // CREATED BY
    // =====================================================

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

module.exports = mongoose.model("Payment", paymentSchema);
