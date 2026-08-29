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
    },

    agencyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Agency",
      default: null,
    },

    phone: {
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

module.exports = mongoose.model("Source", sourceSchema);
