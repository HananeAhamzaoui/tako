const mongoose = require("mongoose");

const tripSchema = new mongoose.Schema(
  {
    // =====================================================
    // BASIC INFORMATION
    // =====================================================

    name: {
      type: String,
      trim: true,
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

    // =====================================================
    // AIRLINE
    // =====================================================

    airline: {
      type: String,
      trim: true,
    },

    // =====================================================
    // ROUTE
    // =====================================================

    route: {
      outbound: [
        {
          pnr: {
            type: String,
            trim: true,
          },

          date: {
            type: String,
          },

          from: {
            type: String,
            trim: true,
          },

          to: {
            type: String,
            trim: true,
          },

          departureTime: {
            type: String,
            trim: true,
          },

          arrivalTime: {
            type: String,
            trim: true,
          },
        },
      ],

      inbound: [
        {
          pnr: {
            type: String,
            trim: true,
          },

          date: {
            type: String,
          },

          from: {
            type: String,
            trim: true,
          },

          to: {
            type: String,
            trim: true,
          },

          departureTime: {
            type: String,
            trim: true,
          },

          arrivalTime: {
            type: String,
            trim: true,
          },
        },
      ],
    },

    notes: {
      type: [String],
      default: [],
    },
  },
  {
    timestamps: true,
  },
);

module.exports = mongoose.model("Trip", tripSchema);
