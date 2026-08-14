const mongoose = require("mongoose");

const Customer = require("../models/Customer");
const Account = require("../models/Account");
const Program = require("../models/Program");

const Hotel = require("../models/Hotel");
const Room = require("../models/Room");

const Passport = require("../models/Passport");
const Visa = require("../models/Visa");
const Ticket = require("../models/Ticket");

// =====================================================
// RECALCULATE ACCOUNT PRICES
// =====================================================

const recalculateAccountPrices = async (accountId) => {
  const customers = await Customer.find({
    accountId,
  }).select("programPrice agreedPrice");

  const programPrice = customers.reduce(
    (total, customer) => total + Number(customer.programPrice || 0),
    0,
  );

  const agreedPrice = customers.reduce(
    (total, customer) => total + Number(customer.agreedPrice || 0),
    0,
  );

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
// HELPERS
// =====================================================

const isValidObjectId = (id) => {
  return mongoose.Types.ObjectId.isValid(id);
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

// =====================================================
// GET ALL CUSTOMERS
// =====================================================

exports.getCustomers = async (req, res) => {
  try {
    const customers = await Customer.find()
      .populate("accountId")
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

    if (!tripId || !isValidObjectId(tripId)) {
      return res.status(400).json({
        message: "Invalid trip ID",
      });
    }

    const hotels = await Hotel.find().lean();
    const rooms = await Room.find().lean();

    const customers = await Customer.find({
      tripId,
    })
      .populate("accountId")
      .populate("programId")
      .populate("passportId")
      .populate("visaId")
      .populate("ticketId")
      .lean();

    const customersByRoom = {};

    customers.forEach((customer) => {
      if (!customer.roomId) {
        return;
      }

      const roomId = customer.roomId.toString();

      if (!customersByRoom[roomId]) {
        customersByRoom[roomId] = [];
      }

      customersByRoom[roomId].push(customer);
    });

    const result = hotels
      .map((hotel) => {
        const hotelRooms = rooms
          .filter(
            (room) =>
              room.hotelId && room.hotelId.toString() === hotel._id.toString(),
          )
          .map((room) => {
            const roomCustomers = customersByRoom[room._id.toString()] || [];

            return {
              _id: room._id,
              number: room.number,
              type: room.type,
              capacity: Number(room.capacity) || 0,
              note: room.note || "",
              customers: roomCustomers,
            };
          });

        hotelRooms.sort((a, b) => {
          const difference = b.customers.length - a.customers.length;

          if (difference !== 0) {
            return difference;
          }

          return Number(a.number || 0) - Number(b.number || 0);
        });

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

    const customer = await Customer.findById(id)
      .populate("accountId")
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

      visaRequired = true,
      ticketRequired = true,
    } = req.body;

    // ===================================================
    // BASIC REQUIRED VALIDATION
    // ===================================================

    if (!tripId) {
      return res.status(400).json({
        message: "Trip is required",
      });
    }

    if (!isValidObjectId(tripId)) {
      return res.status(400).json({
        message: "Invalid trip ID",
      });
    }

    if (!roomId) {
      return res.status(400).json({
        message: "Room is required",
      });
    }

    if (!isValidObjectId(roomId)) {
      return res.status(400).json({
        message: "Invalid room ID",
      });
    }

    if (!programId) {
      return res.status(400).json({
        message: "Program is required",
      });
    }

    if (!isValidObjectId(programId)) {
      return res.status(400).json({
        message: "Invalid program ID",
      });
    }

    // ===================================================
    // ROOM
    // ===================================================

    const room = await Room.findById(roomId);

    if (!room) {
      return res.status(404).json({
        message: "Room not found",
      });
    }

    // ===================================================
    // PROGRAM
    // ===================================================

    const program = await Program.findById(programId);

    if (!program) {
      return res.status(404).json({
        message: "Program not found",
      });
    }

    // ===================================================
    // PROGRAM PRICE
    // ===================================================

    const defaultProgramPrice = Number(program.price || 0);

    if (!Number.isFinite(defaultProgramPrice) || defaultProgramPrice < 0) {
      return res.status(400).json({
        message: "The selected program has an invalid price",
      });
    }

    let finalProgramPrice = normalizePrice(programPrice);

    if (finalProgramPrice === null) {
      finalProgramPrice = defaultProgramPrice;
    }

    // ===================================================
    // AGREED PRICE
    // ===================================================

    let finalAgreedPrice = normalizePrice(agreedPrice);

    if (finalAgreedPrice === null) {
      finalAgreedPrice = finalProgramPrice;
    }

    // ===================================================
    // FINAL SAFETY CHECK
    // ===================================================

    if (!Number.isFinite(finalProgramPrice) || finalProgramPrice < 0) {
      return res.status(400).json({
        message: "Invalid program price",
      });
    }

    if (!Number.isFinite(finalAgreedPrice) || finalAgreedPrice < 0) {
      return res.status(400).json({
        message: "Invalid agreed price",
      });
    }

    // ===================================================
    // ACCOUNT
    // ===================================================

    let finalAccountId = accountId || null;

    let newAccount = null;

    // ===================================================
    // CREATE NEW ACCOUNT
    // ===================================================

    if (createAccount === true) {
      if (!account) {
        return res.status(400).json({
          message: "Account data is required",
        });
      }

      if (!account.type) {
        return res.status(400).json({
          message: "Account type is required",
        });
      }

      if (!account.phone || !account.phone.trim()) {
        return res.status(400).json({
          message: "Phone is required",
        });
      }

      newAccount = await Account.create({
        type: account.type,

        tripId,

        responsibleCustomerId: account.responsibleCustomerId || null,

        phone: account.phone.trim(),

        programPrice: 0,

        agreedPrice: 0,

        note: account.note || "",

        sourceId: account.sourceId || null,
      });

      finalAccountId = newAccount._id;
    }

    // ===================================================
    // ACCOUNT REQUIRED
    // ===================================================

    if (!finalAccountId) {
      return res.status(400).json({
        message: "Account is required",
      });
    }

    if (!isValidObjectId(finalAccountId)) {
      return res.status(400).json({
        message: "Invalid account ID",
      });
    }

    // ===================================================
    // EXISTING ACCOUNT
    // ===================================================

    const existingAccount = await Account.findById(finalAccountId);

    if (!existingAccount) {
      return res.status(404).json({
        message: "Account not found",
      });
    }

    // ===================================================
    // ACCOUNT / TRIP CONSISTENCY
    // ===================================================

    if (
      existingAccount.tripId &&
      String(existingAccount.tripId) !== String(tripId)
    ) {
      return res.status(400).json({
        message:
          "Ce compte appartient à un autre voyage. Créez un autre compte pour ce voyage.",
      });
    }

    // ===================================================
    // CREATE CUSTOMER
    // ===================================================

    const customerData = {
      accountId: finalAccountId,

      programId: program._id,

      arFirstName: arFirstName || "",

      arLastName: arLastName || "",

      frFirstName: frFirstName || "",

      frLastName: frLastName || "",

      programPrice: finalProgramPrice,

      agreedPrice: finalAgreedPrice,

      note: note || "",

      confirmed: Boolean(confirmed),

      tripId,

      roomId,

      visaRequired: visaRequired !== false,

      ticketRequired: ticketRequired !== false,

      passportId: null,

      visaId: null,

      ticketId: null,
    };

    // This check guarantees that Mongoose never
    // receives undefined for these required fields.
    if (!customerData.programId) {
      return res.status(400).json({
        message: "Program ID could not be determined",
      });
    }

    if (
      customerData.programPrice === undefined ||
      customerData.programPrice === null
    ) {
      return res.status(400).json({
        message: "Program price could not be determined",
      });
    }

    if (
      customerData.agreedPrice === undefined ||
      customerData.agreedPrice === null
    ) {
      return res.status(400).json({
        message: "Agreed price could not be determined",
      });
    }

    const customer = await Customer.create(customerData);

    // ===================================================
    // RESPONSIBLE CUSTOMER
    // ===================================================

    if (!existingAccount.responsibleCustomerId) {
      existingAccount.responsibleCustomerId = customer._id;

      await existingAccount.save();
    }

    // ===================================================
    // PASSPORT
    // ===================================================

    const newPassport = await Passport.create({
      customerId: customer._id,

      number: passport?.number || "",

      expiryDate: passport?.expiryDate || "",

      image: passport?.image || "",

      note: passport?.note || "",
    });

    customer.passportId = newPassport._id;

    // ===================================================
    // VISA
    // ===================================================

    let newVisa = null;

    if (visaRequired !== false) {
      newVisa = await Visa.create({
        customerId: customer._id,

        passportId: newPassport._id,

        tripId,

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

    if (ticketRequired !== false) {
      newTicket = await Ticket.create({
        customerId: customer._id,

        tripId,

        image: "",

        status: "pending",
      });

      customer.ticketId = newTicket._id;
    }

    // ===================================================
    // SAVE CUSTOMER DOCUMENT REFERENCES
    // =====================================================

    await customer.save();

    // ===================================================
    // RECALCULATE ACCOUNT
    // ===================================================

    const accountTotals = await recalculateAccountPrices(finalAccountId);

    // ===================================================
    // POPULATED CUSTOMER
    // ===================================================

    const populatedCustomer = await Customer.findById(customer._id)
      .populate("accountId")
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

    // ===================================================
    // POPULATED ACCOUNT
    // ===================================================

    const populatedAccount = await Account.findById(finalAccountId)
      .populate("responsibleCustomerId")
      .populate("sourceId")
      .populate("tripId");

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

    // Mongoose validation error
    if (error.name === "ValidationError") {
      return res.status(400).json({
        message: "Customer validation failed",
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

    const oldAccountId = customer.accountId;

    // ===================================================
    // PROGRAM
    // ===================================================

    if (req.body.programId !== undefined) {
      if (!req.body.programId || !isValidObjectId(req.body.programId)) {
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
        customer.programPrice = Number(program.price || 0);
      }
    }

    // ===================================================
    // PROGRAM PRICE
    // ===================================================

    if (req.body.programPrice !== undefined) {
      const price = normalizePrice(req.body.programPrice);

      if (price === null) {
        return res.status(400).json({
          message: "Invalid program price",
        });
      }

      customer.programPrice = price;
    }

    // ===================================================
    // AGREED PRICE
    // ===================================================

    if (req.body.agreedPrice !== undefined) {
      const price = normalizePrice(req.body.agreedPrice);

      if (price === null) {
        return res.status(400).json({
          message: "Invalid agreed price",
        });
      }

      customer.agreedPrice = price;
    }

    // ===================================================
    // TRIP
    // ===================================================

    if (req.body.tripId !== undefined) {
      if (!req.body.tripId || !isValidObjectId(req.body.tripId)) {
        return res.status(400).json({
          message: "Invalid trip ID",
        });
      }

      const account = await Account.findById(customer.accountId);

      if (
        account &&
        account.tripId &&
        String(account.tripId) !== String(req.body.tripId)
      ) {
        return res.status(400).json({
          message: "Le client doit appartenir au même voyage que son compte.",
        });
      }

      customer.tripId = req.body.tripId;

      if (customer.visaId) {
        await Visa.findByIdAndUpdate(customer.visaId, {
          tripId: req.body.tripId,
        });
      }

      if (customer.ticketId) {
        await Ticket.findByIdAndUpdate(customer.ticketId, {
          tripId: req.body.tripId,
        });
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
    // ALLOWED FIELDS
    // ===================================================

    const allowedFields = [
      "arFirstName",
      "arLastName",
      "frFirstName",
      "frLastName",
      "note",
      "roomId",
      "confirmed",
      "passportId",
      "visaId",
      "ticketId",
    ];

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        customer[field] = req.body[field];
      }
    });

    await customer.save();

    // ===================================================
    // RECALCULATE ACCOUNT
    // ===================================================

    if (oldAccountId) {
      await recalculateAccountPrices(oldAccountId);
    }

    // ===================================================
    // RETURN UPDATED CUSTOMER
    // ===================================================

    const updatedCustomer = await Customer.findById(customer._id)
      .populate("accountId")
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

    res.json(updatedCustomer);
  } catch (error) {
    console.error("UPDATE CUSTOMER ERROR:", error);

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

      // No customers left
      if (remaining === 0) {
        await Account.findByIdAndDelete(accountId);
      } else {
        const account = await Account.findById(accountId);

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

        await recalculateAccountPrices(accountId);
      }
    }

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
