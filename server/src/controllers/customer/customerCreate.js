const Customer = require("../../models/Customer");
const Account = require("../../models/Account");
const Program = require("../../models/Program");
const Trip = require("../../models/Trip");
const Hotel = require("../../models/Hotel");
const TripHotel = require("../../models/TripHotel");
const Room = require("../../models/Room");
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

const {
  auditSourceCreated,
  auditAccountCreated,
  auditCustomerCreated,
  auditVisaCreated,
  auditTicketCreated,
  auditHotelCreated,
  auditTripHotelCreated,
  auditRoomCreated,
} = require("./customerAudit");

// =====================================================
// SOURCE HELPER
// =====================================================

const resolveSource = async ({ sourceId, newSource }) => {
  let finalSourceId = null;
  let newSourceDocument = null;

  // ===================================================
  // NORMALIZE INPUT
  // ===================================================

  const hasSourceId =
    sourceId !== undefined &&
    sourceId !== null &&
    String(sourceId).trim() !== "";

  const hasNewSource =
    newSource !== undefined &&
    newSource !== null;

  // ===================================================
  // BOTH PROVIDED
  // ===================================================

  if (hasSourceId && hasNewSource) {
    throw new Error(
      "Please provide either sourceId or newSource, not both.",
    );
  }

  // ===================================================
  // EXISTING SOURCE
  // ===================================================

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

  // ===================================================
  // NEW SOURCE
  // ===================================================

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

    const sourceName = cleanString(
      newSource.name,
    );

    const sourcePhone = cleanString(
      newSource.phone,
    );

    // -------------------------------------------------
    // TYPE
    // -------------------------------------------------

    if (!sourceType) {
      throw new Error("Source type is required");
    }

    if (!["agency", "person"].includes(sourceType)) {
      throw new Error(
        "Invalid source type. Allowed values: agency or person.",
      );
    }

    // -------------------------------------------------
    // NAME
    // -------------------------------------------------

    if (!sourceName) {
      throw new Error("Source name is required");
    }

    // -------------------------------------------------
    // CREATE SOURCE
    // -------------------------------------------------

    newSourceDocument = await Source.create({
      type: sourceType,
      name: sourceName,
      phone: sourcePhone,
    });

    finalSourceId = newSourceDocument._id;
  }

  // ===================================================
  // NO SOURCE
  // ===================================================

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

      // =================================================
      // SOURCE
      // =================================================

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

      // =================================================
      // DEFAULT TRUE
      // =================================================

      confirmed = true,

      passport,

      visaRequired = true,
      ticketRequired = true,

      // =================================================
      // HOUSING
      // =================================================

      needsHousing = true,
    } = req.body;

    // =====================================================
    // AUTH
    // =====================================================

    if (!req.user || !req.user.id) {
      return res.status(401).json({
        message: "Authenticated user not found",
      });
    }

    // =====================================================
    // TRIP
    // =====================================================

    let finalTripId = null;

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

    finalTripId = trip._id;

    // =====================================================
    // ROOM
    // =====================================================

    let finalRoomId = null;

    const finalNeedsHousing = Boolean(
      needsHousing,
    );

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
        String(room.tripId) !==
        String(finalTripId)
      ) {
        return res.status(400).json({
          message:
            "This room does not belong to the selected trip.",
        });
      }

      finalRoomId = room._id;
    }

    // =====================================================
    // SOURCE
    // =====================================================

    let finalSourceId = null;
    let newSourceDocument = null;

    try {
      const sourceResult = await resolveSource({
        sourceId,
        newSource,
      });

      finalSourceId =
        sourceResult.finalSourceId;

      newSourceDocument =
        sourceResult.newSourceDocument;
    } catch (sourceError) {
      return res.status(
        sourceError.statusCode || 400,
      ).json({
        message: sourceError.message,
      });
    }

    // =====================================================
    // PROGRAM
    // =====================================================

    let finalProgramId = null;
    let finalProgramPrice = null;
    let finalAgreedPrice = null;

    if (programId) {
      if (!isValidObjectId(programId)) {
        return res.status(400).json({
          message: "Invalid program ID",
        });
      }

      const program = await Program.findById(
        programId,
      );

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
        finalProgramPrice =
          suppliedProgramPrice;
      } else if (
        program.price !== undefined &&
        program.price !== null &&
        program.price !== ""
      ) {
        const defaultPrice = Number(
          program.price,
        );

        if (
          Number.isFinite(defaultPrice) &&
          defaultPrice >= 0
        ) {
          finalProgramPrice = defaultPrice;
        }
      }

      if (suppliedAgreedPrice !== null) {
        finalAgreedPrice =
          suppliedAgreedPrice;
      } else if (
        finalProgramPrice !== null
      ) {
        finalAgreedPrice =
          finalProgramPrice;
      }
    } else {
      finalProgramPrice =
        normalizePrice(programPrice);

      finalAgreedPrice =
        normalizePrice(agreedPrice);
    }

    // =====================================================
    // ACCOUNT
    // =====================================================

    let finalAccountId = null;
    let newAccount = null;

    // =====================================================
    // CREATE ACCOUNT
    // =====================================================

    if (createAccount === true) {
      const accountData = {
        type:
          account?.type === "solo" ||
            account?.type === "family"
            ? account.type
            : "family",

        tripId: finalTripId,

        responsibleCustomerId: null,

        phone: cleanString(
          account?.phone,
        ),

        programPrice: 0,

        agreedPrice: 0,

        note: cleanNotes(
          account?.note,
        ),
      };

      newAccount = await Account.create(
        accountData,
      );

      finalAccountId = newAccount._id;
    }

    // =====================================================
    // USE EXISTING ACCOUNT
    // =====================================================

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

      finalAccountId =
        existingAccount._id;
    }

    if (!finalAccountId) {
      return res.status(400).json({
        message:
          "Customer must belong to an account",
      });
    }

    // =====================================================
    // CUSTOMER DATA
    // =====================================================

    const customerData = {
      accountId: finalAccountId,

      // SOURCE BELONGS TO CUSTOMER
      sourceId: finalSourceId,

      programId: finalProgramId,

      programPrice: finalProgramPrice,

      agreedPrice: finalAgreedPrice,

      arFirstName: cleanString(
        arFirstName,
      ),

      arLastName: cleanString(
        arLastName,
      ),

      frFirstName: cleanString(
        frFirstName,
      ),

      frLastName: cleanString(
        frLastName,
      ),

      note: cleanNotes(note),

      confirmed: Boolean(confirmed),

      tripId: finalTripId,

      roomId: finalRoomId,

      needsHousing: finalNeedsHousing,

      reservationId: null,

      visaRequired: Boolean(
        visaRequired,
      ),

      ticketRequired: Boolean(
        ticketRequired,
      ),

      passportId: null,

      visaId: null,

      ticketId: null,

      createdBy: req.user.id,
    };

    const customer = await Customer.create(
      customerData,
    );

    // =====================================================
    // RESPONSIBLE CUSTOMER
    // =====================================================

    const existingAccount =
      await Account.findById(
        finalAccountId,
      );

    if (
      existingAccount &&
      !existingAccount.responsibleCustomerId
    ) {
      existingAccount.responsibleCustomerId =
        customer._id;

      await existingAccount.save();
    }

    // =====================================================
    // PASSPORT
    // =====================================================

    const passportNumber = cleanString(
      passport?.number,
    );

    const passportExpiryDate =
      cleanString(
        passport?.expiryDate,
      );

    const passportImage = cleanString(
      passport?.image,
    );

    const newPassport =
      await createPassport({
        customerId: customer._id,

        number: passportNumber,

        expiryDate:
          passportExpiryDate,

        image: passportImage,

        note: passport?.note || "",

        userId: req.user.id,

        auditDescription:
          `تم إنشاء بيانات جواز سفر للعميل ${getCustomerName(
            customer,
          )}.`,
      });

    // =====================================================
    // VISA
    // =====================================================

    let newVisa = null;

    if (Boolean(visaRequired)) {
      newVisa = await Visa.create({
        customerId: customer._id,

        passportId:
          newPassport._id,

        tripId: finalTripId,

        image: "",

        status: "pending",

        note: [],
      });

      customer.visaId =
        newVisa._id;
    }

    // =====================================================
    // TICKET
    // =====================================================

    let newTicket = null;

    if (Boolean(ticketRequired)) {
      newTicket = await Ticket.create({
        customerId: customer._id,

        tripId: finalTripId,

        image: "",

        status: "pending",
      });

      customer.ticketId =
        newTicket._id;
    }

    await customer.save();

    // =====================================================
    // ACCOUNT TOTALS
    // =====================================================

    const accountTotals =
      await recalculateAccountPrices(
        finalAccountId,
      );

    // =====================================================
    // POPULATED CUSTOMER
    // =====================================================

    const populatedCustomer =
      await populateCustomer(
        customer._id,
      );

    // =====================================================
    // POPULATE SOURCE
    // =====================================================

    if (populatedCustomer) {
      await populatedCustomer.populate({
        path: "sourceId",
      });
    }

    // =====================================================
    // POPULATED ACCOUNT
    // =====================================================

    const populatedAccount =
      await Account.findById(
        finalAccountId,
      )
        .select(
          "_id type tripId responsibleCustomerId phone programPrice agreedPrice note",
        )
        .populate({
          path:
            "responsibleCustomerId",

          select:
            "_id arFirstName arLastName frFirstName frLastName",
        });

    // =====================================================
    // RESPONSIBLE CUSTOMER NAME
    // =====================================================

    const responsibleCustomer =
      populatedAccount?.responsibleCustomerId;

    const responsibleName =
      responsibleCustomer
        ? getCustomerName(
          responsibleCustomer,
        )
        : "غير محدد";

    // =====================================================
    // AUDIT - SOURCE
    // =====================================================

    await auditSourceCreated({
      source: newSourceDocument,

      userId: req.user.id,

      description:
        `تم إنشاء مصدر جديد "${newSourceDocument?.name}" وإضافته إلى العميل ${getCustomerName(
          customer,
        )}.`,
    });

    // =====================================================
    // AUDIT - ACCOUNT
    // =====================================================

    if (newAccount) {
      const accountType =
        newAccount.type === "solo"
          ? "فردي"
          : "عائلي";

      await auditAccountCreated({
        account:
          populatedAccount || newAccount,

        userId: req.user.id,

        description:
          `تم إنشاء حساب جديد من نوع ${accountType}. المسؤول: ${responsibleName}.`,
      });
    }

    // =====================================================
    // AUDIT - CUSTOMER
    // =====================================================

    await auditCustomerCreated({
      customer,

      userId: req.user.id,

      description:
        `تم إنشاء المعتمر ${getCustomerName(
          customer,
        )} وإضافته إلى الحساب. المسؤول عن الحساب: ${responsibleName}.`,
    });

    // =====================================================
    // AUDIT - VISA
    // =====================================================

    if (newVisa) {
      await auditVisaCreated({
        visa: newVisa,

        userId: req.user.id,

        description:
          `تم إنشاء طلب تأشيرة للعميل ${getCustomerName(
            customer,
          )}. حالة التأشيرة: قيد الانتظار.`,
      });
    }

    // =====================================================
    // AUDIT - TICKET
    // =====================================================

    if (newTicket) {
      await auditTicketCreated({
        ticket: newTicket,

        userId: req.user.id,

        description:
          `تم إنشاء طلب تذكرة للعميل ${getCustomerName(
            customer,
          )}. حالة التذكرة: قيد الانتظار.`,
      });
    }

    // =====================================================
    // RESPONSE
    // =====================================================

    return res.status(201).json({
      customer: populatedCustomer,

      account: populatedAccount,

      passport: newPassport,

      visa: newVisa,

      ticket: newTicket,

      accountTotals,
    });
  } catch (error) {
    console.error(
      "CREATE CUSTOMER ERROR:",
      error,
    );

    if (error.name === "ValidationError") {
      return res.status(400).json({
        message: "Validation failed",

        errors: Object.fromEntries(
          Object.entries(
            error.errors,
          ).map(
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
      message:
        error.message ||
        "Server error",
    });
  }
};

// =====================================================
// RESERVE SEATS
// =====================================================

exports.reserveSeats = async (
  req,
  res,
) => {
  try {
    const {
      tripId,
      quantity,

      // =================================================
      // SOURCE
      // =================================================

      sourceId,
      newSource,
    } = req.body;

    // =====================================================
    // AUTH
    // =====================================================

    if (!req.user || !req.user.id) {
      return res.status(401).json({
        message:
          "Authenticated user not found",
      });
    }

    // =====================================================
    // VALIDATE TRIP
    // =====================================================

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

    const trip = await Trip.findById(
      tripId,
    );

    if (!trip) {
      return res.status(404).json({
        message: "Trip not found",
      });
    }

    // =====================================================
    // VALIDATE QUANTITY
    // =====================================================

    const finalQuantity =
      Number(quantity);

    if (
      !Number.isInteger(
        finalQuantity,
      ) ||
      finalQuantity <= 0
    ) {
      return res.status(400).json({
        message:
          "Quantity must be a positive integer",
      });
    }

    // =====================================================
    // SOURCE
    // =====================================================

    let finalSourceId = null;
    let newSourceDocument = null;

    try {
      const sourceResult =
        await resolveSource({
          sourceId,
          newSource,
        });

      finalSourceId =
        sourceResult.finalSourceId;

      newSourceDocument =
        sourceResult.newSourceDocument;
    } catch (sourceError) {
      return res.status(
        sourceError.statusCode || 400,
      ).json({
        message:
          sourceError.message,
      });
    }

    // =====================================================
    // FIND / CREATE PENDING HOTEL
    // =====================================================

    let pendingHotel =
      await Hotel.findOne({
        name: "في الانتظار",
      });

    // =====================================================
    // CREATE PENDING HOTEL
    // =====================================================

    if (!pendingHotel) {
      pendingHotel =
        await Hotel.create({
          name: "في الانتظار",

          city: "غير محدد",

          type: "اقتصادي",

          note:
            "فندق مؤقت للعملاء المحجوزين الذين لم يتم تسكينهم بعد.",
        });

      // ===================================================
      // AUDIT - HOTEL
      // ===================================================

      await auditHotelCreated({
        hotel: pendingHotel,

        userId: req.user.id,

        description:
          'تم إنشاء الفندق المؤقت "في الانتظار" للعملاء المحجوزين.',
      });
    }

    // =====================================================
    // ENSURE TRIP HOTEL RELATION
    // =====================================================

    let tripHotel =
      await TripHotel.findOne({
        tripId: trip._id,

        hotelId: pendingHotel._id,
      });

    // =====================================================
    // CREATE RELATION IF MISSING
    // =====================================================

    if (!tripHotel) {
      tripHotel =
        await TripHotel.create({
          tripId: trip._id,

          hotelId:
            pendingHotel._id,
        });

      // ===================================================
      // AUDIT - TRIP HOTEL
      // ===================================================

      await auditTripHotelCreated({
        tripHotel,

        userId: req.user.id,

        description:
          `تم ربط الفندق "في الانتظار" بالرحلة ${trip.name ||
          trip._id
          }.`,
      });
    }

    // =====================================================
    // FIND NEXT ROOM NUMBER
    // =====================================================

    const lastPendingRoom =
      await Room.findOne({
        tripId: trip._id,

        hotelId: pendingHotel._id,
      })
        .sort({
          number: -1,
        })
        .select("number")
        .lean();

    const nextRoomNumber =
      lastPendingRoom?.number
        ? Number(
          lastPendingRoom.number,
        ) + 1
        : 1;

    // =====================================================
    // CREATE NEW ROOM
    // =====================================================

    const pendingRoom =
      await Room.create({
        tripId: trip._id,

        hotelId:
          pendingHotel._id,

        number: nextRoomNumber,

        type: "عائلة",

        capacity: 5,

        note: [
          `غرفة انتظار لحجز ${finalQuantity} مقعد.`,
        ],
      });

    // =====================================================
    // AUDIT - ROOM
    // =====================================================

    await auditRoomCreated({
      room: pendingRoom,

      userId: req.user.id,

      description:
        `تم إنشاء غرفة انتظار رقم ${pendingRoom.number} للفندق "في الانتظار" لحجز ${finalQuantity} مقعد.`,
    });

    // =====================================================
    // CREATE RESERVATION ACCOUNT
    // =====================================================

    const reservationAccount =
      await Account.create({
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

    // =====================================================
    // AUDIT - ACCOUNT
    // =====================================================

    await auditAccountCreated({
      account: reservationAccount,

      userId: req.user.id,

      description:
        `تم إنشاء حساب عائلي تلقائياً لحجز ${finalQuantity} مقاعد للرحلة ${trip.name ||
        trip._id
        }.`,
    });

    // =====================================================
    // CREATE RESERVED CUSTOMERS
    // =====================================================

    const customerData =
      Array.from(
        {
          length: finalQuantity,
        },
        () => ({
          // =================================================
          // ALL RESERVED CUSTOMERS USE THE SAME ACCOUNT
          // =================================================

          accountId:
            reservationAccount._id,

          // SOURCE BELONGS TO CUSTOMER
          sourceId:
            finalSourceId,

          programId: null,

          programPrice: null,

          agreedPrice: null,

          // RESERVED CUSTOMER NAME
          arFirstName: "محجوز",

          arLastName: "",

          frFirstName: "Réservé",

          frLastName: "",

          note: [],

          // DEFAULTS
          confirmed: true,

          tripId: trip._id,

          // PENDING ROOM
          roomId:
            pendingRoom._id,

          reservationId: null,

          // =================================================
          // VISA / TICKET
          // =================================================

          visaRequired: true,

          ticketRequired: true,

          needsHousing: true,

          passportId: null,

          visaId: null,

          ticketId: null,

          createdBy: req.user.id,
        }),
      );

    const customers =
      await Customer.insertMany(
        customerData,
      );

    // =====================================================
    // SET RESPONSIBLE CUSTOMER
    // =====================================================

    if (customers.length > 0) {
      reservationAccount.responsibleCustomerId =
        customers[0]._id;

      await reservationAccount.save();
    }

    // =====================================================
    // CREATE EMPTY PASSPORTS
    // =====================================================

    const passports =
      await createManyEmptyPassports({
        customers,

        userId: req.user.id,
      });

    // =====================================================
    // CREATE VISAS
    // =====================================================

    const visas = [];

    for (const customer of customers) {
      if (customer.visaRequired) {
        const newVisa =
          await Visa.create({
            customerId:
              customer._id,

            passportId:
              customer.passportId,

            tripId:
              trip._id,

            image: "",

            status: "pending",

            note: [],
          });

        customer.visaId =
          newVisa._id;

        await customer.save();

        visas.push(newVisa);
      }
    }

    // =====================================================
    // CREATE TICKETS
    // =====================================================

    const tickets = [];

    for (const customer of customers) {
      if (customer.ticketRequired) {
        const newTicket =
          await Ticket.create({
            customerId:
              customer._id,

            tripId:
              trip._id,

            image: "",

            status: "pending",
          });

        customer.ticketId =
          newTicket._id;

        await customer.save();

        tickets.push(newTicket);
      }
    }

    // =====================================================
    // ACCOUNT TOTALS
    // =====================================================

    const accountTotals =
      await recalculateAccountPrices(
        reservationAccount._id,
      );

    // =====================================================
    // SOURCE NAME
    // =====================================================

    let sourceName =
      "غير محدد";

    if (finalSourceId) {
      const source =
        await Source.findById(
          finalSourceId,
        ).select("name");

      if (source?.name) {
        sourceName =
          source.name;
      }
    }

    // =====================================================
    // AUDIT - SOURCE
    // =====================================================

    if (newSourceDocument) {
      await auditSourceCreated({
        source:
          newSourceDocument,

        userId:
          req.user.id,

        description:
          `تم إنشاء مصدر جديد "${newSourceDocument.name}" لحجز المقاعد.`,
      });
    }

    // =====================================================
    // AUDIT - RESERVATION
    // =====================================================

    await auditCustomerCreated({
      customer:
        customers[0],

      userId:
        req.user.id,

      description:
        `تم حجز ${customers.length} مقاعد لرحلة ${trip.name ||
        trip._id
        } للعميل ${sourceName}.`,
    });

    // =====================================================
    // NOTE:
    // PASSPORT AUDITS ARE CREATED
    // INSIDE passportService.createPassport()
    //
    // VISA/TICKET AUDITS ARE NOT CREATED
    // INDIVIDUALLY HERE.
    //
    // CUSTOMER RESERVATION USES ONE AUDIT.
    // =====================================================

    // =====================================================
    // POPULATED CUSTOMERS
    // =====================================================

    const populatedCustomers =
      await Customer.find({
        _id: {
          $in: customers.map(
            (customer) =>
              customer._id,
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

    // =====================================================
    // POPULATED ACCOUNT
    // =====================================================

    const populatedAccount =
      await Account.findById(
        reservationAccount._id,
      )
        .select(
          "_id type tripId responsibleCustomerId phone programPrice agreedPrice note",
        )
        .populate({
          path:
            "responsibleCustomerId",

          select:
            "_id arFirstName arLastName frFirstName frLastName",
        });

    // =====================================================
    // RESPONSE SOURCE
    // =====================================================

    let responseSource = null;

    if (finalSourceId) {
      responseSource =
        await Source.findById(
          finalSourceId,
        );
    }

    // =====================================================
    // RESPONSE
    // =====================================================

    return res.status(201).json({
      message:
        `تم حجز ${customers.length} مقعد بنجاح.`,

      count:
        customers.length,

      source:
        responseSource,

      account:
        populatedAccount,

      accountTotals,

      hotel:
        pendingHotel,

      tripHotel,

      room:
        pendingRoom,

      passports,

      visas,

      tickets,

      customers:
        populatedCustomers,
    });
  } catch (error) {
    console.error(
      "RESERVE SEATS ERROR:",
      error,
    );

    // =====================================================
    // VALIDATION ERROR
    // =====================================================

    if (
      error.name ===
      "ValidationError"
    ) {
      return res.status(400).json({
        message:
          "Validation failed",

        errors:
          Object.fromEntries(
            Object.entries(
              error.errors,
            ).map(
              ([field, value]) => [
                field,
                value.message,
              ],
            ),
          ),
      });
    }

    // =====================================================
    // DUPLICATE KEY
    // =====================================================

    if (error.code === 11000) {
      return res.status(409).json({
        message:
          "A room with this number already exists for this trip and hotel. Please try again.",
      });
    }

    // =====================================================
    // SERVER ERROR
    // =====================================================

    return res.status(
      error.statusCode ||
      500,
    ).json({
      message:
        error.message ||
        "Server error",
    });
  }
};