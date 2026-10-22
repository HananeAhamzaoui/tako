const mongoose = require("mongoose");

const accountSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ["family", "solo"],
      default: "family",
    },

    tripId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Trip",
      default: null,
    },

    responsibleCustomerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Customer",
      default: null,
    },

    phone: {
      type: String,
      default: "",
      trim: true,
    },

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
      type: [String],
      default: [],
    },
  },
  {
    timestamps: true,
  },
);

module.exports = mongoose.model("Account", accountSchema);
