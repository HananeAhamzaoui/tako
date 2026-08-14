const mongoose = require("mongoose");

const customerSchema = new mongoose.Schema(
  {
    // =====================================================
    // ACCOUNT
    // =====================================================

    accountId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Account",
      required: true,
    },

    // =====================================================
    // PROGRAM
    // =====================================================

    programId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Program",
      required: true,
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
      required: true,
    },

    roomId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Room",
      required: true,
    },

    // =====================================================
    // DOCUMENT REQUIREMENTS
    // =====================================================

    visaRequired: {
      type: Boolean,
      default: true,
    },

    ticketRequired: {
      type: Boolean,
      default: true,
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