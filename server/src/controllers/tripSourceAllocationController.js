// const mongoose = require("mongoose");

// const Trip = require("../models/Trip");
// const Source = require("../models/Source");
// const Customer = require("../models/Customer");
// const TripSourceAllocation = require("../models/TripSourceAllocation");

// const logAudit = require("../utils/auditLogger");

// // =====================================================
// // HELPERS
// // =====================================================

// const isValidObjectId = (id) => {
//   return id && mongoose.Types.ObjectId.isValid(id);
// };

// // =====================================================
// // GET TRIP SEAT STATISTICS
// // =====================================================
// //
// // Example:
// //
// // Trip seats = 40
// // Customers = 26
// // Source allocation = 10
// //
// // Result:
// //
// // totalSeats       = 40
// // customerCount    = 26
// // sourceReserved   = 10
// // sourceWaiting    = 10
// // freeSeats        = 4
// //
// // 26 customers + 10 reserved for sources + 4 free = 40
// //
// // IMPORTANT:
// // Source allocation seats are ADDITIONAL reserved seats.
// // They are completely independent from actual customers.
// //
// // =====================================================

// async function getTripSeatStatistics(tripId) {
//   const trip = await Trip.findById(tripId).lean();

//   if (!trip) {
//     return null;
//   }

//   const totalSeats = Number(trip.bookedSeats) || 0;

//   // ===================================================
//   // ALL CUSTOMERS FOR THIS TRIP
//   // ===================================================

//   const customerCount = await Customer.countDocuments({
//     tripId,
//   });

//   // ===================================================
//   // ALLOCATIONS
//   // ===================================================

//   const allocations = await TripSourceAllocation.find({
//     tripId,
//   })
//     .populate({
//       path: "sourceId",
//       select: "_id type name phone note",
//     })
//     .sort({
//       createdAt: 1,
//     })
//     .lean();

//   // ===================================================
//   // TOTAL SOURCE RESERVED SEATS
//   // ===================================================

//   const sourceReserved = allocations.reduce(
//     (total, allocation) => total + (Number(allocation.seats) || 0),
//     0,
//   );

//   // ===================================================
//   // SOURCE WAITING
//   // ===================================================
//   //
//   // Every allocation seat is an additional seat reserved
//   // for future customers from the source.
//   //
//   // Existing customers do NOT reduce this number.
//   //
//   // ===================================================

//   const sourceWaiting = sourceReserved;

//   // ===================================================
//   // FREE SEATS
//   // ===================================================
//   //
//   // Customers occupy seats.
//   // Source allocations reserve additional seats.
//   //
//   // free =
//   // total seats
//   // - customers
//   // - source reserved
//   //
//   // Math.max keeps the displayed free seats at 0
//   // even when the user has intentionally exceeded capacity.
//   //
//   // ===================================================

//   const freeSeats = Math.max(totalSeats - customerCount - sourceReserved, 0);

//   return {
//     totalSeats,
//     customerCount,
//     sourceReserved,
//     sourceWaiting,
//     freeSeats,
//     allocations,
//   };
// }

// // =====================================================
// // GET TRIP ALLOCATIONS
// // =====================================================

// exports.getTripAllocations = async (req, res) => {
//   try {
//     const { tripId } = req.params;

//     // =================================================
//     // VALIDATE TRIP ID
//     // =================================================

//     if (!isValidObjectId(tripId)) {
//       return res.status(400).json({
//         message: "Invalid trip ID",
//       });
//     }

//     // =================================================
//     // FIND TRIP
//     // =================================================

//     const trip = await Trip.findById(tripId);

//     if (!trip) {
//       return res.status(404).json({
//         message: "Trip not found",
//       });
//     }

//     // =================================================
//     // GET ALLOCATIONS
//     // =================================================

//     const allocations = await TripSourceAllocation.find({
//       tripId,
//     })
//       .populate({
//         path: "sourceId",
//         select: "_id type name phone note",
//       })
//       .sort({
//         createdAt: 1,
//       });

//     // =================================================
//     // RESPONSE
//     // =================================================

//     res.json(allocations);
//   } catch (error) {
//     console.error("GET TRIP ALLOCATIONS ERROR:", error);

//     res.status(500).json({
//       message: error.message,
//     });
//   }
// };

// // =====================================================
// // GET TRIP SEAT STATISTICS
// // =====================================================

// exports.getTripSeatStatistics = async (req, res) => {
//   try {
//     const { tripId } = req.params;

//     // =================================================
//     // VALIDATE ID
//     // =================================================

//     if (!isValidObjectId(tripId)) {
//       return res.status(400).json({
//         message: "Invalid trip ID",
//       });
//     }

//     // =================================================
//     // GET STATISTICS
//     // =================================================

//     const statistics = await getTripSeatStatistics(tripId);

//     if (!statistics) {
//       return res.status(404).json({
//         message: "Trip not found",
//       });
//     }

//     // =================================================
//     // RESPONSE
//     // =================================================

//     res.json(statistics);
//   } catch (error) {
//     console.error("GET TRIP SEAT STATISTICS ERROR:", error);

//     res.status(500).json({
//       message: error.message,
//     });
//   }
// };

// // =====================================================
// // CREATE ALLOCATION
// // =====================================================
// //
// // IMPORTANT:
// //
// // We DO NOT reject an allocation just because it exceeds
// // the available seats.
// //
// // The frontend checks capacity first and asks the user
// // for confirmation.
// //
// // Once the user confirms, this endpoint must allow it.
// //
// // =====================================================

// exports.createTripAllocation = async (req, res) => {
//   try {
//     const { tripId, sourceId, seats } = req.body;

//     // =================================================
//     // VALIDATE TRIP
//     // =================================================

//     if (!isValidObjectId(tripId)) {
//       return res.status(400).json({
//         message: "Invalid trip ID",
//       });
//     }

//     const trip = await Trip.findById(tripId);

//     if (!trip) {
//       return res.status(404).json({
//         message: "Trip not found",
//       });
//     }

//     // =================================================
//     // VALIDATE SOURCE
//     // =================================================

//     if (!isValidObjectId(sourceId)) {
//       return res.status(400).json({
//         message: "Invalid source ID",
//       });
//     }

//     const source = await Source.findById(sourceId);

//     if (!source) {
//       return res.status(404).json({
//         message: "Source not found",
//       });
//     }

//     // =================================================
//     // VALIDATE SEATS
//     // =================================================

//     const requestedSeats = Number(seats);

//     if (!Number.isInteger(requestedSeats) || requestedSeats < 1) {
//       return res.status(400).json({
//         message: "Seats must be a positive integer",
//       });
//     }

//     // =================================================
//     // CHECK EXISTING ALLOCATION
//     // =================================================
//     //
//     // One allocation per source per trip.
//     //
//     // If the source already has an allocation,
//     // the frontend should edit the existing one.
//     //
//     // =================================================

//     const existingAllocation = await TripSourceAllocation.findOne({
//       tripId,
//       sourceId,
//     });

//     if (existingAllocation) {
//       return res.status(400).json({
//         message: "This source already has an allocation for this trip.",
//       });
//     }

//     // =================================================
//     // CREATE
//     // =================================================
//     //
//     // NO CAPACITY CHECK HERE.
//     //
//     // The frontend already warns the user when the
//     // requested seats exceed available capacity.
//     //
//     // If the user confirms, we allow the allocation.
//     //
//     // =================================================

//     const allocation = await TripSourceAllocation.create({
//       tripId,
//       sourceId,
//       seats: requestedSeats,
//     });

//     // =================================================
//     // AUDIT
//     // =================================================

//     await logAudit({
//       action: "CREATE",
//       entity: "Trip",
//       entityId: allocation.tripId,
//       userId: req.user.id,
//       description: `تم تخصيص ${requestedSeats} مقعدًا للمصدر ${source.name || "غير محدد"}.`,
//       oldData: null,
//       newData: allocation.toObject(),
//     });

//     // =================================================
//     // POPULATE
//     // =================================================

//     const populated = await TripSourceAllocation.findById(
//       allocation._id,
//     ).populate({
//       path: "sourceId",
//       select: "_id type name phone note",
//     });

//     // =================================================
//     // RESPONSE
//     // =================================================

//     res.status(201).json(populated);
//   } catch (error) {
//     console.error("CREATE TRIP ALLOCATION ERROR:", error);

//     res.status(500).json({
//       message: error.message,
//     });
//   }
// };

// // =====================================================
// // UPDATE ALLOCATION
// // =====================================================
// //
// // IMPORTANT:
// //
// // We DO NOT reject the new seat count if it exceeds
// // the remaining trip capacity.
// //
// // The frontend asks for confirmation first.
// //
// // =====================================================

// exports.updateTripAllocation = async (req, res) => {
//   try {
//     const { id } = req.params;
//     const { seats } = req.body;

//     // =================================================
//     // VALIDATE ID
//     // =================================================

//     if (!isValidObjectId(id)) {
//       return res.status(400).json({
//         message: "Invalid allocation ID",
//       });
//     }

//     // =================================================
//     // FIND ALLOCATION
//     // =================================================

//     const allocation = await TripSourceAllocation.findById(id);

//     if (!allocation) {
//       return res.status(404).json({
//         message: "Allocation not found",
//       });
//     }

//     // =================================================
//     // VALIDATE SEATS
//     // =================================================

//     const requestedSeats = Number(seats);

//     if (!Number.isInteger(requestedSeats) || requestedSeats < 1) {
//       return res.status(400).json({
//         message: "Seats must be a positive integer",
//       });
//     }

//     // =================================================
//     // TRIP
//     // =================================================

//     const trip = await Trip.findById(allocation.tripId);

//     if (!trip) {
//       return res.status(404).json({
//         message: "Trip not found",
//       });
//     }

//     // =================================================
//     // SOURCE
//     // =================================================

//     const source = await Source.findById(allocation.sourceId);

//     // =================================================
//     // OLD DATA
//     // =================================================

//     const oldData = allocation.toObject();

//     // =================================================
//     // UPDATE
//     // =================================================
//     //
//     // NO CAPACITY CHECK HERE.
//     //
//     // The frontend handles the warning/confirmation.
//     //
//     // =================================================

//     allocation.seats = requestedSeats;

//     await allocation.save();

//     // =================================================
//     // AUDIT
//     // =================================================

//     await logAudit({
//       action: "UPDATE",
//       entity: "Trip",
//       entityId: allocation.tripId,
//       userId: req.user.id,
//       description: `تم تحديث عدد المقاعد المخصصة للمصدر ${
//         source?.name || "غير محدد"
//       } إلى ${requestedSeats} مقعدًا.`,
//       oldData,
//       newData: allocation.toObject(),
//     });

//     // =================================================
//     // POPULATE
//     // =================================================

//     const populated = await TripSourceAllocation.findById(
//       allocation._id,
//     ).populate({
//       path: "sourceId",
//       select: "_id type name phone note",
//     });

//     // =================================================
//     // RESPONSE
//     // =================================================

//     res.json(populated);
//   } catch (error) {
//     console.error("UPDATE TRIP ALLOCATION ERROR:", error);

//     res.status(500).json({
//       message: error.message,
//     });
//   }
// };

// // =====================================================
// // DELETE ALLOCATION
// // =====================================================
// //
// // Allocation seats are independent from actual customers.
// //
// // A source may have customers on the trip AND have
// // additional reserved seats.
// //
// // Deleting the allocation only releases the additional
// // reserved seats.
// //
// // =====================================================

// exports.deleteTripAllocation = async (req, res) => {
//   try {
//     const { id } = req.params;

//     // =================================================
//     // VALIDATE ID
//     // =================================================

//     if (!isValidObjectId(id)) {
//       return res.status(400).json({
//         message: "Invalid allocation ID",
//       });
//     }

//     // =================================================
//     // FIND
//     // =================================================

//     const allocation = await TripSourceAllocation.findById(id).populate({
//       path: "sourceId",
//       select: "_id type name phone note",
//     });

//     if (!allocation) {
//       return res.status(404).json({
//         message: "Allocation not found",
//       });
//     }

//     // =================================================
//     // OLD DATA
//     // =================================================

//     const oldData = allocation.toObject();

//     // =================================================
//     // DELETE
//     // =================================================

//     await TripSourceAllocation.findByIdAndDelete(allocation._id);

//     // =================================================
//     // AUDIT
//     // =================================================

//     await logAudit({
//       action: "DELETE",
//       entity: "Trip",
//       entityId: allocation.tripId,
//       userId: req.user.id,
//       description: `تم إلغاء تخصيص ${allocation.seats} مقعدًا للمصدر ${
//         allocation.sourceId?.name || "غير محدد"
//       }.`,
//       oldData,
//       newData: null,
//     });

//     // =================================================
//     // RESPONSE
//     // =================================================

//     res.json({
//       message: "Seat allocation deleted successfully.",
//     });
//   } catch (error) {
//     console.error("DELETE TRIP ALLOCATION ERROR:", error);

//     res.status(500).json({
//       message: error.message,
//     });
//   }
// };
