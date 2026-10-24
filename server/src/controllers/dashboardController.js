const Trip = require("../models/Trip");
const Customer = require("../models/Customer");

// ============================================================
// GET DASHBOARD
// ============================================================

const getDashboard = async (req, res) => {
  try {
    // --------------------------------------------------------
    // DATE RANGE
    // --------------------------------------------------------

    const now = new Date();

    const startOfToday = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
      0,
      0,
      0,
      0,
    );

    const startOfTomorrow = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() + 1,
      0,
      0,
      0,
      0,
    );

    // --------------------------------------------------------
    // TODAY
    // --------------------------------------------------------

    const todayTrips = await Trip.find({
      startDate: {
        $gte: startOfToday,
        $lt: startOfTomorrow,
      },
    })
      .sort({ startDate: 1 })
      .lean();

    // --------------------------------------------------------
    // UPCOMING TRIPS
    // --------------------------------------------------------

    const upcomingTrips = await Trip.find({
      startDate: {
        $gte: startOfTomorrow,
      },
    })
      .sort({ startDate: 1 })
      .limit(5)
      .lean();

    // --------------------------------------------------------
    // CUSTOMER COUNTS
    // --------------------------------------------------------

    const tripIds = [
      ...todayTrips.map((trip) => trip._id),
      ...upcomingTrips.map((trip) => trip._id),
    ];

    let customerCounts = [];

    if (tripIds.length > 0) {
      customerCounts = await Customer.aggregate([
        {
          $match: {
            tripId: {
              $in: tripIds,
            },
          },
        },

        {
          $group: {
            _id: "$tripId",
            count: {
              $sum: 1,
            },
          },
        },
      ]);
    }

    const customerCountMap = new Map(
      customerCounts.map((item) => [String(item._id), item.count]),
    );

    // --------------------------------------------------------
    // FORMAT TRIPS
    // --------------------------------------------------------

    const formatTrip = (trip) => ({
      _id: trip._id,

      name: trip.name || "",

      startDate: trip.startDate || null,

      endDate: trip.endDate || null,

      airline: trip.airline || "",

      departureAirport: trip.departureAirport || "",

      arrivalAirport: trip.arrivalAirport || "",

      bookedSeats: typeof trip.bookedSeats === "number" ? trip.bookedSeats : 0,

      customerCount: customerCountMap.get(String(trip._id)) || 0,
    });

    const formattedTodayTrips = todayTrips.map(formatTrip);

    const formattedUpcomingTrips = upcomingTrips.map(formatTrip);

    // --------------------------------------------------------
    // RESPONSE
    // --------------------------------------------------------

    return res.status(200).json({
      success: true,

      todayTrips: formattedTodayTrips,

      upcomingTrips: formattedUpcomingTrips,

      activities: [],

      activityPagination: {
        page: 1,

        limit: 10,

        total: 0,

        totalPages: 0,

        hasNextPage: false,

        hasPreviousPage: false,
      },
    });
  } catch (error) {
    console.error("GET DASHBOARD ERROR:", error);

    return res.status(500).json({
      success: false,

      message: "Failed to load dashboard",

      error: process.env.NODE_ENV === "development" ? error.message : undefined,
    });
  }
};

module.exports = {
  getDashboard,
};