const mongoose = require("mongoose");

const roomSchema = new mongoose.Schema(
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

    // =====================================================
    // ROOM NUMBER
    // =====================================================

    number: {
      type: Number,
      required: true,
      min: 1,
    },

    // =====================================================
    // ROOM TYPE
    // =====================================================

    type: {
      type: String,
      enum: ["عائلة", "رجال", "نساء"],
      required: true,
    },

    // =====================================================
    // CAPACITY
    // =====================================================

    capacity: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
    },

    // =====================================================
    // NOTE
    // =====================================================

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

roomSchema.index(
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
// FAST LOOKUPS
// =====================================================

roomSchema.index({
  tripId: 1,
  hotelId: 1,
});

module.exports = mongoose.model("Room", roomSchema);
