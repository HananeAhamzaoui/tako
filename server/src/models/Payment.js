const mongoose = require("mongoose");

const paymentSchema = new mongoose.Schema(
  {
    accountId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Account",
      required: true,
    },

    paidBy: {
      type: String,
      required: true,
      trim: true,
    },

    receivedBy: {
      type: String,
      default: "",
      trim: true,
    },

    amount: {
      type: Number,
      required: true,
      min: 0,
    },

    amountInWords: {
      type: String,
      required: true,
      trim: true,
    },

    method: {
      type: String,
      enum: ["espece", "cheque", "virement", "versement"],
      required: true,
    },

    paymentDate: {
      type: Date,
      required: true,
    },

    issueDate: {
      type: Date,
      default: Date.now,
      required: true,
    },

    bank: {
      type: String,
      default: null,
    },

    reference: {
      type: String,
      default: "",
    },

    chequeNumber: {
      type: String,
      default: null,
    },

    note: {
      type: String,
      default: "",
    },

    receiptId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Receipt",
      default: null,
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

module.exports = mongoose.model("Payment", paymentSchema);
