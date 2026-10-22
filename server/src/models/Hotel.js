const mongoose = require("mongoose");

const hotelSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },

    city: {
      type: String,
      required: true,
      trim: true,
    },

    type: {
      type: String,
      enum: ["اقتصادي", "متوسط", "سياحي"],
      default: "اقتصادي",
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

hotelSchema.index({
  name: 1,
  city: 1,
});

module.exports = mongoose.model("Hotel", hotelSchema);
