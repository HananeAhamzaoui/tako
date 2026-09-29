const mongoose = require("mongoose");

const tripHotelSchema = new mongoose.Schema(
  {
    // =====================================================
    // TRIP
    // =====================================================

    tripId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Trip",
      required: true,
      index: true,
    },

    // =====================================================
    // HOTEL
    // =====================================================

    hotelId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Hotel",
      required: true,
      index: true,
    },
  },
  {
    timestamps: true,
  },
);

// =====================================================
// PREVENT DUPLICATE HOTEL IN SAME TRIP
// =====================================================

tripHotelSchema.index(
  {
    tripId: 1,
    hotelId: 1,
  },
  {
    unique: true,
  },
);

module.exports = mongoose.model("TripHotel", tripHotelSchema);
