const mongoose = require("mongoose");

const sourceSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ["branch", "agency", "person"],
      required: true,
    },

    name: {
      type: String,
      required: true,
    },

    branchId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Branch",
      default: null,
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
