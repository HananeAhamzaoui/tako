const mongoose = require("mongoose");

const Customer = require("../models/Customer");
const Account = require("../models/Account");
const Program = require("../models/Program");

const Hotel = require("../models/Hotel");
const Room = require("../models/Room");

const Passport = require("../models/Passport");
const Visa = require("../models/Visa");
const Ticket = require("../models/Ticket");

const logAudit = require("../utils/auditLogger");

// =====================================================
// HELPERS
// =====================================================

const isValidObjectId = (id) => {
  return id && mongoose.Types.ObjectId.isValid(id);
};

const normalizePrice = (value) => {
  if (value === undefined || value === null || value === "") {
    return null;
  }

  const price = Number(value);

  if (!Number.isFinite(price) || price < 0) {
    return null;
  }

  return price;
};

const cleanString = (value) => {
  if (value === undefined || value === null) {
    return "";
  }

  return String(value).trim();
};

// =====================================================
// RECALCULATE ACCOUNT PRICES
// =====================================================

const recalculateAccountPrices = async (accountId) => {
  if (!accountId || !isValidObjectId(accountId)) {
    return {
      programPrice: 0,
      agreedPrice: 0,
    };
  }

  const customers = await Customer.find({
    accountId,
  }).select("programPrice agreedPrice");

  const programPrice = customers.reduce((total, customer) => {
    return total + Number(customer.programPrice || 0);
  }, 0);

  const agreedPrice = customers.reduce((total, customer) => {
    return total + Number(customer.agreedPrice || 0);
  }, 0);

  await Account.findByIdAndUpdate(
    accountId,
    {
      programPrice,
      agreedPrice,
    },
    {
      new: true,
      runValidators: true,
    },
  );

  return {
    programPrice,
    agreedPrice,
  };
};

// =====================================================
// ACCOUNT POPULATE CONFIG
// =====================================================

const accountPopulate = {
  path: "accountId",
  populate: [
    {
      path: "sourceId",
    },
    {
      path: "responsibleCustomerId",
    },
    {
      path: "tripId",
    },
  ],
};

// =====================================================
// POPULATE CUSTOMER
// =====================================================

const populateCustomer = async (customerId) => {
  return Customer.findById(customerId)
    .populate(accountPopulate)
    .populate("programId")
    .populate("tripId")
    .populate({
      path: "roomId",
      populate: {
        path: "hotelId",
      },
    })
    .populate("passportId")
    .populate("visaId")
    .populate("ticketId");
};

// =====================================================
// GET ALL CUSTOMERS
// =====================================================

exports.getCustomers = async (req, res) => {
  try {
    const customers = await Customer.find()
      .populate(accountPopulate)
      .populate("programId")
      .populate("tripId")
      .populate({
        path: "roomId",
        populate: {
          path: "hotelId",
        },
      })
      .populate("passportId")
      .populate("visaId")
      .populate("ticketId");

    res.json(customers);
  } catch (error) {
    console.error("GET CUSTOMERS ERROR:", error);

    res.status(500).json({
      message: error.message,
    });
  }
};

// =====================================================
// GET CUSTOMERS BY TRIP
// =====================================================

exports.getCustomersByTrip = async (req, res) => {
  try {
    const { tripId } = req.params;

    // ===================================================
    // VALIDATE TRIP ID
    // ===================================================

    if (!tripId || !isValidObjectId(tripId)) {
      return res.status(400).json({
        message: "Invalid trip ID",
      });
    }

    // ===================================================
    // GET ALL HOTELS
    // ===================================================

    const hotels = await Hotel.find()
      .sort({
        name: 1,
      })
      .lean();

    // ===================================================
    // GET ONLY ROOMS FOR THIS TRIP
    // ===================================================

    const rooms = await Room.find({
      tripId,
    })
      .sort({
        number: 1,
      })
      .lean();

    // ===================================================
    // GET CUSTOMERS FOR THIS TRIP
    // ===================================================

    const customers = await Customer.find({
      tripId,
    })
      .populate(accountPopulate)
      .populate("programId")
      .populate("tripId")
      .populate({
        path: "roomId",
        populate: {
          path: "hotelId",
        },
      })
      .populate("passportId")
      .populate("visaId")
      .populate("ticketId")
      .lean();

    // ===================================================
    // GROUP CUSTOMERS BY ROOM
    // ===================================================

    const customersByRoom = {};

    customers.forEach((customer) => {
      if (!customer.roomId) {
        return;
      }

      const roomId =
        customer.roomId?._id?.toString?.() || customer.roomId?.toString();

      if (!roomId) {
        return;
      }

      if (!customersByRoom[roomId]) {
        customersByRoom[roomId] = [];
      }

      customersByRoom[roomId].push(customer);
    });

    // ===================================================
    // BUILD RESULT
    // ===================================================

    const result = hotels
      .map((hotel) => {
        const hotelRooms = rooms
          .filter((room) => {
            return (
              room.hotelId && room.hotelId.toString() === hotel._id.toString()
            );
          })
          .map((room) => {
            const roomCustomers = customersByRoom[room._id.toString()] || [];

            return {
              _id: room._id,
              number: room.number,
              type: room.type,
              capacity: Number(room.capacity) || 0,
              note: room.note || "",

              // Keep room information available
              // for the frontend.
              hotelId: room.hotelId,
              tripId: room.tripId,

              customers: roomCustomers,
            };
          });

        // =================================================
        // SORT ROOMS
        // =================================================

        hotelRooms.sort((a, b) => {
          const difference = b.customers.length - a.customers.length;

          if (difference !== 0) {
            return difference;
          }

          return Number(a.number || 0) - Number(b.number || 0);
        });

        // =================================================
        // ALWAYS RETURN HOTEL
        // =================================================

        return {
          hotel: {
            _id: hotel._id,
            name: hotel.name,
            city: hotel.city,
            type: hotel.type,
            note: hotel.note || "",
          },

          rooms: hotelRooms,
        };
      })

      // ===================================================
      // SORT HOTELS
      // ===================================================

      .sort((a, b) => {
        const customersA = a.rooms.reduce(
          (total, room) => total + room.customers.length,
          0,
        );

        const customersB = b.rooms.reduce(
          (total, room) => total + room.customers.length,
          0,
        );

        return customersB - customersA;
      });

    // ===================================================
    // RESPONSE
    // ===================================================

    res.json(result);
  } catch (error) {
    console.error("GET CUSTOMERS BY TRIP ERROR:", error);

    res.status(500).json({
      message: error.message,
    });
  }
};

// =====================================================
// GET ONE CUSTOMER
// =====================================================

exports.getCustomer = async (req, res) => {
  try {
    const { id } = req.params;

    if (!id || !isValidObjectId(id)) {
      return res.status(400).json({
        message: "Invalid customer ID",
      });
    }

    const customer = await populateCustomer(id);

    if (!customer) {
      return res.status(404).json({
        message: "Customer not found",
      });
    }

    res.json(customer);
  } catch (error) {
    console.error("GET CUSTOMER ERROR:", error);

    res.status(500).json({
      message: error.message,
    });
  }
};

// =====================================================
// CREATE CUSTOMER
// =====================================================

exports.createCustomer = async (req, res) => {
  try {
    const {
      createAccount,
      account,
      accountId,

      arFirstName,
      arLastName,
      frFirstName,
      frLastName,

      note,

      tripId,
      roomId,

      programId,
      programPrice,
      agreedPrice,

      confirmed = false,

      passport,

      visaRequired = false,
      ticketRequired = false,
    } = req.body;

    // ===================================================
    // TRIP
    // ===================================================

    let finalTripId = null;

    if (tripId) {
      if (!isValidObjectId(tripId)) {
        return res.status(400).json({
          message: "Invalid trip ID",
        });
      }

      finalTripId = tripId;
    }

    // ===================================================
    // ROOM
    // ===================================================

    let finalRoomId = null;

    if (roomId) {
      if (!isValidObjectId(roomId)) {
        return res.status(400).json({
          message: "Invalid room ID",
        });
      }

      finalRoomId = roomId;

      const room = await Room.findById(roomId);

      if (!room) {
        return res.status(404).json({
          message: "Room not found",
        });
      }

      if (
        finalTripId &&
        room.tripId &&
        String(room.tripId) !== String(finalTripId)
      ) {
        return res.status(400).json({
          message: "This room does not belong to the selected trip.",
        });
      }
    }

    // ===================================================
    // PROGRAM
    // ===================================================

    let finalProgramId = null;
    let finalProgramPrice = null;
    let finalAgreedPrice = null;

    if (programId) {
      if (!isValidObjectId(programId)) {
        return res.status(400).json({
          message: "Invalid program ID",
        });
      }

      const program = await Program.findById(programId);

      if (!program) {
        return res.status(404).json({
          message: "Program not found",
        });
      }

      finalProgramId = program._id;

      const suppliedProgramPrice = normalizePrice(programPrice);

      const suppliedAgreedPrice = normalizePrice(agreedPrice);

      if (suppliedProgramPrice !== null) {
        finalProgramPrice = suppliedProgramPrice;
      } else if (
        program.price !== undefined &&
        program.price !== null &&
        program.price !== ""
      ) {
        const defaultPrice = Number(program.price);

        if (Number.isFinite(defaultPrice) && defaultPrice >= 0) {
          finalProgramPrice = defaultPrice;
        }
      }

      if (suppliedAgreedPrice !== null) {
        finalAgreedPrice = suppliedAgreedPrice;
      } else if (finalProgramPrice !== null) {
        finalAgreedPrice = finalProgramPrice;
      }
    } else {
      finalProgramPrice = normalizePrice(programPrice);

      finalAgreedPrice = normalizePrice(agreedPrice);
    }

    // ===================================================
    // ACCOUNT
    // ===================================================

    let finalAccountId = null;
    let newAccount = null;

    // ===================================================
    // CREATE ACCOUNT
    // ===================================================

    if (createAccount === true) {
      const accountData = {
        type:
          account?.type === "solo" || account?.type === "family"
            ? account.type
            : "family",

        tripId: finalTripId,

        responsibleCustomerId: account?.responsibleCustomerId || null,

        phone: cleanString(account?.phone),

        programPrice: 0,

        agreedPrice: 0,

        note: cleanString(account?.note),

        sourceId: account?.sourceId || null,
      };

      newAccount = await Account.create(accountData);

      finalAccountId = newAccount._id;
    }

    // ===================================================
    // EXISTING ACCOUNT
    // ===================================================

    if (!createAccount && accountId) {
      if (!isValidObjectId(accountId)) {
        return res.status(400).json({
          message: "Invalid account ID",
        });
      }

      const existingAccount = await Account.findById(accountId);

      if (!existingAccount) {
        return res.status(404).json({
          message: "Account not found",
        });
      }

      if (
        finalTripId &&
        existingAccount.tripId &&
        String(existingAccount.tripId) !== String(finalTripId)
      ) {
        return res.status(400).json({
          message: "Ce compte appartient à un autre voyage.",
        });
      }

      finalAccountId = existingAccount._id;
    }

    // ===================================================
    // CREATE CUSTOMER
    // ===================================================

    const customerData = {
      accountId: finalAccountId,

      programId: finalProgramId,

      programPrice: finalProgramPrice,

      agreedPrice: finalAgreedPrice,

      arFirstName: cleanString(arFirstName),

      arLastName: cleanString(arLastName),

      frFirstName: cleanString(frFirstName),

      frLastName: cleanString(frLastName),

      note: cleanString(note),

      confirmed: Boolean(confirmed),

      tripId: finalTripId,

      roomId: finalRoomId,

      visaRequired: Boolean(visaRequired),

      ticketRequired: Boolean(ticketRequired),

      passportId: null,

      visaId: null,

      ticketId: null,
    };

    const customer = await Customer.create(customerData);

    // ===================================================
    // RESPONSIBLE CUSTOMER
    // ===================================================

    if (finalAccountId) {
      const existingAccount = await Account.findById(finalAccountId);

      if (existingAccount && !existingAccount.responsibleCustomerId) {
        existingAccount.responsibleCustomerId = customer._id;

        await existingAccount.save();
      }
    }

    // ===================================================
    // PASSPORT
    // ===================================================

    const hasPassportData =
      passport &&
      (cleanString(passport.number) ||
        cleanString(passport.expiryDate) ||
        cleanString(passport.image) ||
        cleanString(passport.note));

    let newPassport = null;

    if (hasPassportData) {
      newPassport = await Passport.create({
        customerId: customer._id,

        number: cleanString(passport.number),

        expiryDate: cleanString(passport.expiryDate),

        image: cleanString(passport.image),

        note: cleanString(passport.note),
      });

      customer.passportId = newPassport._id;
    }

    // ===================================================
    // VISA
    // ===================================================

    let newVisa = null;

    if (Boolean(visaRequired)) {
      newVisa = await Visa.create({
        customerId: customer._id,

        passportId: newPassport ? newPassport._id : null,

        tripId: finalTripId,

        number: "",

        expiryDate: "",

        image: "",

        status: "pending",

        note: "",
      });

      customer.visaId = newVisa._id;
    }

    // ===================================================
    // TICKET
    // ===================================================

    let newTicket = null;

    if (Boolean(ticketRequired)) {
      newTicket = await Ticket.create({
        customerId: customer._id,

        tripId: finalTripId,

        image: "",

        status: "pending",
      });

      customer.ticketId = newTicket._id;
    }

    // ===================================================
    // SAVE DOCUMENT REFERENCES
    // ===================================================

    await customer.save();

    // ===================================================
    // ACCOUNT TOTALS
    // ===================================================

    let accountTotals = {
      programPrice: 0,
      agreedPrice: 0,
    };

    if (finalAccountId) {
      accountTotals = await recalculateAccountPrices(finalAccountId);
    }

    // ===================================================
    // POPULATED CUSTOMER
    // ===================================================

    const populatedCustomer = await populateCustomer(customer._id);

    // ===================================================
    // POPULATED ACCOUNT
    // ===================================================

    let populatedAccount = null;

    if (finalAccountId) {
      populatedAccount = await Account.findById(finalAccountId)
        .populate("responsibleCustomerId")
        .populate("sourceId")
        .populate("tripId");
    }

    // ===================================================
    // AUDIT LOG
    // ===================================================

    await logAudit({
      action: "CREATE",

      entity: "Customer",

      entityId: customer._id,

      userId: req.user.id,

      description: `Created customer ${cleanString(
        customer.frFirstName,
      )} ${cleanString(customer.frLastName)}`.trim(),

      oldData: null,

      newData: customer.toObject(),
    });

    // ===================================================
    // RESPONSE
    // ===================================================

    res.status(201).json({
      customer: populatedCustomer,

      account: populatedAccount,

      passport: newPassport,

      visa: newVisa,

      ticket: newTicket,

      accountTotals,
    });
  } catch (error) {
    console.error("CREATE CUSTOMER ERROR:", error);

    if (error.name === "ValidationError") {
      return res.status(400).json({
        message: "Validation failed",

        errors: Object.fromEntries(
          Object.entries(error.errors).map(([field, value]) => [
            field,
            value.message,
          ]),
        ),
      });
    }

    res.status(500).json({
      message: error.message || "Server error",
    });
  }
};

// =====================================================
// UPDATE CUSTOMER
// =====================================================

exports.updateCustomer = async (req, res) => {
  try {
    const customer = await Customer.findById(req.params.id);

    if (!customer) {
      return res.status(404).json({
        message: "Customer not found",
      });
    }

    // ===================================================
    // SAVE ORIGINAL DATA FOR AUDIT
    // ===================================================

    const oldData = customer.toObject();

    const oldAccountId = customer.accountId;

    // ===================================================
    // ACCOUNT
    // ===================================================

    if (req.body.accountId !== undefined) {
      if (req.body.accountId === null || req.body.accountId === "") {
        customer.accountId = null;
      } else {
        if (!isValidObjectId(req.body.accountId)) {
          return res.status(400).json({
            message: "Invalid account ID",
          });
        }

        const account = await Account.findById(req.body.accountId);

        if (!account) {
          return res.status(404).json({
            message: "Account not found",
          });
        }

        customer.accountId = account._id;
      }
    }

    // ===================================================
    // PROGRAM
    // ===================================================

    if (req.body.programId !== undefined) {
      if (req.body.programId === null || req.body.programId === "") {
        customer.programId = null;
      } else {
        if (!isValidObjectId(req.body.programId)) {
          return res.status(400).json({
            message: "Invalid program ID",
          });
        }

        const program = await Program.findById(req.body.programId);

        if (!program) {
          return res.status(404).json({
            message: "Program not found",
          });
        }

        customer.programId = program._id;

        if (req.body.programPrice === undefined) {
          if (
            program.price !== undefined &&
            program.price !== null &&
            program.price !== ""
          ) {
            const price = Number(program.price);

            customer.programPrice =
              Number.isFinite(price) && price >= 0 ? price : null;
          } else {
            customer.programPrice = null;
          }
        }

        if (
          req.body.agreedPrice === undefined &&
          customer.agreedPrice === null
        ) {
          customer.agreedPrice = customer.programPrice;
        }
      }
    }

    // ===================================================
    // PROGRAM PRICE
    // ===================================================

    if (req.body.programPrice !== undefined) {
      if (req.body.programPrice === null || req.body.programPrice === "") {
        customer.programPrice = null;
      } else {
        const price = normalizePrice(req.body.programPrice);

        if (price === null) {
          return res.status(400).json({
            message: "Invalid program price",
          });
        }

        customer.programPrice = price;
      }
    }

    // ===================================================
    // AGREED PRICE
    // ===================================================

    if (req.body.agreedPrice !== undefined) {
      if (req.body.agreedPrice === null || req.body.agreedPrice === "") {
        customer.agreedPrice = null;
      } else {
        const price = normalizePrice(req.body.agreedPrice);

        if (price === null) {
          return res.status(400).json({
            message: "Invalid agreed price",
          });
        }

        customer.agreedPrice = price;
      }
    }

    // ===================================================
    // TRIP
    // ===================================================

    if (req.body.tripId !== undefined) {
      if (req.body.tripId === null || req.body.tripId === "") {
        customer.tripId = null;
      } else {
        if (!isValidObjectId(req.body.tripId)) {
          return res.status(400).json({
            message: "Invalid trip ID",
          });
        }

        customer.tripId = req.body.tripId;

        if (customer.visaId) {
          await Visa.findByIdAndUpdate(
            customer.visaId,
            {
              tripId: req.body.tripId,
            },
            {
              runValidators: false,
            },
          );
        }

        if (customer.ticketId) {
          await Ticket.findByIdAndUpdate(
            customer.ticketId,
            {
              tripId: req.body.tripId,
            },
            {
              runValidators: false,
            },
          );
        }
      }
    }

    // ===================================================
    // ROOM
    // ===================================================

    if (req.body.roomId !== undefined) {
      if (req.body.roomId === null || req.body.roomId === "") {
        customer.roomId = null;
      } else {
        if (!isValidObjectId(req.body.roomId)) {
          return res.status(400).json({
            message: "Invalid room ID",
          });
        }

        const room = await Room.findById(req.body.roomId);

        if (!room) {
          return res.status(404).json({
            message: "Room not found",
          });
        }

        if (
          customer.tripId &&
          room.tripId &&
          String(room.tripId) !== String(customer.tripId)
        ) {
          return res.status(400).json({
            message: "This room does not belong to the selected trip.",
          });
        }

        customer.roomId = req.body.roomId;
      }
    }

    // ===================================================
    // DOCUMENT REQUIREMENTS
    // ===================================================

    if (req.body.visaRequired !== undefined) {
      customer.visaRequired = Boolean(req.body.visaRequired);

      if (customer.visaRequired === false && customer.visaId) {
        await Visa.findByIdAndDelete(customer.visaId);

        customer.visaId = null;
      }
    }

    if (req.body.ticketRequired !== undefined) {
      customer.ticketRequired = Boolean(req.body.ticketRequired);

      if (customer.ticketRequired === false && customer.ticketId) {
        await Ticket.findByIdAndDelete(customer.ticketId);

        customer.ticketId = null;
      }
    }

    // ===================================================
    // BASIC FIELDS
    // ===================================================

    const allowedFields = [
      "arFirstName",
      "arLastName",
      "frFirstName",
      "frLastName",
      "note",
      "confirmed",
    ];

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        customer[field] =
          typeof req.body[field] === "string"
            ? req.body[field].trim()
            : req.body[field];
      }
    });

    // ===================================================
    // PASSPORT REFERENCE
    // ===================================================

    if (req.body.passportId !== undefined) {
      if (req.body.passportId === null || req.body.passportId === "") {
        customer.passportId = null;
      } else {
        if (!isValidObjectId(req.body.passportId)) {
          return res.status(400).json({
            message: "Invalid passport ID",
          });
        }

        customer.passportId = req.body.passportId;
      }
    }

    // ===================================================
    // VISA REFERENCE
    // ===================================================

    if (req.body.visaId !== undefined) {
      if (req.body.visaId === null || req.body.visaId === "") {
        customer.visaId = null;
      } else {
        if (!isValidObjectId(req.body.visaId)) {
          return res.status(400).json({
            message: "Invalid visa ID",
          });
        }

        customer.visaId = req.body.visaId;
      }
    }

    // ===================================================
    // TICKET REFERENCE
    // ===================================================

    if (req.body.ticketId !== undefined) {
      if (req.body.ticketId === null || req.body.ticketId === "") {
        customer.ticketId = null;
      } else {
        if (!isValidObjectId(req.body.ticketId)) {
          return res.status(400).json({
            message: "Invalid ticket ID",
          });
        }

        customer.ticketId = req.body.ticketId;
      }
    }

    // ===================================================
    // SAVE
    // ===================================================

    await customer.save();

    // ===================================================
    // RECALCULATE OLD ACCOUNT
    // ===================================================

    if (
      oldAccountId &&
      String(oldAccountId) !== String(customer.accountId || "")
    ) {
      await recalculateAccountPrices(oldAccountId);
    }

    // ===================================================
    // RECALCULATE NEW ACCOUNT
    // ===================================================

    if (customer.accountId) {
      await recalculateAccountPrices(customer.accountId);
    }

    // ===================================================
    // NEW DATA FOR AUDIT
    // ===================================================

    const newData = customer.toObject();

    // ===================================================
    // AUDIT LOG
    // ===================================================

    await logAudit({
      action: "UPDATE",

      entity: "Customer",

      entityId: customer._id,

      userId: req.user.id,

      description: `Updated customer ${cleanString(
        customer.frFirstName,
      )} ${cleanString(customer.frLastName)}`.trim(),

      oldData,

      newData,
    });

    // ===================================================
    // RETURN
    // ===================================================

    const updatedCustomer = await populateCustomer(customer._id);

    res.json(updatedCustomer);
  } catch (error) {
    console.error("UPDATE CUSTOMER ERROR:", error);

    if (error.name === "ValidationError") {
      return res.status(400).json({
        message: "Validation failed",

        errors: Object.fromEntries(
          Object.entries(error.errors).map(([field, value]) => [
            field,
            value.message,
          ]),
        ),
      });
    }

    res.status(500).json({
      message: error.message,
    });
  }
};

// =====================================================
// DELETE CUSTOMER
// =====================================================

exports.deleteCustomer = async (req, res) => {
  try {
    const customer = await Customer.findById(req.params.id);

    if (!customer) {
      return res.status(404).json({
        message: "Customer not found",
      });
    }

    // ===================================================
    // SAVE CUSTOMER DATA BEFORE DELETE
    // ===================================================

    const oldData = customer.toObject();

    const accountId = customer.accountId;

    // ===================================================
    // DELETE DOCUMENTS
    // ===================================================

    await Passport.deleteMany({
      customerId: customer._id,
    });

    await Visa.deleteMany({
      customerId: customer._id,
    });

    await Ticket.deleteMany({
      customerId: customer._id,
    });

    // ===================================================
    // DELETE CUSTOMER
    // ===================================================

    await Customer.findByIdAndDelete(customer._id);

    // ===================================================
    // ACCOUNT
    // ===================================================

    if (accountId) {
      const remaining = await Customer.countDocuments({
        accountId,
      });

      // =================================================
      // DELETE EMPTY ACCOUNT
      // =================================================

      if (remaining === 0) {
        await Account.findByIdAndDelete(accountId);
      } else {
        const account = await Account.findById(accountId);

        // ===============================================
        // CHANGE RESPONSIBLE CUSTOMER
        // ===============================================

        if (
          account &&
          String(account.responsibleCustomerId) === String(customer._id)
        ) {
          const newResponsible = await Customer.findOne({
            accountId,
          }).sort({
            createdAt: 1,
          });

          account.responsibleCustomerId = newResponsible
            ? newResponsible._id
            : null;

          await account.save();
        }

        // ===============================================
        // RECALCULATE ACCOUNT
        // ===============================================

        await recalculateAccountPrices(accountId);
      }
    }

    // ===================================================
    // AUDIT LOG
    // ===================================================

    await logAudit({
      action: "DELETE",

      entity: "Customer",

      entityId: customer._id,

      userId: req.user.id,

      description: `Deleted customer ${cleanString(
        customer.frFirstName,
      )} ${cleanString(customer.frLastName)}`.trim(),

      oldData,

      newData: null,
    });

    // ===================================================
    // RESPONSE
    // ===================================================

    res.json({
      message: "Customer deleted",
    });
  } catch (error) {
    console.error("DELETE CUSTOMER ERROR:", error);

    res.status(500).json({
      message: error.message,
    });
  }
};
