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

    // ========================================================
    // ACTIVITY PAGINATION
    // ========================================================

    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);

    const activityLimit = 10;

    const maxActivities = 100;

    const skip = (page - 1) * activityLimit;

    // --------------------------------------------------------
    // ACTIVITY FILTER
    // --------------------------------------------------------
    //
    // Customer:
    // CREATE = add customer
    // UPDATE = edit customer
    // DELETE = delete customer
    // MOVE   = move customer
    //
    // Documents:
    // UPLOAD = uploaded and approved document
    //
    // No Account / Trip / Room / Program activity.
    // No document CREATE / UPDATE / DELETE.
    //

    const activityFilter = {
      $or: [
        {
          entity: "Customer",

          action: {
            $in: ["CREATE", "UPDATE", "DELETE", "MOVE"],
          },
        },

        {
          entity: {
            $in: ["Passport", "Visa", "Ticket"],
          },

          action: "UPLOAD",
        },
      ],
    };

    // --------------------------------------------------------
    // COUNT ACTIVITIES
    // --------------------------------------------------------
    //
    // We only care about the first 100 activities.
    //

    const totalMatchingActivities =
      await AuditLog.countDocuments(activityFilter);

    const totalActivities = Math.min(totalMatchingActivities, maxActivities);

    const totalPages = Math.ceil(totalActivities / activityLimit);

    // --------------------------------------------------------
    // IF PAGE IS OUTSIDE THE 100-ACTIVITY RANGE
    // --------------------------------------------------------

    let activities = [];

    if (skip < maxActivities && skip < totalMatchingActivities) {
      const remainingActivities = maxActivities - skip;

      const currentLimit = Math.min(activityLimit, remainingActivities);

      activities = await AuditLog.find(activityFilter)
        .populate({
          path: "userId",
          select: "_id name username firstName lastName",
        })
        .sort({
          createdAt: -1,
        })
        .skip(skip)
        .limit(currentLimit)
        .lean();
    }

    // --------------------------------------------------------
    // CLEAN ACTIVITY RESPONSE
    // --------------------------------------------------------

    const formattedActivities = activities.map((activity) => ({
      _id: activity._id,

      action: activity.action,

      entity: activity.entity,

      description: activity.description || "",

      createdAt: activity.createdAt,

      userId: activity.userId
        ? {
            _id: activity.userId._id,

            name:
              activity.userId.name ||
              activity.userId.username ||
              [activity.userId.firstName, activity.userId.lastName]
                .filter(Boolean)
                .join(" ") ||
              "",
          }
        : null,
    }));

    // --------------------------------------------------------
    // RESPONSE
    // --------------------------------------------------------

    return res.status(200).json({
      success: true,

      todayTrips: formattedTodayTrips,

      upcomingTrips: formattedUpcomingTrips,

      activities: formattedActivities,

      activityPagination: {
        page,

        limit: activityLimit,

        total: totalActivities,

        totalPages,

        hasNextPage: page < totalPages,

        hasPreviousPage: page > 1,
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
