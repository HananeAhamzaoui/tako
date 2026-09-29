const mongoose = require("mongoose");

const Reservation = require("../models/Reservation");
const Hotel = require("../models/Hotel");
const Trip = require("../models/Trip");
const TripHotel = require("../models/TripHotel");
const Customer = require("../models/Customer");

const logAudit = require("../utils/auditLogger");

// =====================================================
// CUSTOMER CONTROLLER
// =====================================================
//
// We reuse the customer controller's trip query instead
// of duplicating Customer.find({ tripId }) here.
//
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
    console.error("GET RESERVATIONS ERROR:", error);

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
    console.error("GET RESERVATION ERROR:", error);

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

    const reservationIds = reservations.map((reservation) => reservation._id);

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

        remaining: Math.max(reservation.capacity - occupancy, 0),
      };
    });

    res.json(result);
  } catch (error) {
    console.error("GET RESERVATIONS BY TRIP ERROR:", error);

    res.status(500).json({
      message: error.message,
    });
  }
};

// =====================================================
// GET ALL CUSTOMERS OF A TRIP
// =====================================================
//
// IMPORTANT:
//
// The actual customer query lives in customerController.
//
// This endpoint simply delegates to it.
//
// No hotel query.
// No room query.
// No reservation query.
//
// It returns every customer where:
//
// customer.tripId === selected tripId
//
// =====================================================

exports.getCustomersForTrip = async (req, res) => {
  return customerController.getCustomersForTrip(req, res);
};

// =====================================================
// CREATE RESERVATION
// =====================================================

exports.createReservation = async (req, res) => {
  try {
    const { tripId, hotelId, number, type, capacity, note } = req.body;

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

    const hotelAttached = await isHotelAttachedToTrip(tripId, hotelId);

    if (!hotelAttached) {
      return res.status(400).json({
        message: "هذا الفندق غير مرتبط بهذه الرحلة",
      });
    }

    // -------------------------------------------------
    // VALIDATE ROOM NUMBER
    // -------------------------------------------------

    const parsedNumber = Number(number);

    if (!Number.isInteger(parsedNumber) || parsedNumber < 1) {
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
        message: "رقم الغرفة هذا مستخدم بالفعل في هذا الفندق ضمن هذه الرحلة",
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
    // AUDIT
    // -------------------------------------------------
console.log("AUTH USER:", req.user);
console.log("AUTH USER ID:", req.user?._id);
    await logAudit({
      userId: req.user.id,

      action: "CREATE",

      entity: "Reservation",

      entityId: reservation._id,

      description: `تم إنشاء الحجز رقم ${reservation.number} في فندق ${hotel.name}`,

      oldData: null,

      newData: reservation.toObject(),
    });

    // -------------------------------------------------
    // RESPONSE
    // -------------------------------------------------

    const populatedReservation = await Reservation.findById(reservation._id)
      .populate("tripId")
      .populate("hotelId")
      .lean();

    res.status(201).json(populatedReservation);
  } catch (error) {
    console.error("CREATE RESERVATION ERROR:", error);

    if (error.code === 11000) {
      return res.status(409).json({
        message: "رقم الغرفة هذا مستخدم بالفعل في هذا الفندق ضمن هذه الرحلة",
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

    const { tripId, hotelId, number, type, capacity, note } = req.body;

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
    // OLD DATA
    // -------------------------------------------------

    const oldData = reservation.toObject();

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

    const hotelAttached = await isHotelAttachedToTrip(tripId, hotelId);

    if (!hotelAttached) {
      return res.status(400).json({
        message: "هذا الفندق غير مرتبط بهذه الرحلة",
      });
    }

    // -------------------------------------------------
    // VALIDATE NUMBER
    // -------------------------------------------------

    const parsedNumber = Number(number);

    if (!Number.isInteger(parsedNumber) || parsedNumber < 1) {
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
    // CHECK CURRENT CUSTOMERS
    // -------------------------------------------------

    const customerCount = await Customer.countDocuments({
      reservationId: reservation._id,
    });

    if (parsedCapacity < customerCount) {
      return res.status(400).json({
        message: `لا يمكن جعل سعة الغرفة ${parsedCapacity} لأن بها ${customerCount} مسافرين`,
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
        message: "رقم الغرفة هذا مستخدم بالفعل في هذا الفندق ضمن هذه الرحلة",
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
    // AUDIT
    // -------------------------------------------------

    await logAudit({
      userId: req.user.id,

      action: "UPDATE",

      entity: "Reservation",

      entityId: reservation._id,

      description: `تم تعديل الحجز رقم ${reservation.number} في فندق ${hotel.name}`,

      oldData,

      newData: reservation.toObject(),
    });

    // -------------------------------------------------
    // RESPONSE
    // -------------------------------------------------

    const populatedReservation = await Reservation.findById(reservation._id)
      .populate("tripId")
      .populate("hotelId")
      .lean();

    res.json(populatedReservation);
  } catch (error) {
    console.error("UPDATE RESERVATION ERROR:", error);

    if (error.code === 11000) {
      return res.status(409).json({
        message: "رقم الغرفة هذا مستخدم بالفعل في هذا الفندق ضمن هذه الرحلة",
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
        message: "لا يمكن حذف هذا الحجز لأنه يحتوي على مسافرين",
      });
    }

    // -------------------------------------------------
    // DELETE
    // -------------------------------------------------

    await Reservation.findByIdAndDelete(id);

    // -------------------------------------------------
    // AUDIT
    // -------------------------------------------------

    await logAudit({
      userId: req.user.id,

      action: "DELETE",

      entity: "Reservation",

      entityId: reservation._id,

      description: `تم حذف الحجز رقم ${reservation.number}`,

      oldData: reservation,

      newData: null,
    });

    // -------------------------------------------------
    // RESPONSE
    // -------------------------------------------------

    res.json({
      message: "تم حذف الحجز بنجاح",
    });
  } catch (error) {
    console.error("DELETE RESERVATION ERROR:", error);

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
        message: "معرف المسافر غير صالح",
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
        message: "المسافر غير موجود",
      });
    }

    // -------------------------------------------------
    // SAME TRIP
    // -------------------------------------------------

    if (customer.tripId?.toString() !== reservation.tripId.toString()) {
      return res.status(400).json({
        message: "هذا المسافر لا ينتمي إلى نفس الرحلة",
      });
    }

    // -------------------------------------------------
    // ALREADY IN THIS RESERVATION
    // -------------------------------------------------

    if (
      customer.reservationId &&
      customer.reservationId.toString() === reservation._id.toString()
    ) {
      return res.status(400).json({
        message: "هذا المسافر موجود بالفعل في هذا الحجز",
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
        message: "هذا المسافر موجود بالفعل في حجز آخر",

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

    customer.reservationId = reservation._id;

    await customer.save();

    // -------------------------------------------------
    // AUDIT
    // -------------------------------------------------

    await logAudit({
      userId: req.user.id,

      action: "UPDATE",

      entity: "Customer",

      entityId: customer._id,

      description: `تم إضافة المسافر إلى الحجز رقم ${
        reservation.number
      } في فندق ${reservation.hotelId?.name || ""}`,

      oldData: {
        reservationId: null,
      },

      newData: {
        reservationId: reservation._id,
      },
    });

    // -------------------------------------------------
    // RESPONSE
    // -------------------------------------------------

    const updatedCustomer = await Customer.findById(customer._id)
      .select(
        "_id accountId programId programPrice agreedPrice arFirstName arLastName frFirstName frLastName note confirmed tripId roomId reservationId visaRequired ticketRequired passportId visaId ticketId createdBy",
      )
      .lean();

    return res.json({
      message: "تمت إضافة المسافر إلى الحجز بنجاح",

      customer: updatedCustomer,
    });
  } catch (error) {
    console.error("ASSIGN CUSTOMER ERROR:", error);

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
        message: "معرف المسافر غير صالح",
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
        message: "المسافر غير موجود",
      });
    }

    // -------------------------------------------------
    // CHECK ASSIGNMENT
    // -------------------------------------------------

    if (
      !customer.reservationId ||
      customer.reservationId.toString() !== reservation._id.toString()
    ) {
      return res.status(400).json({
        message: "هذا المسافر غير موجود في هذا الحجز",
      });
    }

    // -------------------------------------------------
    // REMOVE
    // -------------------------------------------------
    //
    // IMPORTANT:
    //
    // Only reservationId is removed.
    //
    // roomId stays unchanged.
    //
    // -------------------------------------------------

    const oldReservationId = customer.reservationId;

    customer.reservationId = null;

    await customer.save();

    // -------------------------------------------------
    // AUDIT
    // -------------------------------------------------

    await logAudit({
      userId: req.user.id,

      action: "UPDATE",

      entity: "Customer",

      entityId: customer._id,

      description: `تم إزالة المسافر من الحجز رقم ${reservation.number} في فندق ${
        reservation.hotelId?.name || ""
      }`,

      oldData: {
        reservationId: oldReservationId,
      },

      newData: {
        reservationId: null,
      },
    });

    // -------------------------------------------------
    // RESPONSE
    // -------------------------------------------------

    res.json({
      message: "تمت إزالة المسافر من الحجز بنجاح",
    });
  } catch (error) {
    console.error("REMOVE CUSTOMER ERROR:", error);

    res.status(500).json({
      message: error.message,
    });
  }
};
