
const Passport = require("../models/Passport");
const Visa = require("../models/Visa");
const Ticket = require("../models/Ticket");
const Program = require("../models/Program");
const Trip = require("../models/Trip");
const Customer = require("../models/Customer");
const TripProgram = require("../models/TripProgram");

const {
  getTripCloudinaryFolder,
} = require("./tripCloudinaryFolders");

async function getTripForDocument(type, documentId, tripId) {
  if (type === "program") {
    if (!tripId) throw new Error("Trip ID is required for program uploads");

    const program = await Program.findById(documentId);
    if (!program) throw new Error("Program not found");

    const relationship = await TripProgram.findOne({
      program: program._id,
      trip: tripId,
    });

    if (!relationship) {
      throw new Error("Program is not attached to this trip");
    }

    const trip = await Trip.findById(tripId);
    if (!trip) throw new Error("Trip not found");

    return trip;
  }

  const Model = {
    passport: Passport,
    visa: Visa,
    ticket: Ticket,
  }[type];

  if (!Model) throw new Error("Unsupported upload type");

  const document = await Model.findById(documentId);
  if (!document) throw new Error(`${type} not found`);

  let resolvedTripId = document.tripId;

  if (type === "passport" || !resolvedTripId) {
    const customer = await Customer.findById(document.customerId);

    if (!customer) throw new Error("Customer not found");

    resolvedTripId = customer.tripId;
  }

  if (!resolvedTripId) {
    throw new Error("Document has no associated trip");
  }

  const trip = await Trip.findById(resolvedTripId);
  if (!trip) throw new Error("Trip not found");

  return trip;
}

async function getDocumentCloudinaryFolder(type, documentId, tripId) {
  const trip = await getTripForDocument(type, documentId, tripId);

  const category = {
    passport: "passports",
    visa: "visas",
    ticket: "tickets",
    program: "programs",
    receipt: "receipts",
  }[type];

  return {
    trip,
    folder: getTripCloudinaryFolder(trip, category),
  };
}

module.exports = {
  getTripForDocument,
  getDocumentCloudinaryFolder,
};
