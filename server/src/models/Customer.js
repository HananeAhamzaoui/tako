const mongoose = require("mongoose");

const customerSchema = new mongoose.Schema(
  {
    // =====================================================
    // ACCOUNT
    // =====================================================

    accountId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Account",
      default: null,
    },

    // =====================================================
    // PROGRAM
    // =====================================================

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

    // =====================================================
    // CUSTOMER INFORMATION
    // =====================================================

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

    note: {
      type: String,
      default: "",
      trim: true,
    },

    // =====================================================
    // CONFIRMATION
    // =====================================================

    confirmed: {
      type: Boolean,
      default: false,
    },

    // =====================================================
    // TRIP / ROOM
    // =====================================================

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

    // =====================================================
    // DOCUMENT REQUIREMENTS
    // =====================================================

    visaRequired: {
      type: Boolean,
      default: false,
    },

    ticketRequired: {
      type: Boolean,
      default: false,
    },

    // =====================================================
    // DOCUMENT REFERENCES
    // =====================================================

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
