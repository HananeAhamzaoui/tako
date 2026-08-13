
const mongoose = require("mongoose");

const visaSchema = new mongoose.Schema(
  {
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Customer",
      required: true,
    },

    passportId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Passport",
      default: null,
    },

    number: {
      type: String,
      default: "",
    },

    expiryDate: {
      type: String,
      default: "",
    },

    image: {
      type: String,
      default: "",
    },

    status: {
      type: String,
      enum: ["pending", "approved", "not_required"],
      default: "pending",
    },

    note: {
      type: String,
      default: "",
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("Visa", visaSchema);