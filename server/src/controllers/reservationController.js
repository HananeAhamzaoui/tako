
const mongoose = require("mongoose");

const Reservation = require("../models/Reservation");
const Hotel = require("../models/Hotel");
const Trip = require("../models/Trip");
const TripHotel = require("../models/TripHotel");
const Customer = require("../models/Customer");

// =====================================================
// RESERVATION AUDITS
// =====================================================

const {
  auditReservationCreated,
  auditReservationUpdated,
  auditReservationDeleted,
  auditCustomerAssignedToReservation,
  auditCustomerRemovedFromReservation,
} = require("../audits");

// =====================================================
// CUSTOMER CONTROLLER
// =====================================================

const customerController = require("./customerController");

// =====================================================
// HELPERS
// =====================================================

const isValidObjectId = (id) => {
  return id && mongoose.Types.ObjectId.isValid(id);
};

const isHotelAttachedToTrip = async (tripId, hotelId) => {
  const relation = await TripHotel.findOne({
    tripId,
    hotelId,
  }).lean();

  return !!relation;
};

// =====================================================
// RESERVATION AUDIT HELPERS
// =====================================================

const getReservationAuditContext = async (
  reservation,
  trip = null,
) => {
  if (!reservation) {
    return {
      reservationNumber: "",
      tripName: "",
    };
  }

  try {
    const reservationNumber = String(
      reservation.number ?? "",
    ).trim();

    let resolvedTrip = trip;

    if (!resolvedTrip) {
      const tripId =
        reservation.tripId?._id ||
        reservation.tripId;

      if (tripId) {
        resolvedTrip = await Trip.findById(tripId).lean();
      }
    }

    const tripName =
      resolvedTrip?.name ||
      resolvedTrip?.title ||
      "";

    return {
      reservationNumber,
      tripName,
      trip: resolvedTrip,
    };
  } catch (error) {
    return {
      reservationNumber: "",
      tripName: "",
    };
  }
};

// =====================================================
// CUSTOMER RESERVATION AUDIT CONTEXT
// =====================================================

const getCustomerReservationAuditContext = async (reservation) => {
  const tripId = reservation.tripId?._id || reservation.tripId;
  const hotelId = reservation.hotelId?._id || reservation.hotelId;

  const [trip, hotel] = await Promise.all([
    tripId ? Trip.findById(tripId).lean() : null,
    hotelId ? Hotel.findById(hotelId).lean() : null,
  ]);

  return {
    reservationNumber: String(reservation.number ?? "").trim(),
    tripName: trip?.name || trip?.title || "",
    hotelName: hotel?.name || "",
  };
};

// =====================================================
// SAFE RESERVATION AUDIT
// =====================================================

const safeReservationAudit = async (label, callback) => {
  try {
    const result = await callback();

    return result;
  } catch (error) {
    // Audit failures must not break reservation operations.
    return null;
  }
};

// =====================================================
// GET ALL RESERVATIONS
// =====================================================

exports.getReservations = async (req, res) => {
  try {
    const reservations = await Reservation.find()
      .populate("tripId")
      .populate("hotelId")
      .sort({
        createdAt: -1,
      })
      .lean();

    res.json(reservations);
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

// =====================================================
// GET ONE RESERVATION
// =====================================================

exports.getReservation = async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidObjectId(id)) {
      return res.status(400).json({
        message: "معرف الحجز غير صالح",
      });
    }

    const reservation = await Reservation.findById(id)
      .populate("tripId")
      .populate("hotelId")
      .lean();

    if (!reservation) {
      return res.status(404).json({
        message: "الحجز غير موجود",
      });
    }

    // -------------------------------------------------
    // GET CUSTOMERS ASSIGNED TO THIS RESERVATION
    // -------------------------------------------------

    const customers = await Customer.find({
      reservationId: reservation._id,
    })
      .select(
        "_id accountId programId programPrice agreedPrice arFirstName arLastName frFirstName frLastName note confirmed tripId roomId reservationId visaRequired ticketRequired passportId visaId ticketId createdBy",
      )
      .lean();

    const occupancy = customers.length;

    res.json({
      ...reservation,
      customers,
      occupancy,
      remaining: Math.max(reservation.capacity - occupancy, 0),
    });
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

// =====================================================
// GET RESERVATIONS BY TRIP
// =====================================================

exports.getReservationsByTrip = async (req, res) => {
  try {
    const { tripId } = req.params;

    // -------------------------------------------------
    // VALIDATE TRIP ID
    // -------------------------------------------------

    if (!isValidObjectId(tripId)) {
      return res.status(400).json({
        message: "معرف الرحلة غير صالح",
      });
    }

    // -------------------------------------------------
    // CHECK TRIP
    // -------------------------------------------------

    const trip = await Trip.findById(tripId).lean();

    if (!trip) {
      return res.status(404).json({
        message: "الرحلة غير موجودة",
      });
    }

    // -------------------------------------------------
    // GET RESERVATIONS
    // -------------------------------------------------

    const reservations = await Reservation.find({
      tripId,
    })
      .populate("hotelId")
      .sort({
        hotelId: 1,
        number: 1,
      })
      .lean();

    // -------------------------------------------------
    // GET RESERVATION IDS
    // -------------------------------------------------

    const reservationIds = reservations.map(
      (reservation) => reservation._id,
    );

    // -------------------------------------------------
    // GET CUSTOMERS ASSIGNED TO RESERVATIONS
    // -------------------------------------------------

    const customers =
      reservationIds.length > 0
        ? await Customer.find({
          reservationId: {
            $in: reservationIds,
          },
        })
          .select(
            "_id accountId programId programPrice agreedPrice arFirstName arLastName frFirstName frLastName note confirmed tripId roomId reservationId visaRequired ticketRequired passportId visaId ticketId createdBy",
          )
          .lean()
        : [];

    // -------------------------------------------------
    // GROUP CUSTOMERS BY RESERVATION
    // -------------------------------------------------

    const customersByReservation = {};

    for (const customer of customers) {
      const reservationId = customer.reservationId?.toString();

      if (!reservationId) {
        continue;
      }

      if (!customersByReservation[reservationId]) {
        customersByReservation[reservationId] = [];
      }

      customersByReservation[reservationId].push(customer);
    }

    // -------------------------------------------------
    // BUILD RESPONSE
    // -------------------------------------------------

    const result = reservations.map((reservation) => {
      const reservationCustomers =
        customersByReservation[reservation._id.toString()] || [];

      const occupancy = reservationCustomers.length;

      return {
        _id: reservation._id,
        tripId: reservation.tripId,
        hotel: reservation.hotelId,
        room: {
          number: reservation.number,
          type: reservation.type,
          capacity: reservation.capacity,
          note: reservation.note,
        },
        customers: reservationCustomers,
        occupancy,
        remaining: Math.max(
          reservation.capacity - occupancy,
          0,
        ),
      };
    });

    res.json(result);
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

// =====================================================
// GET ALL CUSTOMERS OF A TRIP
// =====================================================

exports.getCustomersForTrip = async (req, res) => {
  return customerController.getCustomersForTrip(req, res);
};

// =====================================================
// CREATE RESERVATION
// =====================================================

exports.createReservation = async (req, res) => {
  try {
    const {
      tripId,
      hotelId,
      number,
      type,
      capacity,
      note,
    } = req.body;

    // -------------------------------------------------
    // VALIDATE TRIP
    // -------------------------------------------------

    if (!isValidObjectId(tripId)) {
      return res.status(400).json({
        message: "معرف الرحلة غير صالح",
      });
    }

    const trip = await Trip.findById(tripId).lean();

    if (!trip) {
      return res.status(404).json({
        message: "الرحلة غير موجودة",
      });
    }

    // -------------------------------------------------
    // VALIDATE HOTEL
    // -------------------------------------------------

    if (!isValidObjectId(hotelId)) {
      return res.status(400).json({
        message: "معرف الفندق غير صالح",
      });
    }

    const hotel = await Hotel.findById(hotelId).lean();

    if (!hotel) {
      return res.status(404).json({
        message: "الفندق غير موجود",
      });
    }

    // -------------------------------------------------
    // CHECK HOTEL ATTACHED TO TRIP
    // -------------------------------------------------

    const hotelAttached = await isHotelAttachedToTrip(
      tripId,
      hotelId,
    );

    if (!hotelAttached) {
      return res.status(400).json({
        message: "هذا الفندق غير مرتبط بهذه الرحلة",
      });
    }

    // -------------------------------------------------
    // VALIDATE ROOM NUMBER
    // -------------------------------------------------

    const parsedNumber = String(number || "").trim();

    if (!parsedNumber) {
      return res.status(400).json({
        message: "رقم الغرفة غير صالح",
      });
    }

    // -------------------------------------------------
    // VALIDATE TYPE
    // -------------------------------------------------

    const allowedTypes = ["عائلة", "رجال", "نساء"];

    if (!allowedTypes.includes(type)) {
      return res.status(400).json({
        message: "نوع الغرفة غير صالح",
      });
    }

    // -------------------------------------------------
    // VALIDATE CAPACITY
    // -------------------------------------------------

    const parsedCapacity = Number(capacity);

    if (
      !Number.isInteger(parsedCapacity) ||
      parsedCapacity < 1 ||
      parsedCapacity > 5
    ) {
      return res.status(400).json({
        message: "سعة الغرفة يجب أن تكون بين 1 و 5",
      });
    }

    // -------------------------------------------------
    // CHECK DUPLICATE ROOM NUMBER
    // -------------------------------------------------

    const existingReservation = await Reservation.findOne({
      tripId,
      hotelId,
      number: parsedNumber,
    }).lean();

    if (existingReservation) {
      return res.status(409).json({
        message:
          "رقم الغرفة هذا مستخدم بالفعل في هذا الفندق ضمن هذه الرحلة",
      });
    }

    // -------------------------------------------------
    // CREATE RESERVATION
    // -------------------------------------------------

    const reservation = await Reservation.create({
      tripId,
      hotelId,
      number: parsedNumber,
      type,
      capacity: parsedCapacity,
      note: note?.trim() || "",
    });

    // -------------------------------------------------
    // RESPONSE
    // -------------------------------------------------

    const populatedReservation = await Reservation.findById(
      reservation._id,
    )
      .populate("tripId")
      .populate("hotelId")
      .lean();

    // -------------------------------------------------
    // AUDIT RESERVATION CREATED
    // -------------------------------------------------

    const auditContext = await getReservationAuditContext(
      reservation,
      trip,
    );

    await safeReservationAudit(
      "AUDIT RESERVATION CREATED",
      () =>
        auditReservationCreated({
          reservation,
          userId: req.user?.id,
          context: auditContext,
        }),
    );

    res.status(201).json(populatedReservation);
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message:
          "رقم الغرفة هذا مستخدم بالفعل في هذا الفندق ضمن هذه الرحلة",
      });
    }

    res.status(500).json({
      message: error.message,
    });
  }
};

// =====================================================
// UPDATE RESERVATION
// =====================================================

exports.updateReservation = async (req, res) => {
  try {
    const { id } = req.params;

    const {
      tripId,
      hotelId,
      number,
      type,
      capacity,
      note,
    } = req.body;

    // -------------------------------------------------
    // VALIDATE RESERVATION ID
    // -------------------------------------------------

    if (!isValidObjectId(id)) {
      return res.status(400).json({
        message: "معرف الحجز غير صالح",
      });
    }

    const reservation = await Reservation.findById(id);

    if (!reservation) {
      return res.status(404).json({
        message: "الحجز غير موجود",
      });
    }

    // -------------------------------------------------
    // OLD DATA FOR AUDIT
    // -------------------------------------------------

    const oldRecord = reservation.toObject();

    // -------------------------------------------------
    // VALIDATE TRIP
    // -------------------------------------------------

    if (!isValidObjectId(tripId)) {
      return res.status(400).json({
        message: "معرف الرحلة غير صالح",
      });
    }

    const trip = await Trip.findById(tripId).lean();

    if (!trip) {
      return res.status(404).json({
        message: "الرحلة غير موجودة",
      });
    }

    // -------------------------------------------------
    // VALIDATE HOTEL
    // -------------------------------------------------

    if (!isValidObjectId(hotelId)) {
      return res.status(400).json({
        message: "معرف الفندق غير صالح",
      });
    }

    const hotel = await Hotel.findById(hotelId).lean();

    if (!hotel) {
      return res.status(404).json({
        message: "الفندق غير موجود",
      });
    }

    // -------------------------------------------------
    // CHECK HOTEL ATTACHED TO TRIP
    // -------------------------------------------------

    const hotelAttached = await isHotelAttachedToTrip(
      tripId,
      hotelId,
    );

    if (!hotelAttached) {
      return res.status(400).json({
        message: "هذا الفندق غير مرتبط بهذه الرحلة",
      });
    }

    // -------------------------------------------------
    // VALIDATE NUMBER
    // -------------------------------------------------

    const parsedNumber = String(number || "").trim();

    if (!parsedNumber) {
      return res.status(400).json({
        message: "رقم الغرفة غير صالح",
      });
    }

    // -------------------------------------------------
    // VALIDATE TYPE
    // -------------------------------------------------

    const allowedTypes = ["عائلة", "رجال", "نساء"];

    if (!allowedTypes.includes(type)) {
      return res.status(400).json({
        message: "نوع الغرفة غير صالح",
      });
    }

    // -------------------------------------------------
    // VALIDATE CAPACITY
    // -------------------------------------------------

    const parsedCapacity = Number(capacity);

    if (
      !Number.isInteger(parsedCapacity) ||
      parsedCapacity < 1 ||
      parsedCapacity > 5
    ) {
      return res.status(400).json({
        message: "سعة الغرفة يجب أن تكون بين 1 و 5",
      });
    }

    // -------------------------------------------------
    // CHECK DUPLICATE
    // -------------------------------------------------

    const duplicate = await Reservation.findOne({
      _id: {
        $ne: reservation._id,
      },

      tripId,

      hotelId,

      number: parsedNumber,
    }).lean();

    if (duplicate) {
      return res.status(409).json({
        message:
          "رقم الغرفة هذا مستخدم بالفعل في هذا الفندق ضمن هذه الرحلة",
      });
    }

    // -------------------------------------------------
    // UPDATE
    // -------------------------------------------------

    reservation.tripId = tripId;
    reservation.hotelId = hotelId;
    reservation.number = parsedNumber;
    reservation.type = type;
    reservation.capacity = parsedCapacity;
    reservation.note = note?.trim() || "";
    await reservation.save();

    // -------------------------------------------------
    // RESPONSE
    // -------------------------------------------------

    const populatedReservation = await Reservation.findById(
      reservation._id,
    )
      .populate("tripId")
      .populate("hotelId")
      .lean();

    // -------------------------------------------------
    // AUDIT RESERVATION UPDATED
    // -------------------------------------------------

    const auditContext = await getReservationAuditContext(
      reservation,
      trip,
    );

    await safeReservationAudit(
      "AUDIT RESERVATION UPDATED",
      () =>
        auditReservationUpdated({
          oldRecord,
          newRecord: reservation,
          userId: req.user?.id,
          context: auditContext,
        }),
    );

    res.json(populatedReservation);
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message:
          "رقم الغرفة هذا مستخدم بالفعل في هذا الفندق ضمن هذه الرحلة",
      });
    }

    res.status(500).json({
      message: error.message,
    });
  }
};

// =====================================================
// DELETE RESERVATION
// =====================================================

exports.deleteReservation = async (req, res) => {
  try {
    const { id } = req.params;

    // -------------------------------------------------
    // VALIDATE ID
    // -------------------------------------------------

    if (!isValidObjectId(id)) {
      return res.status(400).json({
        message: "معرف الحجز غير صالح",
      });
    }

    // -------------------------------------------------
    // GET RESERVATION
    // -------------------------------------------------

    const reservation = await Reservation.findById(id)
      .populate("hotelId")
      .lean();

    if (!reservation) {
      return res.status(404).json({
        message: "الحجز غير موجود",
      });
    }

    // -------------------------------------------------
    // CHECK CUSTOMERS
    // -------------------------------------------------

    const customerCount = await Customer.countDocuments({
      reservationId: reservation._id,
    });

    if (customerCount > 0) {
      return res.status(400).json({
        message: "لا يمكن حذف هذا الحجز لأنه يحتوي على معتمرين",
      });
    }

    // -------------------------------------------------
    // GET AUDIT CONTEXT BEFORE DELETION
    // -------------------------------------------------

    const auditContext = await getReservationAuditContext(
      reservation,
    );

    // -------------------------------------------------
    // DELETE
    // -------------------------------------------------

    await Reservation.findByIdAndDelete(id);

    // -------------------------------------------------
    // AUDIT RESERVATION DELETED
    // -------------------------------------------------

    await safeReservationAudit(
      "AUDIT RESERVATION DELETED",
      () =>
        auditReservationDeleted({
          reservation,
          userId: req.user?.id,
          context: auditContext,
        }),
    );

    // -------------------------------------------------
    // RESPONSE
    // -------------------------------------------------

    res.json({
      message: "تم حذف الحجز بنجاح",
    });
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

// =====================================================
// ADD CUSTOMER TO RESERVATION
// =====================================================

exports.assignCustomerToReservation = async (req, res) => {
  try {
    const { reservationId } = req.params;
    const { customerId } = req.body;

    // -------------------------------------------------
    // VALIDATE IDS
    // -------------------------------------------------

    if (!isValidObjectId(reservationId)) {
      return res.status(400).json({
        message: "معرف الحجز غير صالح",
      });
    }

    if (!isValidObjectId(customerId)) {
      return res.status(400).json({
        message: "معرف المعتمر غير صالح",
      });
    }

    // -------------------------------------------------
    // GET RESERVATION
    // -------------------------------------------------

    const reservation =
      await Reservation.findById(reservationId).populate("hotelId");

    if (!reservation) {
      return res.status(404).json({
        message: "الحجز غير موجود",
      });
    }

    // -------------------------------------------------
    // GET CUSTOMER
    // -------------------------------------------------

    const customer = await Customer.findById(customerId);

    if (!customer) {
      return res.status(404).json({
        message: "المعتمر غير موجود",
      });
    }

    // -------------------------------------------------
    // SAME TRIP
    // -------------------------------------------------

    if (
      customer.tripId?.toString() !==
      reservation.tripId.toString()
    ) {
      return res.status(400).json({
        message: "هذا المعتمر لا ينتمي إلى نفس الرحلة",
      });
    }

    // -------------------------------------------------
    // ALREADY IN THIS RESERVATION
    // -------------------------------------------------

    if (
      customer.reservationId &&
      customer.reservationId.toString() ===
      reservation._id.toString()
    ) {
      return res.status(400).json({
        message: "هذا المعتمر موجود بالفعل في هذا الحجز",
      });
    }

    // -------------------------------------------------
    // ALREADY IN ANOTHER RESERVATION
    // -------------------------------------------------

    if (customer.reservationId) {
      const currentReservation = await Reservation.findById(
        customer.reservationId,
      )
        .populate("hotelId")
        .lean();

      return res.status(409).json({
        message: "هذا المعتمر موجود بالفعل في حجز آخر",

        currentReservation: currentReservation
          ? {
            _id: currentReservation._id,
            number: currentReservation.number,
            type: currentReservation.type,
            hotel: currentReservation.hotelId,
          }
          : null,
      });
    }

    const oldCustomer = customer.toObject();

    customer.reservationId = reservation._id;

    await customer.save();

    // -------------------------------------------------
    // AUDIT CUSTOMER ASSIGNED TO RESERVATION
    // -------------------------------------------------

    await safeReservationAudit(
      "AUDIT CUSTOMER ASSIGNED TO RESERVATION",
      async () => {
        const context = await getCustomerReservationAuditContext(reservation);
        return auditCustomerAssignedToReservation({
          oldCustomer,
          newCustomer: customer,
          reservation,
          userId: req.user?.id,
          context,
        });
      },
    );

    // -------------------------------------------------
    // RESPONSE
    // -------------------------------------------------

    const updatedCustomer = await Customer.findById(customer._id)
      .select(
        "_id accountId programId programPrice agreedPrice arFirstName arLastName frFirstName frLastName note confirmed tripId roomId reservationId visaRequired ticketRequired passportId visaId ticketId createdBy",
      )
      .lean();

    return res.json({
      message: "تمت إضافة المعتمر إلى الحجز بنجاح",

      customer: updatedCustomer,
    });
  } catch (error) {
    return res.status(500).json({
      message: error.message,
    });
  }
};

// =====================================================
// REMOVE CUSTOMER FROM RESERVATION
// =====================================================

exports.removeCustomerFromReservation = async (req, res) => {
  try {
    const { reservationId, customerId } = req.params;

    // -------------------------------------------------
    // VALIDATE IDS
    // -------------------------------------------------

    if (!isValidObjectId(reservationId)) {
      return res.status(400).json({
        message: "معرف الحجز غير صالح",
      });
    }

    if (!isValidObjectId(customerId)) {
      return res.status(400).json({
        message: "معرف المعتمر غير صالح",
      });
    }

    // -------------------------------------------------
    // GET RESERVATION
    // -------------------------------------------------

    const reservation =
      await Reservation.findById(reservationId).populate("hotelId");

    if (!reservation) {
      return res.status(404).json({
        message: "الحجز غير موجود",
      });
    }

    // -------------------------------------------------
    // GET CUSTOMER
    // -------------------------------------------------

    const customer = await Customer.findById(customerId);

    if (!customer) {
      return res.status(404).json({
        message: "المعتمر غير موجود",
      });
    }

    // -------------------------------------------------
    // CHECK ASSIGNMENT
    // -------------------------------------------------

    if (
      !customer.reservationId ||
      customer.reservationId.toString() !==
      reservation._id.toString()
    ) {
      return res.status(400).json({
        message: "هذا المعتمر غير موجود في هذا الحجز",
      });
    }

    // -------------------------------------------------
    // REMOVE
    // -------------------------------------------------

    const oldCustomer = customer.toObject();

    customer.reservationId = null;

    await customer.save();

    // -------------------------------------------------
    // AUDIT CUSTOMER REMOVED FROM RESERVATION
    // -------------------------------------------------

    await safeReservationAudit(
      "AUDIT CUSTOMER REMOVED FROM RESERVATION",
      async () => {
        const context = await getCustomerReservationAuditContext(reservation);
        return auditCustomerRemovedFromReservation({
          oldCustomer,
          newCustomer: customer,
          reservation,
          userId: req.user?.id,
          context,
        });
      },
    );

    // -------------------------------------------------
    // RESPONSE
    // -------------------------------------------------

    res.json({
      message: "تمت إزالة المعتمر من الحجز بنجاح",
    });
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};
