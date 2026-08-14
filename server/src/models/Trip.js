const mongoose = require("mongoose");

const tripSchema = new mongoose.Schema(
  {
    name: {
      type: String,
    },

    startDate: {
      type: Date,
    },

    endDate: {
      type: Date,
    },

    bookedSeats: {
      type: Number,
      default: 0,
    },

    airline: {
      type: String,
      enum: ["Flynas", "SV", "AT", "TK"],
    },

    departureAirport: {
      type: String,
    },

    arrivalAirport: {
      type: String,
    },

    notes: {
      type: String,
      default: "",
    },
  },
  {
    timestamps: true,
  },
);

module.exports = mongoose.model("Trip", tripSchema);
