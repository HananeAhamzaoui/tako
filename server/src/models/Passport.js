const mongoose = require("mongoose");

const passportSchema = new mongoose.Schema(
  {
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Customer",
      required: true,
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

    note: {
      type: String,
      default: "",
    },
  },
  {
    timestamps: true,
  },
);

module.exports = mongoose.model("Passport", passportSchema);
