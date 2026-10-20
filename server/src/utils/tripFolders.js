
// /**
//  * Cloudinary trip storage helpers
//  *
//  * Cloudinary folder structure:
//  *
//  * trips/
//  *   YEAR/
//  *     MONTH/
//  *       TRIP_NAME_TRIP_ID/
//  *         passports/
//  *         visas/
//  *         tickets/
//  *         receipts/
//  *         programs/
//  *
//  * This file generates Cloudinary folder paths only.
//  * Actual file uploads must use cloudinary.uploader.
//  */

// // =====================================================
// // ALLOWED DOCUMENT CATEGORIES
// // =====================================================

// const TRIP_UPLOAD_CATEGORIES = [
//   "passports",
//   "visas",
//   "tickets",
//   "receipts",
//   "programs",
// ];

// // =====================================================
// // SANITIZE TRIP NAME
// // =====================================================

// const sanitizeTripName = (name) => {
//   return (
//     String(name || "trip")
//       .trim()
//       .replace(/[^a-zA-Z0-9_-]/g, "_")
//       .replace(/_+/g, "_")
//       .replace(/^_+|_+$/g, "") || "trip"
//   );
// };

// // =====================================================
// // GET TRIP DATE
// // =====================================================

// const getTripDate = (trip) => {
//   if (!trip?.startDate) {
//     throw new Error(
//       "Trip startDate is required to create Cloudinary folders."
//     );
//   }

//   const date = new Date(trip.startDate);

//   if (Number.isNaN(date.getTime())) {
//     throw new Error(`Invalid trip startDate: ${trip.startDate}`);
//   }

//   return date;
// };

// // =====================================================
// // TRIP YEAR
// // =====================================================

// const getTripYear = (trip) => {
//   return String(getTripDate(trip).getFullYear());
// };

// // =====================================================
// // TRIP MONTH
// // =====================================================

// const getTripMonth = (trip) => {
//   return String(getTripDate(trip).getMonth() + 1).padStart(2, "0");
// };

// // =====================================================
// // TRIP FOLDER NAME
// // =====================================================

// const getTripFolderName = (trip) => {
//   if (!trip?._id) {
//     throw new Error("Trip ID is required to create Cloudinary folders.");
//   }

//   return `${sanitizeTripName(trip.name)}_${trip._id}`;
// };

// // =====================================================
// // GET CLOUDINARY TRIP ROOT FOLDER
// // =====================================================

// const getTripCloudinaryRoot = (trip) => {
//   return [
//     "trips",
//     getTripYear(trip),
//     getTripMonth(trip),
//     getTripFolderName(trip),
//   ].join("/");
// };

// // =====================================================
// // GET CLOUDINARY CATEGORY FOLDER
// // =====================================================

// const getTripCloudinaryFolder = (trip, category) => {
//   if (!TRIP_UPLOAD_CATEGORIES.includes(category)) {
//     throw new Error(`Invalid upload category: ${category}`);
//   }

//   return `${getTripCloudinaryRoot(trip)}/${category}`;
// };

// // =====================================================
// // EXPORT
// // =====================================================

// module.exports = {
//   TRIP_UPLOAD_CATEGORIES,

//   sanitizeTripName,

//   getTripDate,
//   getTripYear,
//   getTripMonth,

//   getTripFolderName,
//   getTripCloudinaryRoot,
//   getTripCloudinaryFolder,
// };
