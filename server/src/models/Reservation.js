const mongoose = require("mongoose");

const reservationSchema = new mongoose.Schema(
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

    number: {
      type: String,
      required: true,
      trim: true,
    },

    type: {
      type: String,
      enum: ["عائلة", "رجال", "نساء"],
      required: true,
    },

    capacity: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
    },

    note: {
      type: String,
      default: "",
      trim: true,
    },
  },
  {
    timestamps: true,
  },
);

// =====================================================
// UNIQUE ROOM NUMBER PER TRIP + HOTEL
// =====================================================

reservationSchema.index(
  {
    tripId: 1,
    hotelId: 1,
    number: 1,
  },
  {
    unique: true,
  },
);

// =====================================================
// TRIP + HOTEL
// =====================================================

reservationSchema.index({
  tripId: 1,
  hotelId: 1,
});

module.exports = mongoose.model("Reservation", reservationSchema);
