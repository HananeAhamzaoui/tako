const Customer = require("../../models/Customer");
const Account = require("../../models/Account");
const Program = require("../../models/Program");
const Trip = require("../../models/Trip");
const Hotel = require("../../models/Hotel");
const TripHotel = require("../../models/TripHotel");
const Room = require("../../models/Room");
const Passport = require("../../models/Passport");
const Visa = require("../../models/Visa");
const Ticket = require("../../models/Ticket");
const Source = require("../../models/Source");

const {
  createPassport,
  createManyEmptyPassports,
} = require("../../services/passportService");

const {
  isValidObjectId,
  normalizePrice,
  cleanString,
  cleanNotes,
  getCustomerName,
  recalculateAccountPrices,
  populateCustomer,
} = require("./customerHelpers");

// =====================================================
// CENTRALIZED AUDITS
// =====================================================

const {
  auditSourceCreated,
  auditAccountCreated,
  auditCustomerCreated,
  auditHotelCreated,
  auditRoomCreated,
  auditReserveSeats,
} = require("../../audits");

// =====================================================
// SAFE AUDIT EXECUTION
// =====================================================

const runAudit = async (auditFunction, data) => {
  try {
    return await auditFunction(data);
  } catch (error) {
    console.error(
      `AUDIT ERROR (${auditFunction.name}):`,
      error,
    );

    return null;
  }
};

// =====================================================
// SOURCE HELPER
// =====================================================

const resolveSource = async ({ sourceId, newSource }) => {
  let finalSourceId = null;
  let newSourceDocument = null;

  const hasSourceId =
    sourceId !== undefined &&
    sourceId !== null &&
    String(sourceId).trim() !== "";

  const hasNewSource =
    newSource !== undefined &&
    newSource !== null;

  if (hasSourceId && hasNewSource) {
    throw new Error(
      "Please provide either sourceId or newSource, not both.",
    );
  }

  // -----------------------------------------------------
  // EXISTING SOURCE
  // -----------------------------------------------------

  if (hasSourceId) {
    const normalizedSourceId = String(sourceId).trim();

    if (!isValidObjectId(normalizedSourceId)) {
      throw new Error("Invalid source ID");
    }

    const existingSource = await Source.findById(
      normalizedSourceId,
    );

    if (!existingSource) {
      const error = new Error("Source not found");
      error.statusCode = 404;
      throw error;
    }

    finalSourceId = existingSource._id;

    return {
      finalSourceId,
      newSourceDocument: null,
    };
  }

  // -----------------------------------------------------
  // NEW SOURCE
  // -----------------------------------------------------

  if (hasNewSource) {
    if (
      typeof newSource !== "object" ||
      Array.isArray(newSource)
    ) {
      throw new Error("Invalid source data");
    }

    const sourceType = cleanString(
      newSource.type,
    ).toLowerCase();

    const sourceName = cleanString(newSource.name);
    const sourcePhone = cleanString(newSource.phone);

    if (!sourceType) {
      throw new Error("Source type is required");
    }

    if (!["agency", "person"].includes(sourceType)) {
      throw new Error(
        "Invalid source type. Allowed values: agency or person.",
      );
    }

    if (!sourceName) {
      throw new Error("Source name is required");
    }

    newSourceDocument = await Source.create({
      type: sourceType,
      name: sourceName,
      phone: sourcePhone,
    });

    finalSourceId = newSourceDocument._id;
  }

  return {
    finalSourceId,
    newSourceDocument,
  };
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
      sourceId,
      newSource,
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
      confirmed = true,
      passport,
      visaRequired = true,
      ticketRequired = true,
      needsHousing = true,
    } = req.body;

    // -----------------------------------------------------
    // AUTH
    // -----------------------------------------------------

    if (!req.user || !req.user.id) {
      return res.status(401).json({
        message: "Authenticated user not found",
      });
    }

    const userId = req.user.id;

    // -----------------------------------------------------
    // TRIP
    // -----------------------------------------------------

    if (!tripId) {
      return res.status(400).json({
        message: "Customer must belong to a trip",
      });
    }

    if (!isValidObjectId(tripId)) {
      return res.status(400).json({
        message: "Invalid trip ID",
      });
    }

    const trip = await Trip.findById(tripId);

    if (!trip) {
      return res.status(404).json({
        message: "Trip not found",
      });
    }

    const finalTripId = trip._id;
    const tripName = trip.name || trip.title || "";

    // -----------------------------------------------------
    // ROOM
    // -----------------------------------------------------

    let finalRoomId = null;
    const finalNeedsHousing = Boolean(needsHousing);

    if (roomId) {
      if (!isValidObjectId(roomId)) {
        return res.status(400).json({
          message: "Invalid room ID",
        });
      }

      const room = await Room.findById(roomId);

      if (!room) {
        return res.status(404).json({
          message: "Room not found",
        });
      }

      if (
        room.tripId &&
        String(room.tripId) !== String(finalTripId)
      ) {
        return res.status(400).json({
          message:
            "This room does not belong to the selected trip.",
        });
      }

      finalRoomId = room._id;
    }

    // -----------------------------------------------------
    // SOURCE
    // -----------------------------------------------------

    let finalSourceId = null;
    let newSourceDocument = null;

    try {
      const sourceResult = await resolveSource({
        sourceId,
        newSource,
      });

      finalSourceId = sourceResult.finalSourceId;
      newSourceDocument = sourceResult.newSourceDocument;
    } catch (sourceError) {
      return res.status(
        sourceError.statusCode || 400,
      ).json({
        message: sourceError.message,
      });
    }

    // -----------------------------------------------------
    // PROGRAM
    // -----------------------------------------------------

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

      const suppliedProgramPrice =
        normalizePrice(programPrice);

      const suppliedAgreedPrice =
        normalizePrice(agreedPrice);

      if (suppliedProgramPrice !== null) {
        finalProgramPrice = suppliedProgramPrice;
      } else if (
        program.price !== undefined &&
        program.price !== null &&
        program.price !== ""
      ) {
        const defaultPrice = Number(program.price);

        if (
          Number.isFinite(defaultPrice) &&
          defaultPrice >= 0
        ) {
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

    // -----------------------------------------------------
    // ACCOUNT
    // -----------------------------------------------------

    let finalAccountId = null;
    let newAccount = null;

    // -----------------------------------------------------
    // CREATE ACCOUNT
    // -----------------------------------------------------

    if (createAccount === true) {
      const accountData = {
        type:
          account?.type === "solo" ||
            account?.type === "family"
            ? account.type
            : "family",
        tripId: finalTripId,
        responsibleCustomerId: null,
        phone: cleanString(account?.phone),
        programPrice: 0,
        agreedPrice: 0,
        note: cleanNotes(account?.note),
      };

      newAccount = await Account.create(accountData);
      finalAccountId = newAccount._id;
    }

    // -----------------------------------------------------
    // USE EXISTING ACCOUNT
    // -----------------------------------------------------

    if (!createAccount && accountId) {
      if (!isValidObjectId(accountId)) {
        return res.status(400).json({
          message: "Invalid account ID",
        });
      }

      const existingAccount =
        await Account.findById(accountId);

      if (!existingAccount) {
        return res.status(404).json({
          message: "Account not found",
        });
      }

      if (
        !existingAccount.tripId ||
        String(existingAccount.tripId) !==
        String(finalTripId)
      ) {
        return res.status(400).json({
          message:
            "This account belongs to another trip.",
        });
      }

      finalAccountId = existingAccount._id;
    }

    if (!finalAccountId) {
      return res.status(400).json({
        message: "Customer must belong to an account",
      });
    }

    // -----------------------------------------------------
    // CUSTOMER DATA
    // -----------------------------------------------------

    const customerData = {
      accountId: finalAccountId,
      sourceId: finalSourceId,
      programId: finalProgramId,
      programPrice: finalProgramPrice,
      agreedPrice: finalAgreedPrice,
      arFirstName: cleanString(arFirstName),
      arLastName: cleanString(arLastName),
      frFirstName: cleanString(frFirstName),
      frLastName: cleanString(frLastName),
      note: cleanNotes(note),
      confirmed: Boolean(confirmed),
      tripId: finalTripId,
      roomId: finalRoomId,
      needsHousing: finalNeedsHousing,
      reservationId: null,
      visaRequired: Boolean(visaRequired),
      ticketRequired: Boolean(ticketRequired),
      passportId: null,
      visaId: null,
      ticketId: null,
      createdBy: req.user.id,
    };

    const customer = await Customer.create(customerData);

    // -----------------------------------------------------
    // RESPONSIBLE CUSTOMER
    // -----------------------------------------------------

    const accountDocument =
      await Account.findById(finalAccountId);

    if (
      accountDocument &&
      !accountDocument.responsibleCustomerId
    ) {
      accountDocument.responsibleCustomerId =
        customer._id;

      await accountDocument.save();
    }

    // -----------------------------------------------------
    // PASSPORT
    // -----------------------------------------------------

    const passportNumber = cleanString(
      passport?.number,
    );

    const passportExpiryDate = cleanString(
      passport?.expiryDate,
    );

    const passportImage = cleanString(
      passport?.image,
    );

    const newPassport = await createPassport({
      customerId: customer._id,
      number: passportNumber,
      expiryDate: passportExpiryDate,
      image: passportImage,
      note: passport?.note || "",
      userId: req.user.id,
      auditCreation: false,
    });

    // -----------------------------------------------------
    // VISA
    // -----------------------------------------------------

    let newVisa = null;

    if (Boolean(visaRequired)) {
      newVisa = await Visa.create({
        customerId: customer._id,
        passportId: newPassport._id,
        tripId: finalTripId,
        image: "",
        status: "pending",
        note: [],
      });

      customer.visaId = newVisa._id;
    }

    // -----------------------------------------------------
    // TICKET
    // -----------------------------------------------------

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

    await customer.save();

    // -----------------------------------------------------
    // ACCOUNT TOTALS
    // -----------------------------------------------------

    const accountTotals =
      await recalculateAccountPrices(finalAccountId);

    // -----------------------------------------------------
    // POPULATED CUSTOMER
    // -----------------------------------------------------

    const populatedCustomer =
      await populateCustomer(customer._id);

    if (populatedCustomer) {
      await populatedCustomer.populate({
        path: "sourceId",
      });
    }

    // -----------------------------------------------------
    // POPULATED ACCOUNT
    // -----------------------------------------------------

    const populatedAccount =
      await Account.findById(finalAccountId)
        .select(
          "_id type tripId responsibleCustomerId phone programPrice agreedPrice note",
        )
        .populate({
          path: "responsibleCustomerId",
          select:
            "_id arFirstName arLastName frFirstName frLastName",
        });

    // -----------------------------------------------------
    // RESPONSIBLE CUSTOMER NAME
    // -----------------------------------------------------

    const responsibleCustomer =
      populatedAccount?.responsibleCustomerId;

    const responsibleName = responsibleCustomer
      ? getCustomerName(responsibleCustomer)
      : "غير محدد";

    const customerName = getCustomerName(customer);

    // =====================================================
    // AUDITS
    // =====================================================

    // -----------------------------------------------------
    // SOURCE CREATED
    // Required when this endpoint creates a new source.
    // -----------------------------------------------------

    if (newSourceDocument) {
      await runAudit(auditSourceCreated, {
        source: newSourceDocument,
        userId,
      });
    }

    // -----------------------------------------------------
    // ACCOUNT CREATED
    // -----------------------------------------------------

    if (newAccount) {
      const finalNewAccount =
        await Account.findById(newAccount._id);

      await runAudit(auditAccountCreated, {
        account: finalNewAccount || newAccount,
        userId,
        context: {
          responsibleName,
          tripName,
        },
      });
    }

    // -----------------------------------------------------
    // CUSTOMER CREATED
    // -----------------------------------------------------

    const finalCustomerForAudit =
      await Customer.findById(customer._id).lean();

    await runAudit(auditCustomerCreated, {
      customer: finalCustomerForAudit || customer,
      userId,
      context: {
        customerName,
        tripName,
      },
    });

    // -----------------------------------------------------
    // RESPONSE
    // -----------------------------------------------------

    return res.status(201).json({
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
          Object.entries(error.errors).map(
            ([field, value]) => [
              field,
              value.message,
            ],
          ),
        ),
      });
    }

    return res.status(
      error.statusCode || 500,
    ).json({
      message: error.message || "Server error",
    });
  }
};

// =====================================================
// RESERVE SEATS
// =====================================================

exports.reserveSeats = async (req, res) => {
  try {
    const {
      tripId,
      quantity,
      sourceId,
      newSource,
    } = req.body;

    // -----------------------------------------------------
    // AUTH
    // -----------------------------------------------------

    if (!req.user || !req.user.id) {
      return res.status(401).json({
        message: "Authenticated user not found",
      });
    }

    const userId = req.user.id;

    // -----------------------------------------------------
    // VALIDATE TRIP
    // -----------------------------------------------------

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

    const trip = await Trip.findById(tripId);

    if (!trip) {
      return res.status(404).json({
        message: "Trip not found",
      });
    }

    const tripName = trip.name || trip.title || "";

    // -----------------------------------------------------
    // VALIDATE QUANTITY
    // -----------------------------------------------------

    const finalQuantity = Number(quantity);

    if (
      !Number.isInteger(finalQuantity) ||
      finalQuantity <= 0
    ) {
      return res.status(400).json({
        message: "Quantity must be a positive integer",
      });
    }

    // -----------------------------------------------------
    // SOURCE RESOLUTION
    // -----------------------------------------------------

    let finalSourceId = null;
    let newSourceDocument = null;

    try {
      const sourceResult = await resolveSource({
        sourceId,
        newSource,
      });

      finalSourceId = sourceResult.finalSourceId;
      newSourceDocument = sourceResult.newSourceDocument;
    } catch (sourceError) {
      return res.status(
        sourceError.statusCode || 400,
      ).json({
        message: sourceError.message,
      });
    }

    // -----------------------------------------------------
    // FIND OR CREATE PENDING HOTEL
    // -----------------------------------------------------

    let pendingHotel = await Hotel.findOne({
      name: "في الانتظار",
    });

    let newPendingHotel = false;

    if (!pendingHotel) {
      pendingHotel = await Hotel.create({
        name: "في الانتظار",
        city: "غير محدد",
        type: "اقتصادي",
        note:
          "فندق مؤقت للعملاء المحجوزين الذين لم يتم تسكينهم بعد.",
      });

      newPendingHotel = true;
    }

    // -----------------------------------------------------
    // ENSURE TRIP HOTEL RELATION
    // -----------------------------------------------------

    let tripHotel = await TripHotel.findOne({
      tripId: trip._id,
      hotelId: pendingHotel._id,
    });

    if (!tripHotel) {
      tripHotel = await TripHotel.create({
        tripId: trip._id,
        hotelId: pendingHotel._id,
      });
    }

    // -----------------------------------------------------
    // FIND NEXT ROOM NUMBER
    // -----------------------------------------------------

    const lastPendingRoom = await Room.findOne({
      tripId: trip._id,
      hotelId: pendingHotel._id,
    })
      .sort({
        number: -1,
      })
      .select("number")
      .lean();

    const nextRoomNumber = lastPendingRoom?.number
      ? Number(lastPendingRoom.number) + 1
      : 1;

    // -----------------------------------------------------
    // CREATE PENDING ROOM
    // -----------------------------------------------------

    const pendingRoom = await Room.create({
      tripId: trip._id,
      hotelId: pendingHotel._id,
      number: nextRoomNumber,
      type: "عائلة",
      capacity: 5,
      note: [
        `غرفة انتظار لحجز ${finalQuantity} مقعد.`,
      ],
    });

    // -----------------------------------------------------
    // CREATE RESERVATION ACCOUNT
    // -----------------------------------------------------

    const reservationAccount = await Account.create({
      type: "family",
      tripId: trip._id,
      responsibleCustomerId: null,
      phone: "",
      programPrice: 0,
      agreedPrice: 0,
      note: [
        `حساب تم إنشاؤه تلقائياً لحجز ${finalQuantity} مقاعد.`,
      ],
    });

    // -----------------------------------------------------
    // CREATE RESERVED CUSTOMERS
    // -----------------------------------------------------

    const customerData = Array.from(
      {
        length: finalQuantity,
      },
      () => ({
        accountId: reservationAccount._id,
        sourceId: finalSourceId,
        programId: null,
        programPrice: null,
        agreedPrice: null,
        arFirstName: "محجوز",
        arLastName: "",
        frFirstName: "Réservé",
        frLastName: "",
        note: [],
        confirmed: true,
        tripId: trip._id,
        roomId: pendingRoom._id,
        reservationId: null,
        visaRequired: true,
        ticketRequired: true,
        needsHousing: true,
        passportId: null,
        visaId: null,
        ticketId: null,
        createdBy: userId,
      }),
    );

    const customers = await Customer.insertMany(
      customerData,
    );

    // -----------------------------------------------------
    // SET RESPONSIBLE CUSTOMER
    // -----------------------------------------------------

    if (customers.length > 0) {
      reservationAccount.responsibleCustomerId =
        customers[0]._id;

      await reservationAccount.save();
    }

    // -----------------------------------------------------
    // CREATE EMPTY PASSPORTS
    // -----------------------------------------------------

    const passports = await createManyEmptyPassports({
      customers,
      userId,
    });

    // -----------------------------------------------------
    // CREATE VISAS
    // -----------------------------------------------------

    const visas = [];

    for (const customer of customers) {
      if (customer.visaRequired) {
        const newVisa = await Visa.create({
          customerId: customer._id,
          passportId: customer.passportId,
          tripId: trip._id,
          image: "",
          status: "pending",
          note: [],
        });

        customer.visaId = newVisa._id;

        await customer.save();

        visas.push(newVisa);
      }
    }

    // -----------------------------------------------------
    // CREATE TICKETS
    // -----------------------------------------------------

    const tickets = [];

    for (const customer of customers) {
      if (customer.ticketRequired) {
        const newTicket = await Ticket.create({
          customerId: customer._id,
          tripId: trip._id,
          image: "",
          status: "pending",
        });

        customer.ticketId = newTicket._id;

        await customer.save();

        tickets.push(newTicket);
      }
    }

    // -----------------------------------------------------
    // ACCOUNT TOTALS
    // -----------------------------------------------------

    const accountTotals =
      await recalculateAccountPrices(
        reservationAccount._id,
      );

    // -----------------------------------------------------
    // FETCH FINAL RESERVATION ACCOUNT
    // -----------------------------------------------------

    const finalReservationAccount =
      await Account.findById(
        reservationAccount._id,
      ).populate({
        path: "responsibleCustomerId",
        select:
          "_id arFirstName arLastName frFirstName frLastName",
      });

    // -----------------------------------------------------
    // RESOLVE SOURCE NAME
    // -----------------------------------------------------

    let sourceName = "غير محدد";

    if (newSourceDocument?.name) {
      sourceName = newSourceDocument.name;
    } else if (finalSourceId) {
      const source = await Source.findById(
        finalSourceId,
      ).select("name");

      if (source?.name) {
        sourceName = source.name;
      }
    }

    // -----------------------------------------------------
    // POPULATED CUSTOMERS
    // -----------------------------------------------------

    const populatedCustomers = await Customer.find({
      _id: {
        $in: customers.map(
          (customer) => customer._id,
        ),
      },
    })
      .populate({
        path: "sourceId",
      })
      .populate({
        path: "tripId",
      })
      .populate({
        path: "accountId",
      })
      .populate({
        path: "roomId",
        populate: {
          path: "hotelId",
        },
      })
      .populate({
        path: "passportId",
      })
      .populate({
        path: "visaId",
      })
      .populate({
        path: "ticketId",
      })
      .sort({
        createdAt: 1,
      });

    // -----------------------------------------------------
    // POPULATED ACCOUNT FOR RESPONSE
    // -----------------------------------------------------

    const populatedAccount =
      await Account.findById(
        reservationAccount._id,
      )
        .select(
          "_id type tripId responsibleCustomerId phone programPrice agreedPrice note",
        )
        .populate({
          path: "responsibleCustomerId",
          select:
            "_id arFirstName arLastName frFirstName frLastName",
        });

    // -----------------------------------------------------
    // RESPONSE SOURCE
    // -----------------------------------------------------

    let responseSource = null;

    if (finalSourceId) {
      responseSource = await Source.findById(
        finalSourceId,
      );
    }

    // =====================================================
    // AUDITS
    // =====================================================

    // -----------------------------------------------------
    // PENDING HOTEL CREATED AUDIT
    // -----------------------------------------------------

    if (newPendingHotel) {
      await runAudit(auditHotelCreated, {
        hotel: pendingHotel,
        userId,
      });
    }

    // -----------------------------------------------------
    // PENDING ROOM CREATED AUDIT
    // -----------------------------------------------------

    await runAudit(auditRoomCreated, {
      room: pendingRoom,
      userId,
      context: {
        roomNumber: pendingRoom.number,
        hotelName: pendingHotel.name,
        tripName,
      },
    });

    // -----------------------------------------------------
    // RESERVE SEATS AUDIT
    // -----------------------------------------------------

    const firstReservedCustomer = customers[0];

    await runAudit(auditReserveSeats, {
      customerId: firstReservedCustomer?._id,
      accountId: reservationAccount._id,
      userId,
      seatCount: finalQuantity,
      tripName,
      sourceName,
      customerData: firstReservedCustomer || null,
      accountData:
        finalReservationAccount || reservationAccount,
    });

    // -----------------------------------------------------
    // RESPONSE
    // -----------------------------------------------------

    return res.status(201).json({
      message:
        `تم حجز ${customers.length} مقعد بنجاح.`,
      count: customers.length,
      source: responseSource,
      account: populatedAccount,
      accountTotals,
      hotel: pendingHotel,
      tripHotel,
      room: pendingRoom,
      passports,
      visas,
      tickets,
      customers: populatedCustomers,
    });
  } catch (error) {
    console.error("RESERVE SEATS ERROR:", error);

    // -----------------------------------------------------
    // VALIDATION ERROR
    // -----------------------------------------------------

    if (error.name === "ValidationError") {
      return res.status(400).json({
        message: "Validation failed",
        errors: Object.fromEntries(
          Object.entries(error.errors).map(
            ([field, value]) => [
              field,
              value.message,
            ],
          ),
        ),
      });
    }

    // -----------------------------------------------------
    // DUPLICATE KEY
    // -----------------------------------------------------

    if (error.code === 11000) {
      return res.status(409).json({
        message:
          "A room with this number already exists for this trip and hotel. Please try again.",
      });
    }

    // -----------------------------------------------------
    // SERVER ERROR
    // -----------------------------------------------------

    return res.status(
      error.statusCode || 500,
    ).json({
      message: error.message || "Server error",
    });
  }
};