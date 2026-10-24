const Customer = require("../../models/Customer");
const Account = require("../../models/Account");
const Program = require("../../models/Program");
const Trip = require("../../models/Trip");
const Room = require("../../models/Room");
const Visa = require("../../models/Visa");
const Ticket = require("../../models/Ticket");
const Source = require("../../models/Source");

const {
  isValidObjectId,
  normalizePrice,
  cleanNotes,
  getCustomerName,
  recalculateAccountPrices,
  populateCustomer,
} = require("./customerHelpers");

const {
  auditCustomerUpdated,
  auditCustomerMoved,
  auditAccountCreated,
  auditAccountUpdated,
  auditSourceCreated,
  snapshotData,
} = require("../../audits");

// =====================================================
// HELPERS
// =====================================================

const normalizeBoolean = (value, defaultValue = false) => {
  if (value === undefined || value === null || value === "") {
    return defaultValue;
  }

  if (typeof value === "boolean") {
    return value;
  }

  if (typeof value === "string") {
    return value.toLowerCase() === "true";
  }

  return Boolean(value);
};

const cleanString = (value) => {
  if (value === undefined || value === null) {
    return "";
  }

  return String(value).trim();
};

const runAudit = async (auditFunction, data) => {
  try {
    return await auditFunction(data);
  } catch (error) {
    // Audit failure should not turn a successful update into a failure.
    console.error("AUDIT ERROR:", error);
    return null;
  }
};

const recordsAreEqual = (first, second) => {
  return (
    JSON.stringify(snapshotData(first)) ===
    JSON.stringify(snapshotData(second))
  );
};

const getTripName = async (tripId) => {
  if (!tripId) return "";

  const trip = await Trip.findById(tripId).select("name title");

  return trip?.name || trip?.title || "";
};

const getAccountAuditContext = async (
  account,
  fallbackName = "",
) => {
  if (!account) {
    return {
      responsibleName: fallbackName,
      tripName: "",
    };
  }

  const populatedAccount = await Account.findById(account._id)
    .populate({
      path: "responsibleCustomerId",
      select: "arFirstName arLastName frFirstName frLastName",
    })
    .populate({
      path: "tripId",
      select: "name title",
    });

  const responsibleCustomer =
    populatedAccount?.responsibleCustomerId;

  return {
    responsibleName:
      getCustomerName(responsibleCustomer) || fallbackName,

    tripName:
      populatedAccount?.tripId?.name ||
      populatedAccount?.tripId?.title ||
      (await getTripName(account.tripId)),
  };
};

// =====================================================
// RESOLVE SOURCE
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

  // ---------------------------------------------------
  // EXISTING SOURCE
  // ---------------------------------------------------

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

    return {
      finalSourceId: existingSource._id,
      newSourceDocument: null,
    };
  }

  // ---------------------------------------------------
  // CREATE NEW SOURCE
  // ---------------------------------------------------

  if (hasNewSource) {
    if (
      typeof newSource !== "object" ||
      Array.isArray(newSource)
    ) {
      throw new Error("Invalid source data");
    }

    const sourceType = cleanString(newSource.type).toLowerCase();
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
// UPDATE CUSTOMER
// =====================================================

exports.updateCustomer = async (req, res) => {
  try {
    // ===================================================
    // AUTH
    // ===================================================

    if (!req.user || !req.user.id) {
      return res.status(401).json({
        message: "Authenticated user not found",
      });
    }

    const userId = req.user.id;

    // ===================================================
    // CUSTOMER ID
    // ===================================================

    if (
      !req.params.id ||
      !isValidObjectId(req.params.id)
    ) {
      return res.status(400).json({
        message: "Invalid customer ID",
      });
    }

    // ===================================================
    // LOAD CUSTOMER
    // ===================================================

    const customer = await Customer.findById(req.params.id);

    if (!customer) {
      return res.status(404).json({
        message: "Customer not found",
      });
    }

    // ===================================================
    // ORIGINAL SNAPSHOTS
    // ===================================================

    const oldCustomerData = snapshotData(customer);
    const customerName = getCustomerName(customer);

    // Keep the original room ID before changing anything.
    const oldRoomId = customer.roomId
      ? String(customer.roomId)
      : null;

    // ===================================================
    // ROOM-ONLY CHANGE DETECTION
    // ===================================================

    const requestFields = Object.keys(req.body || {});

    const isRoomOnlyChange =
      req.body.roomId !== undefined &&
      requestFields.length > 0 &&
      requestFields.every((field) =>
        ["roomId", "tripId"].includes(field),
      );

    const oldAccountId = customer.accountId
      ? String(customer.accountId)
      : null;

    // Keep the original data of existing accounts.
    const accountSnapshots = new Map();

    const saveAccountSnapshot = (account) => {
      if (!account?._id) return;

      const accountId = String(account._id);

      if (!accountSnapshots.has(accountId)) {
        accountSnapshots.set(
          accountId,
          snapshotData(account),
        );
      }
    };

    if (oldAccountId) {
      const oldAccount = await Account.findById(oldAccountId);

      if (oldAccount) {
        saveAccountSnapshot(oldAccount);
      }
    }

    // ===================================================
    // SOURCE
    // ===================================================

    let newSourceDocument = null;

    if (
      req.body.sourceId !== undefined ||
      req.body.newSource !== undefined
    ) {
      const resolvedSource = await resolveSource({
        sourceId: req.body.sourceId,
        newSource: req.body.newSource,
      });

      customer.sourceId = resolvedSource.finalSourceId;

      newSourceDocument = resolvedSource.newSourceDocument;
    }

    // ===================================================
    // TRIP
    // ===================================================

    if (req.body.tripId !== undefined) {
      if (
        req.body.tripId === null ||
        req.body.tripId === ""
      ) {
        return res.status(400).json({
          message:
            "Customer trip cannot be removed. Use the move-trip operation.",
        });
      }

      if (!isValidObjectId(req.body.tripId)) {
        return res.status(400).json({
          message: "Invalid trip ID",
        });
      }

      const trip = await Trip.findById(req.body.tripId);

      if (!trip) {
        return res.status(404).json({
          message: "Trip not found",
        });
      }

      const tripChanged =
        !customer.tripId ||
        String(customer.tripId) !== String(req.body.tripId);

      if (tripChanged) {
        return res.status(400).json({
          message:
            "Changing a customer's trip must use the move-trip operation.",
        });
      }

      customer.tripId = trip._id;
    }

    // ===================================================
    // PROGRAM
    // ===================================================

    if (req.body.programId !== undefined) {
      if (
        req.body.programId === null ||
        req.body.programId === ""
      ) {
        customer.programId = null;
      } else {
        if (!isValidObjectId(req.body.programId)) {
          return res.status(400).json({
            message: "Invalid program ID",
          });
        }

        const program = await Program.findById(
          req.body.programId,
        );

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
              Number.isFinite(price) && price >= 0
                ? price
                : null;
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
      if (
        req.body.programPrice === null ||
        req.body.programPrice === ""
      ) {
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
      if (
        req.body.agreedPrice === null ||
        req.body.agreedPrice === ""
      ) {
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
    // ACCOUNT
    // ===================================================

    let requestedAccount = null;
    let createdAccount = null;

    const createAccountRequested =
      normalizeBoolean(req.body.createAccount, false);

    if (
      req.body.accountId !== undefined &&
      createAccountRequested
    ) {
      return res.status(400).json({
        message:
          "Choose either an existing account or create a new account.",
      });
    }

    // ---------------------------------------------------
    // EXISTING ACCOUNT
    // ---------------------------------------------------

    if (req.body.accountId !== undefined) {
      if (
        req.body.accountId === null ||
        req.body.accountId === ""
      ) {
        return res.status(400).json({
          message:
            "Invalid account ID. Provide a valid account or create a new account.",
        });
      }

      if (!isValidObjectId(req.body.accountId)) {
        return res.status(400).json({
          message: "Invalid account ID",
        });
      }

      requestedAccount = await Account.findById(
        req.body.accountId,
      );

      if (!requestedAccount) {
        return res.status(404).json({
          message: "Account not found",
        });
      }

      saveAccountSnapshot(requestedAccount);

      if (
        !requestedAccount.tripId ||
        !customer.tripId ||
        String(requestedAccount.tripId) !==
        String(customer.tripId)
      ) {
        return res.status(400).json({
          message:
            "Customer and account must belong to the same trip. Use the trip-move operation when changing trips.",
        });
      }

      customer.accountId = requestedAccount._id;
    }

    // ---------------------------------------------------
    // CREATE NEW ACCOUNT
    // ---------------------------------------------------

    if (createAccountRequested) {
      if (!customer.tripId) {
        return res.status(400).json({
          message:
            "Customer must have a trip before an account can be created.",
        });
      }

      const accountData =
        req.body.account &&
          typeof req.body.account === "object" &&
          !Array.isArray(req.body.account)
          ? req.body.account
          : {};

      const accountType =
        accountData.type === "solo" ? "solo" : "family";

      const accountPhone =
        typeof accountData.phone === "string"
          ? accountData.phone.trim()
          : "";

      const accountNotes =
        accountData.note !== undefined
          ? cleanNotes(accountData.note)
          : [];

      createdAccount = new Account({
        type: accountType,
        tripId: customer.tripId,
        responsibleCustomerId: customer._id,
        phone: accountPhone,
        note: accountNotes,
        programPrice: Number.isFinite(
          Number(customer.programPrice),
        )
          ? Number(customer.programPrice)
          : 0,
        agreedPrice: Number.isFinite(
          Number(customer.agreedPrice),
        )
          ? Number(customer.agreedPrice)
          : 0,
      });

      await createdAccount.save();

      customer.accountId = createdAccount._id;
    }

    // ---------------------------------------------------
    // CREATE DEFAULT ACCOUNT IF NEEDED
    // ---------------------------------------------------

    if (
      !customer.accountId &&
      !createAccountRequested
    ) {
      if (!customer.tripId) {
        return res.status(400).json({
          message:
            "A customer must have a trip before an account can be created.",
        });
      }

      createdAccount = new Account({
        type: "family",
        tripId: customer.tripId,
        responsibleCustomerId: customer._id,
        phone: "",
        note: [],
        programPrice: Number.isFinite(
          Number(customer.programPrice),
        )
          ? Number(customer.programPrice)
          : 0,
        agreedPrice: Number.isFinite(
          Number(customer.agreedPrice),
        )
          ? Number(customer.agreedPrice)
          : 0,
      });

      await createdAccount.save();

      customer.accountId = createdAccount._id;
    }

    // ===================================================
    // FINAL ACCOUNT
    // ===================================================

    let finalAccount = await Account.findById(
      customer.accountId,
    );

    if (!finalAccount) {
      return res.status(400).json({
        message: "Customer's account was not found",
      });
    }

    if (
      !finalAccount.tripId ||
      !customer.tripId ||
      String(finalAccount.tripId) !==
      String(customer.tripId)
    ) {
      return res.status(400).json({
        message:
          "Customer and account must belong to the same trip.",
      });
    }

    // ===================================================
    // ROOM
    // ===================================================

    if (req.body.roomId !== undefined) {
      if (
        req.body.roomId === null ||
        req.body.roomId === ""
      ) {
        customer.roomId = null;
        customer.needsHousing = false;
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
            message:
              "This room does not belong to the selected trip.",
          });
        }

        customer.roomId = room._id;
      }
    }

    // ===================================================
    // NEEDS HOUSING
    // ===================================================

    if (req.body.needsHousing !== undefined) {
      customer.needsHousing = normalizeBoolean(
        req.body.needsHousing,
        customer.needsHousing,
      );
    }

    if (!customer.roomId) {
      customer.needsHousing = false;
    }

    // ===================================================
    // VISA REQUIRED
    // ===================================================

    if (req.body.visaRequired !== undefined) {
      const oldVisaRequired = Boolean(
        customer.visaRequired,
      );

      const newVisaRequired = normalizeBoolean(
        req.body.visaRequired,
        customer.visaRequired,
      );

      customer.visaRequired = newVisaRequired;

      if (!oldVisaRequired && newVisaRequired) {
        let visa = customer.visaId
          ? await Visa.findById(customer.visaId)
          : null;

        if (!visa) {
          visa = await Visa.create({
            customerId: customer._id,
            passportId: customer.passportId || null,
            tripId: customer.tripId,
            image: "",
            status: "pending",
            note: [],
          });

          customer.visaId = visa._id;
        } else {
          visa.customerId = customer._id;
          visa.passportId = customer.passportId || null;
          visa.tripId = customer.tripId;
          visa.status = visa.image ? "approved" : "pending";

          await visa.save();

          customer.visaId = visa._id;
        }
      }

      if (
        oldVisaRequired &&
        !newVisaRequired &&
        customer.visaId
      ) {
        await Visa.findByIdAndDelete(customer.visaId);
        customer.visaId = null;
      }
    }

    // ===================================================
    // TICKET REQUIRED
    // ===================================================

    if (req.body.ticketRequired !== undefined) {
      const oldTicketRequired = Boolean(
        customer.ticketRequired,
      );

      const newTicketRequired = normalizeBoolean(
        req.body.ticketRequired,
        customer.ticketRequired,
      );

      customer.ticketRequired = newTicketRequired;

      if (!oldTicketRequired && newTicketRequired) {
        let ticket = customer.ticketId
          ? await Ticket.findById(customer.ticketId)
          : null;

        if (!ticket) {
          ticket = await Ticket.create({
            customerId: customer._id,
            tripId: customer.tripId,
            image: "",
            status: "pending",
          });

          customer.ticketId = ticket._id;
        } else {
          ticket.customerId = customer._id;
          ticket.tripId = customer.tripId;
          ticket.status = ticket.image ? "approved" : "pending";

          await ticket.save();

          customer.ticketId = ticket._id;
        }
      }

      if (
        oldTicketRequired &&
        !newTicketRequired &&
        customer.ticketId
      ) {
        await Ticket.findByIdAndDelete(customer.ticketId);
        customer.ticketId = null;
      }
    }

    // ===================================================
    // BASIC CUSTOMER FIELDS
    // ===================================================

    const allowedFields = [
      "arFirstName",
      "arLastName",
      "frFirstName",
      "frLastName",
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
    // CUSTOMER NOTES
    // ===================================================

    if (req.body.note !== undefined) {
      customer.note = cleanNotes(req.body.note);
    }

    // ===================================================
    // PASSPORT ID
    // ===================================================

    if (req.body.passportId !== undefined) {
      if (
        req.body.passportId === null ||
        req.body.passportId === ""
      ) {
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
    // VISA ID
    // ===================================================

    if (req.body.visaId !== undefined) {
      if (
        req.body.visaId === null ||
        req.body.visaId === ""
      ) {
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
    // TICKET ID
    // ===================================================

    if (req.body.ticketId !== undefined) {
      if (
        req.body.ticketId === null ||
        req.body.ticketId === ""
      ) {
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
    // UPDATE NEW ACCOUNT PRICES
    // ===================================================

    if (createdAccount) {
      createdAccount.programPrice = Number.isFinite(
        Number(customer.programPrice),
      )
        ? Number(customer.programPrice)
        : 0;

      createdAccount.agreedPrice = Number.isFinite(
        Number(customer.agreedPrice),
      )
        ? Number(customer.agreedPrice)
        : 0;

      await createdAccount.save();

      finalAccount = createdAccount;
    }

    // ===================================================
    // FINAL ACCOUNT VALIDATION
    // ===================================================

    if (!finalAccount) {
      return res.status(400).json({
        message: "Customer's account was not found",
      });
    }

    if (
      !finalAccount.tripId ||
      !customer.tripId ||
      String(finalAccount.tripId) !==
      String(customer.tripId)
    ) {
      return res.status(400).json({
        message:
          "Customer and account must belong to the same trip.",
      });
    }

    // ===================================================
    // SAVE CUSTOMER
    // ===================================================

    await customer.save();

    // ===================================================
    // RECALCULATE AFFECTED ACCOUNTS
    // ===================================================

    const affectedAccountIds = [
      ...new Set(
        [oldAccountId, customer.accountId]
          .filter(Boolean)
          .map((id) => String(id)),
      ),
    ];

    for (const accountId of affectedAccountIds) {
      await recalculateAccountPrices(accountId);
    }

    // ===================================================
    // AUDIT SOURCE CREATION
    // ===================================================

    if (newSourceDocument) {
      await runAudit(auditSourceCreated, {
        source: newSourceDocument,
        userId,
      });
    }

    // ===================================================
    // LOAD UPDATED CUSTOMER FOR AUDITS
    // ===================================================

    const updatedCustomerForAudit = await Customer.findById(
      customer._id,
    );

    const tripName = await getTripName(
      updatedCustomerForAudit?.tripId,
    );

    // ===================================================
    // AUDIT ROOM CHANGE
    // ===================================================

    const newRoomId = updatedCustomerForAudit?.roomId
      ? String(updatedCustomerForAudit.roomId)
      : null;

    const roomActuallyChanged = oldRoomId !== newRoomId;

    if (
      roomActuallyChanged &&
      oldRoomId &&
      newRoomId &&
      updatedCustomerForAudit
    ) {
      // Load both rooms with their hotel information.
      const [oldRoom, newRoom] = await Promise.all([
        Room.findById(oldRoomId).populate({
          path: "hotelId",
          select: "name",
        }),

        Room.findById(newRoomId).populate({
          path: "hotelId",
          select: "name",
        }),
      ]);

      if (oldRoom && newRoom) {
        const oldHotelName =
          oldRoom.hotelId &&
            typeof oldRoom.hotelId === "object"
            ? oldRoom.hotelId.name
            : "";

        const newHotelName =
          newRoom.hotelId &&
            typeof newRoom.hotelId === "object"
            ? newRoom.hotelId.name
            : "";

        // auditCustomerMoved requires room numbers and hotel names
        // for a room-change audit.
        if (
          oldRoom.number !== undefined &&
          oldRoom.number !== null &&
          newRoom.number !== undefined &&
          newRoom.number !== null &&
          oldHotelName &&
          newHotelName
        ) {
          await runAudit(auditCustomerMoved, {
            oldCustomer: oldCustomerData,
            newCustomer: updatedCustomerForAudit,
            userId,
            customerName:
              getCustomerName(updatedCustomerForAudit) ||
              customerName,
            oldRoomNumber: oldRoom.number,
            oldHotelName,
            newRoomNumber: newRoom.number,
            newHotelName,
            tripName,
            tripChanged: false,
          });
        } else {
          console.error(
            "ROOM AUDIT SKIPPED: Missing room number or hotel name.",
            {
              oldRoomNumber: oldRoom.number,
              oldHotelName,
              newRoomNumber: newRoom.number,
              newHotelName,
            },
          );
        }
      } else {
        console.error(
          "ROOM AUDIT SKIPPED: Could not find both rooms.",
          {
            oldRoomId,
            newRoomId,
          },
        );
      }
    }

    // ===================================================
    // AUDIT CUSTOMER UPDATE
    // ===================================================

    // Room-only changes use auditCustomerMoved instead.
    // Do not create the generic customer-update audit.
    if (
      !isRoomOnlyChange &&
      updatedCustomerForAudit &&
      !recordsAreEqual(
        oldCustomerData,
        updatedCustomerForAudit,
      )
    ) {
      await runAudit(auditCustomerUpdated, {
        oldRecord: oldCustomerData,
        newRecord: updatedCustomerForAudit,
        userId,
        context: {
          customerName:
            getCustomerName(updatedCustomerForAudit) ||
            customerName,
          tripName,
        },
      });
    }

    // ===================================================
    // AUDIT ACCOUNT CREATION / UPDATE
    // ===================================================

    for (const accountId of affectedAccountIds) {
      // Always reload after price recalculation.
      const account = await Account.findById(accountId);

      if (!account) continue;

      const isNewlyCreatedAccount =
        createdAccount &&
        String(createdAccount._id) === String(account._id);

      const context = await getAccountAuditContext(
        account,
        customerName,
      );

      // Preserve account creation audits.
      if (isNewlyCreatedAccount) {
        await runAudit(auditAccountCreated, {
          account,
          userId,
          context,
        });

        continue;
      }

      const oldAccountData = accountSnapshots.get(
        String(account._id),
      );

      // Room-only changes do not generate generic account audits.
      if (
        !isRoomOnlyChange &&
        oldAccountData &&
        !recordsAreEqual(oldAccountData, account)
      ) {
        await runAudit(auditAccountUpdated, {
          oldRecord: oldAccountData,
          newRecord: account,
          userId,
          context,
        });
      }
    }

    // ===================================================
    // POPULATE CUSTOMER
    // ===================================================

    const updatedCustomer = await populateCustomer(
      customer._id,
    );

    const finalUpdatedAccount = await Account.findById(
      customer.accountId,
    );

    // ===================================================
    // RESPONSE
    // ===================================================

    return res.json({
      customer: updatedCustomer,
      accountCreated: Boolean(createdAccount),
      account: finalUpdatedAccount,
    });
  } catch (error) {
    console.error("UPDATE CUSTOMER ERROR:", error);

    if (error.statusCode) {
      return res.status(error.statusCode).json({
        message: error.message,
      });
    }

    if (error.name === "ValidationError") {
      return res.status(400).json({
        message: "Validation failed",
        errors: Object.fromEntries(
          Object.entries(error.errors).map(
            ([field, value]) => [field, value.message],
          ),
        ),
      });
    }

    return res.status(500).json({
      message:
        error.message || "Failed to update customer.",
    });
  }
};