const mongoose = require("mongoose");

const tripHotelSchema = new mongoose.Schema(
  {
    tripId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Trip",
      required: true,
      index: true,
    },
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
