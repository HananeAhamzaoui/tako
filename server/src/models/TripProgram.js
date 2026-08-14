const mongoose = require("mongoose");

const tripProgramSchema = new mongoose.Schema(
  {
    trip: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Trip",
      required: true,
    },

    program: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Program",
      required: true,
    },

    number: {
      type: Number,
      required: true,
      min: 1,
    },
  },
  {
    timestamps: true,
  },
);

tripProgramSchema.index({ trip: 1, program: 1 }, { unique: true });

module.exports = mongoose.model("TripProgram", tripProgramSchema);
