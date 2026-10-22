const mongoose = require("mongoose");

const customerSchema = new mongoose.Schema(
  {
    accountId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Account",
      default: null,
    },

    sourceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Source",
      default: null,
    },

    programId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Program",
      default: null,
    },

    programPrice: {
      type: Number,
      min: 0,
      default: null,
    },

    agreedPrice: {
      type: Number,
      min: 0,
      default: null,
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
      uppercase: true,
    },

    frLastName: {
      type: String,
      default: "",
      trim: true,
      uppercase: true,
    },

    note: {
      type: [String],
      default: [],
    },

    confirmed: {
      type: Boolean,
      default: false,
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

    reservationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Reservation",
      default: null,
    },

    visaRequired: {
      type: Boolean,
      default: false,
    },

    ticketRequired: {
      type: Boolean,
      default: false,
    },

    needsHousing: {
      type: Boolean,
      default: true,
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

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
  },
  {
    timestamps: true,
  },
);

module.exports = mongoose.model("Customer", customerSchema);
