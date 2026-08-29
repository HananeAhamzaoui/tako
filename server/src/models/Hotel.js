const mongoose = require("mongoose");

const hotelSchema = new mongoose.Schema(
  {
    // =====================================================
    // NAME
    // =====================================================

    name: {
      type: String,
      required: true,
      trim: true,
    },

    // =====================================================
    // CITY
    // =====================================================

    city: {
      type: String,
      required: true,
      trim: true,
    },

    // =====================================================
    // TYPE
    // =====================================================

    type: {
      type: String,
      enum: ["اقتصادي", "متوسط", "سياحي"],
      default: "اقتصادي",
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
// OPTIONAL INDEX
// =====================================================

hotelSchema.index({
  name: 1,
  city: 1,
});

module.exports = mongoose.model("Hotel", hotelSchema);
