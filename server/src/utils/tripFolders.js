const fs = require("fs");
const path = require("path");

const uploadsDir = path.join(__dirname, "..", "uploads");

// =====================================================
// SANITIZE TRIP NAME
// =====================================================

const sanitizeTripName = (name) => {
  return String(name || "trip")
    .trim()
    .replace(/[<>:"/\\|?*\x00-\x1F]/g, "")
    .replace(/\s+/g, "_")
    .replace(/_+/g, "_")
    .slice(0, 100);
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
  return path.join(uploadsDir, getTripFolderName(trip));
};

// =====================================================
// CREATE TRIP FOLDERS
// =====================================================

const createTripFolders = (trip) => {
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
  getTripFolderName,
  getTripFolderPath,
  createTripFolders,
};
