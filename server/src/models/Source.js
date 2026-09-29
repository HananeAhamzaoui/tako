const mongoose = require("mongoose");

const sourceSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ["agency", "person"],
      required: true,
    },

    name: {
      type: String,
      required: true,
      trim: true,
    },

    phone: {
      type: String,
      default: "",
      trim: true,
    },
  },
  {
    timestamps: true,
  },
);

module.exports = mongoose.model("Source", sourceSchema);
