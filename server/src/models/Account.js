const mongoose = require("mongoose");

const accountSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ["family", "solo"],
      required: true,
    },

    // The trip this financial account belongs to
    tripId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Trip",
      required: true,
    },

    // Can be ANY customer, even if that customer belongs
    // to another trip or is not part of this account.
    responsibleCustomerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Customer",
      default: null,
    },

    sourceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Source",
      default: null,
    },

    phone: {
      type: String,
      required: true,
    },

    // Kept for compatibility with existing documents.
    // These are NO LONGER used as the source of truth.
    // Prices are calculated from Account customers.
    programPrice: {
      type: Number,
      min: 0,
      default: 0,
    },

    agreedPrice: {
      type: Number,
      min: 0,
      default: 0,
    },

    note: {
      type: String,
      default: "",
    },
  },
  {
    timestamps: true,
  },
);

module.exports = mongoose.model("Account", accountSchema);
