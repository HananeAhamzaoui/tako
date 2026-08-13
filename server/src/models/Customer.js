const mongoose = require("mongoose");

const customerSchema = new mongoose.Schema(
  {
    // Account this customer belongs to
    accountId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Account",
      required: true,
    },

    // One customer = one program
    programId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Program",
      required: true,
    },

    arFirstName: {
      type: String,
      default: "",
      trim: true,
    },

    arLastName: {
      type: String,
      default: "",
      trim: true,
    },

    frFirstName: {
      type: String,
      default: "",
      trim: true,
    },

    frLastName: {
      type: String,
      default: "",
      trim: true,
    },

    // Normal price from the selected program
    programPrice: {
      type: Number,
      required: true,
      min: 0,
    },

    // Actual price agreed with this customer
    agreedPrice: {
      type: Number,
      required: true,
      min: 0,
    },

    note: {
      type: String,
      default: "",
    },

    tripId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Trip",
      default: null,
    },

    roomId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Room",
      default: null,
    },

    passportId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Passport",
      default: null,
    },

    visaId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Visa",
      default: null,
    },

    ticketId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Ticket",
      default: null,
    },
  },
  {
    timestamps: true,
  },
);

module.exports = mongoose.model("Customer", customerSchema);
