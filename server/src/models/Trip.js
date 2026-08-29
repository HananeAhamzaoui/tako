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

    airline: {
      type: String,
      enum: ["Flynas", "SV", "AT", "TK"],
    },

    departureAirport: {
      type: String,
      trim: true,
    },

    arrivalAirport: {
      type: String,
      trim: true,
    },

    notes: {
      type: String,
      default: "",
      trim: true,
    },

    // =====================================================
    // HOTELS ASSIGNED TO THIS TRIP
    // =====================================================

    hotelIds: {
      type: [
        {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Hotel",
        },
      ],
      default: [],
    },
  },
  {
    timestamps: true,
  },
);

// =====================================================
// PREVENT DUPLICATE HOTEL IDS
// =====================================================

tripSchema.pre("save", function (next) {
  if (Array.isArray(this.hotelIds)) {
    const uniqueIds = new Map();

    this.hotelIds.forEach((hotelId) => {
      if (hotelId) {
        uniqueIds.set(hotelId.toString(), hotelId);
      }
    });

    this.hotelIds = Array.from(uniqueIds.values());
  }

  next();
});

module.exports = mongoose.model("Trip", tripSchema);
