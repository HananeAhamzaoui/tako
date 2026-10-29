const Trip = require("../models/Trip");
const Customer = require("../models/Customer");
const AuditLog = require("../models/AuditLog");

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
      customerCounts.map((item) => [
        String(item._id),
        item.count,
      ]),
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
      bookedSeats:
        typeof trip.bookedSeats === "number"
          ? trip.bookedSeats
          : 0,
      customerCount:
        customerCountMap.get(String(trip._id)) || 0,
    });

    const formattedTodayTrips = todayTrips.map(formatTrip);
    const formattedUpcomingTrips = upcomingTrips.map(formatTrip);

    // --------------------------------------------------------
    // AUDIT ACTIVITIES
    // Only the requested audit actions
    // --------------------------------------------------------

    const page = Math.max(
      1,
      parseInt(req.query.page, 10) || 1,
    );

    const limit = 10;
    const skip = (page - 1) * limit;

    const allowedAuditFilters = {
      $or: [
        // Create, delete, and move customers
        {
          entity: { $regex: /^customer$/i },
          action: {
            $in: ["CREATE", "DELETE", "MOVE"],
          },
        },

        // Upload or clear passports
        {
          entity: { $regex: /^passport$/i },
          action: {
            $in: ["UPLOAD", "CLEAR"],
          },
        },

        // Upload or clear visas
        {
          entity: { $regex: /^visa$/i },
          action: {
            $in: ["UPLOAD", "CLEAR"],
          },
        },

        // Upload or clear tickets
        {
          entity: { $regex: /^ticket$/i },
          action: {
            $in: ["UPLOAD", "CLEAR"],
          },
        },
      ],
    };

    const totalActivities = await AuditLog.countDocuments(
      allowedAuditFilters,
    );

    const auditRecords = await AuditLog.find(
      allowedAuditFilters,
    )
      .select(
        "entity action userId description createdAt",
      )
      .populate("userId", "name")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean();

    // Expose only the fields needed by the dashboard.
    // Old/new data and other audit details are not returned.
    const activities = auditRecords.map((audit) => ({
      _id: audit._id,
      entity: audit.entity,
      action: audit.action,
      userId: audit.userId
        ? {
          name: audit.userId.name || "",
        }
        : null,
      description: audit.description || "",
      createdAt: audit.createdAt || null,
    }));

    const totalPages = Math.ceil(
      totalActivities / limit,
    );

    // --------------------------------------------------------
    // RESPONSE
    // --------------------------------------------------------

    return res.status(200).json({
      success: true,
      todayTrips: formattedTodayTrips,
      upcomingTrips: formattedUpcomingTrips,
      activities,
      activityPagination: {
        page,
        limit,
        total: totalActivities,
        totalPages,
        hasNextPage: page < totalPages,
        hasPreviousPage: page > 1,
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to load dashboard",
      error:
        process.env.NODE_ENV === "development"
          ? error.message
          : undefined,
    });
  }
};

module.exports = {
  getDashboard,
};