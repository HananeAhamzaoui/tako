const mongoose = require("mongoose");

const accountSchema = new mongoose.Schema(
  {
    // =====================================================
    // TYPE
    // =====================================================

    type: {
      type: String,
      enum: ["family", "solo"],
      default: "family",
    },

    // =====================================================
    // TRIP
    // =====================================================

    tripId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Trip",
      default: null,
    },

    // =====================================================
    // RESPONSIBLE CUSTOMER
    // =====================================================

    responsibleCustomerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Customer",
      default: null,
    },

    // =====================================================
    // CONTACT
    // =====================================================

    phone: {
      type: String,
      default: "",
      trim: true,
    },

    // =====================================================
    // PRICES
    // =====================================================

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

    // =====================================================
    // NOTE
    // =====================================================

    note: {
      type: [String],
      default: [],
    },
  },
  {
    timestamps: true,
  },
);

module.exports = mongoose.model("Account", accountSchema);
