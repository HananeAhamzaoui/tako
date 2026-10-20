
const TRIP_UPLOAD_CATEGORIES = [
  "passports",
  "visas",
  "tickets",
  "receipts",
  "programs",
];

const sanitizeTripName = (name) =>
  String(name || "trip")
    .trim()
    .replace(/[<>:"/\\|?*]/g, "")
    .replace(/\s+/g, "_")
    .replace(/_+/g, "_")
    .replace(/^_+|_+$/g, "") || "trip";

const getTripDate = (trip) => {
  if (!trip?.startDate) {
    throw new Error("Trip start date is required for Cloudinary folders");
  }

  const date = new Date(trip.startDate);

  if (Number.isNaN(date.getTime())) {
    throw new Error("Trip start date is invalid");
  }

  return date;
};

const getTripYear = (trip) =>
  String(getTripDate(trip).getFullYear());

const getTripMonth = (trip) =>
  String(getTripDate(trip).getMonth() + 1).padStart(2, "0");

const getTripFolderName = (trip) => {
  if (!trip?._id) {
    throw new Error("Trip ID is required for Cloudinary folders");
  }

  return `${sanitizeTripName(trip.name)}_${trip._id}`;
};

const getTripCloudinaryRoot = (trip) =>
  `trips/${getTripYear(trip)}/${getTripMonth(trip)}/${getTripFolderName(trip)}`;

const getTripCloudinaryFolder = (trip, category) => {
  if (!TRIP_UPLOAD_CATEGORIES.includes(category)) {
    throw new Error(`Invalid trip upload category: ${category}`);
  }

  return `${getTripCloudinaryRoot(trip)}/${category}`;
};

module.exports = {
  TRIP_UPLOAD_CATEGORIES,
  sanitizeTripName,
  getTripDate,
  getTripYear,
  getTripMonth,
  getTripFolderName,
  getTripCloudinaryRoot,
  getTripCloudinaryFolder,
};
