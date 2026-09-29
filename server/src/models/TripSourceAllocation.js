
// const mongoose = require("mongoose");

// const tripSourceAllocationSchema = new mongoose.Schema(
//   {
//     // =====================================================
//     // TRIP
//     // =====================================================

//     tripId: {
//       type: mongoose.Schema.Types.ObjectId,
//       ref: "Trip",
//       required: true,
//       index: true,
//     },

//     // =====================================================
//     // SOURCE
//     // =====================================================

//     sourceId: {
//       type: mongoose.Schema.Types.ObjectId,
//       ref: "Source",
//       required: true,
//       index: true,
//     },

//     // =====================================================
//     // NUMBER OF SEATS SOLD TO THIS SOURCE
//     // =====================================================

//     seats: {
//       type: Number,
//       required: true,
//       min: 1,
//     },
//   },
//   {
//     timestamps: true,
//   },
// );

// module.exports = mongoose.model(
//   "TripSourceAllocation",
//   tripSourceAllocationSchema,
// );