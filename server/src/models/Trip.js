const mongoose = require("mongoose");

const tripSchema = new mongoose.Schema(
  {
    name: String,

    startDate: String,

    endDate: String,

    bookedSeats: {
      type: Number,
      default: 0,
    },

    airline: {
      type: String,
      enum: ["Flynas", "SV", "AT", "TK"],
    },

    departureAirport: String,

    arrivalAirport: String,

    notes: {
      type: String,
      default: "",
    },

    programIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Program",
      },
    ],
  },
  {
    timestamps: true,
  },
);

module.exports = mongoose.model("Trip", tripSchema);
