const mongoose = require("mongoose");

const roomSchema = new mongoose.Schema(
  {
    hotelId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Hotel",
      required: true,
    },

    number: {
      type: Number,
      required: true,
    },

    type: {
      type: String,
      enum: ["عائلة", "رجال", "نساء"],
      required: true,
    },

    capacity: {
      type: String,
      required: true,
    },

    note: {
      type: String,
      default: "",
    },
  },
  {
    timestamps: true,
  },
);

module.exports = mongoose.model("Room", roomSchema);
