const fs = require("fs");
const path = require("path");

const uploadsDir = path.join(__dirname, "..", "uploads");

// =====================================================
// SANITIZE TRIP NAME
// =====================================================

const sanitizeTripName = (name) => {
  return String(name || "trip")
    .trim()
    // Replace anything that is not a safe folder-name character with _
    .replace(/[^a-zA-Z0-9_-]/g, "_")
    // Collapse multiple underscores
    .replace(/_+/g, "_")
    // Remove underscores from the beginning/end
    .replace(/^_+|_+$/g, "")
    // Prevent empty name
    || "trip";
};

// =====================================================
// GET TRIP DATE
// =====================================================

const getTripDate = (trip) => {
  if (!trip?.startDate) {
    throw new Error("Trip startDate is required to create trip folders.");
  }

  const date = new Date(trip.startDate);

  if (Number.isNaN(date.getTime())) {
    throw new Error(`Invalid trip startDate: ${trip.startDate}`);
  }

  return date;
};

// =====================================================
// TRIP YEAR
// =====================================================

const getTripYear = (trip) => {
  const date = getTripDate(trip);

  return String(date.getFullYear());
};

// =====================================================
// TRIP MONTH
// =====================================================

const getTripMonth = (trip) => {
  const date = getTripDate(trip);

  return String(date.getMonth() + 1).padStart(2, "0");
};

// =====================================================
// TRIP FOLDER NAME
// =====================================================

const getTripFolderName = (trip) => {
  return `${sanitizeTripName(trip.name)}_${trip._id}`;
};

// =====================================================
// TRIP FOLDER PATH
// =====================================================

const getTripFolderPath = (trip) => {
  const year = getTripYear(trip);
  const month = getTripMonth(trip);

  return path.join(
    uploadsDir,
    year,
    month,
    getTripFolderName(trip)
  );
};

// =====================================================
// CREATE YEAR + MONTH FOLDERS
// =====================================================

const createYearMonthFolders = (trip) => {
  const year = getTripYear(trip);
  const month = getTripMonth(trip);

  const monthFolder = path.join(
    uploadsDir,
    year,
    month
  );

  fs.mkdirSync(monthFolder, {
    recursive: true,
  });

  return monthFolder;
};

// =====================================================
// CREATE TRIP FOLDERS
// =====================================================

const createTripFolders = (trip) => {
  // First create:
  //
  // uploads/
  //   YEAR/
  //     MONTH/
  //
  createYearMonthFolders(trip);

  // Then create:
  //
  // uploads/
  //   YEAR/
  //     MONTH/
  //       TRIP/
  //
  const tripFolder = getTripFolderPath(trip);

  const folders = [
    path.join(tripFolder, "passports"),
    path.join(tripFolder, "visas"),
    path.join(tripFolder, "tickets"),
    path.join(tripFolder, "receipts"),
    path.join(tripFolder, "programs"),
  ];

  for (const folder of folders) {
    fs.mkdirSync(folder, {
      recursive: true,
    });
  }

  return tripFolder;
};

// =====================================================
// EXPORT
// =====================================================

module.exports = {
  uploadsDir,

  sanitizeTripName,

  getTripDate,
  getTripYear,
  getTripMonth,

  getTripFolderName,
  getTripFolderPath,

  createYearMonthFolders,
  createTripFolders,
};