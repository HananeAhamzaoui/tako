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
  auditSourceCreated,
  auditCustomerUpdated,
} = require("./customerAudit");

// =====================================================
// HELPERS
// =====================================================

const normalizeBoolean = (
  value,
  defaultValue = false,
) => {
  if (
    value === undefined ||
    value === null ||
    value === ""
  ) {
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

// =====================================================
// CLEAN STRING
// =====================================================

const cleanString = (value) => {
  if (
    value === undefined ||
    value === null
  ) {
    return "";
  }

  return String(value).trim();
};

// =====================================================
// RESOLVE SOURCE
// =====================================================

const resolveSource = async ({
  sourceId,
  newSource,
}) => {
  let finalSourceId = null;
  let newSourceDocument = null;

  const hasSourceId =
    sourceId !== undefined &&
    sourceId !== null &&
    String(sourceId).trim() !== "";

  const hasNewSource =
    newSource !== undefined &&
    newSource !== null;

  // -----------------------------------------------------
  // BOTH PROVIDED
  // -----------------------------------------------------

  if (hasSourceId && hasNewSource) {
    throw new Error(
      "Please provide either sourceId or newSource, not both.",
    );
  }

  // -----------------------------------------------------
  // EXISTING SOURCE
  // -----------------------------------------------------

  if (hasSourceId) {
    const normalizedSourceId =
      String(sourceId).trim();

    if (
      !isValidObjectId(
        normalizedSourceId,
      )
    ) {
      throw new Error(
        "Invalid source ID",
      );
    }

    const existingSource =
      await Source.findById(
        normalizedSourceId,
      );

    if (!existingSource) {
      const error = new Error(
        "Source not found",
      );

      error.statusCode = 404;

      throw error;
    }

    finalSourceId =
      existingSource._id;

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
      throw new Error(
        "Invalid source data",
      );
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

    if (!sourceType) {
      throw new Error(
        "Source type is required",
      );
    }

    if (
      !["agency", "person"].includes(
        sourceType,
      )
    ) {
      throw new Error(
        "Invalid source type. Allowed values: agency or person.",
      );
    }

    if (!sourceName) {
      throw new Error(
        "Source name is required",
      );
    }

    newSourceDocument =
      await Source.create({
        type: sourceType,
        name: sourceName,
        phone: sourcePhone,
      });

    finalSourceId =
      newSourceDocument._id;
  }

  return {
    finalSourceId,
    newSourceDocument,
  };
};

// =====================================================
// UPDATE CUSTOMER
// =====================================================

exports.updateCustomer = async (
  req,
  res,
) => {
  try {
    // ===================================================
    // AUTH
    // ===================================================

    if (!req.user || !req.user.id) {
      return res.status(401).json({
        message:
          "Authenticated user not found",
      });
    }

    // ===================================================
    // CUSTOMER ID
    // ===================================================

    if (
      !req.params.id ||
      !isValidObjectId(req.params.id)
    ) {
      return res.status(400).json({
        message:
          "Invalid customer ID",
      });
    }

    // ===================================================
    // LOAD CUSTOMER
    // ===================================================

    const customer =
      await Customer.findById(
        req.params.id,
      );

    if (!customer) {
      return res.status(404).json({
        message:
          "Customer not found",
      });
    }

    // ===================================================
    // OLD SNAPSHOT
    // ===================================================

    const oldCustomer =
      customer.toObject();

    const oldAccountId =
      customer.accountId || null;

    // =====================================================
    // SOURCE
    // =====================================================

    if (
      req.body.sourceId !== undefined ||
      req.body.newSource !== undefined
    ) {
      const {
        finalSourceId,
        newSourceDocument,
      } = await resolveSource({
        sourceId:
          req.body.sourceId,

        newSource:
          req.body.newSource,
      });

      // sourceId belongs to Customer
      customer.sourceId =
        finalSourceId;

      // ---------------------------------------------------
      // AUDIT NEW SOURCE
      // ---------------------------------------------------

      if (newSourceDocument) {
        await auditSourceCreated({
          source:
            newSourceDocument,

          userId:
            req.user.id,

          description:
            `Created source "${newSourceDocument.name}" while updating customer ${getCustomerName(customer)}.`,
        });
      }
    }

    // =====================================================
    // TRIP
    // =====================================================

    if (
      req.body.tripId !== undefined
    ) {
      if (
        req.body.tripId === null ||
        req.body.tripId === ""
      ) {
        return res.status(400).json({
          message:
            "Customer trip cannot be removed. Use the move-trip operation.",
        });
      }

      if (
        !isValidObjectId(
          req.body.tripId,
        )
      ) {
        return res.status(400).json({
          message:
            "Invalid trip ID",
        });
      }

      const trip =
        await Trip.findById(
          req.body.tripId,
        );

      if (!trip) {
        return res.status(404).json({
          message:
            "Trip not found",
        });
      }

      const tripChanged =
        !customer.tripId ||
        String(customer.tripId) !==
        String(req.body.tripId);

      if (tripChanged) {
        return res.status(400).json({
          message:
            "Changing a customer's trip must use the move-trip operation.",
        });
      }

      customer.tripId =
        trip._id;
    }

    // =====================================================
    // PROGRAM
    // =====================================================

    if (
      req.body.programId !== undefined
    ) {
      if (
        req.body.programId === null ||
        req.body.programId === ""
      ) {
        customer.programId = null;
      } else {
        if (
          !isValidObjectId(
            req.body.programId,
          )
        ) {
          return res.status(400).json({
            message:
              "Invalid program ID",
          });
        }

        const program =
          await Program.findById(
            req.body.programId,
          );

        if (!program) {
          return res.status(404).json({
            message:
              "Program not found",
          });
        }

        customer.programId =
          program._id;

        // -------------------------------------------------
        // PROGRAM PRICE FROM PROGRAM
        // -------------------------------------------------

        if (
          req.body.programPrice ===
          undefined
        ) {
          if (
            program.price !==
            undefined &&
            program.price !== null &&
            program.price !== ""
          ) {
            const price =
              Number(program.price);

            customer.programPrice =
              Number.isFinite(price) &&
                price >= 0
                ? price
                : null;
          } else {
            customer.programPrice =
              null;
          }
        }

        // -------------------------------------------------
        // DEFAULT AGREED PRICE
        // -------------------------------------------------

        if (
          req.body.agreedPrice ===
          undefined &&
          customer.agreedPrice ===
          null
        ) {
          customer.agreedPrice =
            customer.programPrice;
        }
      }
    }

    // =====================================================
    // PROGRAM PRICE
    // =====================================================

    if (
      req.body.programPrice !==
      undefined
    ) {
      if (
        req.body.programPrice ===
        null ||
        req.body.programPrice ===
        ""
      ) {
        customer.programPrice =
          null;
      } else {
        const price =
          normalizePrice(
            req.body.programPrice,
          );

        if (price === null) {
          return res.status(400).json({
            message:
              "Invalid program price",
          });
        }

        customer.programPrice =
          price;
      }
    }

    // =====================================================
    // AGREED PRICE
    // =====================================================

    if (
      req.body.agreedPrice !==
      undefined
    ) {
      if (
        req.body.agreedPrice ===
        null ||
        req.body.agreedPrice ===
        ""
      ) {
        customer.agreedPrice =
          null;
      } else {
        const price =
          normalizePrice(
            req.body.agreedPrice,
          );

        if (price === null) {
          return res.status(400).json({
            message:
              "Invalid agreed price",
          });
        }

        customer.agreedPrice =
          price;
      }
    }

    // =====================================================
    // ACCOUNT
    // =====================================================

    let requestedAccount = null;
    let createdAccount = null;

    // -----------------------------------------------------
    // PREVENT BOTH ACCOUNT MODES
    // -----------------------------------------------------

    if (
      req.body.accountId !==
      undefined &&
      req.body.createAccount === true
    ) {
      return res.status(400).json({
        message:
          "Choose either an existing account or create a new account.",
      });
    }

    // -----------------------------------------------------
    // EXISTING ACCOUNT
    // -----------------------------------------------------

    if (
      req.body.accountId !== undefined
    ) {
      if (
        req.body.accountId === null ||
        req.body.accountId === ""
      ) {
        return res.status(400).json({
          message:
            "Invalid account ID. Provide a valid account or create a new account.",
        });
      }

      if (
        !isValidObjectId(
          req.body.accountId,
        )
      ) {
        return res.status(400).json({
          message:
            "Invalid account ID",
        });
      }

      requestedAccount =
        await Account.findById(
          req.body.accountId,
        );

      if (!requestedAccount) {
        return res.status(404).json({
          message:
            "Account not found",
        });
      }

      // ---------------------------------------------------
      // ACCOUNT MUST BELONG TO SAME TRIP
      // ---------------------------------------------------

      if (
        !requestedAccount.tripId ||
        !customer.tripId ||
        String(
          requestedAccount.tripId,
        ) !==
        String(customer.tripId)
      ) {
        return res.status(400).json({
          message:
            "Customer and account must belong to the same trip. Use the trip-move operation when changing trips.",
        });
      }

      customer.accountId =
        requestedAccount._id;
    }

    // -----------------------------------------------------
    // CREATE NEW ACCOUNT
    // -----------------------------------------------------

    if (
      req.body.createAccount === true
    ) {
      if (!customer.tripId) {
        return res.status(400).json({
          message:
            "Customer must have a trip before an account can be created.",
        });
      }

      const accountData =
        req.body.account &&
          typeof req.body.account ===
          "object" &&
          !Array.isArray(
            req.body.account,
          )
          ? req.body.account
          : {};

      // ---------------------------------------------------
      // TYPE
      // ---------------------------------------------------

      const accountType =
        accountData.type === "solo"
          ? "solo"
          : "family";

      // ---------------------------------------------------
      // PHONE
      // ---------------------------------------------------

      const accountPhone =
        typeof accountData.phone ===
          "string"
          ? accountData.phone.trim()
          : "";

      // ---------------------------------------------------
      // NOTES
      // ---------------------------------------------------

      const accountNotes =
        accountData.note !==
          undefined
          ? cleanNotes(
            accountData.note,
          )
          : [];

      // ---------------------------------------------------
      // CREATE ACCOUNT
      // ---------------------------------------------------

      createdAccount =
        new Account({
          type: accountType,

          tripId:
            customer.tripId,

          responsibleCustomerId:
            customer._id,

          phone:
            accountPhone,

          note:
            accountNotes,

          programPrice:
            Number.isFinite(
              Number(
                customer.programPrice,
              ),
            )
              ? Number(
                customer.programPrice,
              )
              : 0,

          agreedPrice:
            Number.isFinite(
              Number(
                customer.agreedPrice,
              ),
            )
              ? Number(
                customer.agreedPrice,
              )
              : 0,
        });

      await createdAccount.save();

      // ---------------------------------------------------
      // ATTACH NEW ACCOUNT
      // ---------------------------------------------------

      customer.accountId =
        createdAccount._id;
    }

    // -----------------------------------------------------
    // CUSTOMER HAS NO ACCOUNT
    //
    // This is mainly for old/reserved customers that
    // somehow do not have an account yet.
    // -----------------------------------------------------

    if (
      !customer.accountId &&
      req.body.createAccount !== true
    ) {
      if (!customer.tripId) {
        return res.status(400).json({
          message:
            "A customer must have a trip before an account can be created.",
        });
      }

      createdAccount =
        new Account({
          type: "family",

          tripId:
            customer.tripId,

          responsibleCustomerId:
            customer._id,

          phone: "",

          note: [],

          programPrice:
            Number.isFinite(
              Number(
                customer.programPrice,
              ),
            )
              ? Number(
                customer.programPrice,
              )
              : 0,

          agreedPrice:
            Number.isFinite(
              Number(
                customer.agreedPrice,
              ),
            )
              ? Number(
                customer.agreedPrice,
              )
              : 0,
        });

      await createdAccount.save();

      customer.accountId =
        createdAccount._id;
    }

    // =====================================================
    // FINAL ACCOUNT
    // =====================================================

    let finalAccount =
      await Account.findById(
        customer.accountId,
      );

    if (!finalAccount) {
      return res.status(400).json({
        message:
          "Customer's account was not found",
      });
    }

    // =====================================================
    // ACCOUNT / TRIP VALIDATION
    // =====================================================

    if (
      !finalAccount.tripId ||
      !customer.tripId ||
      String(
        finalAccount.tripId,
      ) !==
      String(customer.tripId)
    ) {
      return res.status(400).json({
        message:
          "Customer and account must belong to the same trip.",
      });
    }

    // =====================================================
    // ROOM
    // =====================================================

    if (
      req.body.roomId !== undefined
    ) {
      if (
        req.body.roomId === null ||
        req.body.roomId === ""
      ) {
        customer.roomId = null;

        customer.needsHousing =
          false;
      } else {
        if (
          !isValidObjectId(
            req.body.roomId,
          )
        ) {
          return res.status(400).json({
            message:
              "Invalid room ID",
          });
        }

        const room =
          await Room.findById(
            req.body.roomId,
          );

        if (!room) {
          return res.status(404).json({
            message:
              "Room not found",
          });
        }

        if (
          customer.tripId &&
          room.tripId &&
          String(room.tripId) !==
          String(customer.tripId)
        ) {
          return res.status(400).json({
            message:
              "This room does not belong to the selected trip.",
          });
        }

        customer.roomId =
          room._id;
      }
    }

    // =====================================================
    // NEEDS HOUSING
    // =====================================================

    if (
      req.body.needsHousing !==
      undefined
    ) {
      customer.needsHousing =
        normalizeBoolean(
          req.body.needsHousing,
          customer.needsHousing,
        );
    }

    if (!customer.roomId) {
      customer.needsHousing =
        false;
    }

    // =====================================================
    // VISA
    // =====================================================

    if (
      req.body.visaRequired !==
      undefined
    ) {
      const oldVisaRequired =
        Boolean(
          customer.visaRequired,
        );

      const newVisaRequired =
        normalizeBoolean(
          req.body.visaRequired,
          customer.visaRequired,
        );

      customer.visaRequired =
        newVisaRequired;

      // ---------------------------------------------------
      // FALSE -> TRUE
      // ---------------------------------------------------

      if (
        !oldVisaRequired &&
        newVisaRequired
      ) {
        let visa = null;

        if (customer.visaId) {
          visa =
            await Visa.findById(
              customer.visaId,
            );
        }

        if (!visa) {
          visa =
            await Visa.create({
              customerId:
                customer._id,

              passportId:
                customer.passportId ||
                null,

              tripId:
                customer.tripId,

              image: "",

              status:
                "pending",

              note: [],
            });

          customer.visaId =
            visa._id;
        } else {
          visa.customerId =
            customer._id;

          visa.passportId =
            customer.passportId ||
            null;

          visa.tripId =
            customer.tripId;

          visa.status = visa.image
            ? "approved"
            : "pending";

          await visa.save();

          customer.visaId =
            visa._id;
        }
      }

      // ---------------------------------------------------
      // TRUE -> FALSE
      // ---------------------------------------------------

      if (
        oldVisaRequired &&
        !newVisaRequired &&
        customer.visaId
      ) {
        await Visa.findByIdAndDelete(
          customer.visaId,
        );

        customer.visaId = null;
      }
    }

    // =====================================================
    // TICKET
    // =====================================================

    if (
      req.body.ticketRequired !==
      undefined
    ) {
      const oldTicketRequired =
        Boolean(
          customer.ticketRequired,
        );

      const newTicketRequired =
        normalizeBoolean(
          req.body.ticketRequired,
          customer.ticketRequired,
        );

      customer.ticketRequired =
        newTicketRequired;

      // ---------------------------------------------------
      // FALSE -> TRUE
      // ---------------------------------------------------

      if (
        !oldTicketRequired &&
        newTicketRequired
      ) {
        let ticket = null;

        if (customer.ticketId) {
          ticket =
            await Ticket.findById(
              customer.ticketId,
            );
        }

        if (!ticket) {
          ticket =
            await Ticket.create({
              customerId:
                customer._id,

              tripId:
                customer.tripId,

              image: "",

              status:
                "pending",
            });

          customer.ticketId =
            ticket._id;
        } else {
          ticket.customerId =
            customer._id;

          ticket.tripId =
            customer.tripId;

          ticket.status =
            ticket.image
              ? "approved"
              : "pending";

          await ticket.save();

          customer.ticketId =
            ticket._id;
        }
      }

      // ---------------------------------------------------
      // TRUE -> FALSE
      // ---------------------------------------------------

      if (
        oldTicketRequired &&
        !newTicketRequired &&
        customer.ticketId
      ) {
        await Ticket.findByIdAndDelete(
          customer.ticketId,
        );

        customer.ticketId = null;
      }
    }

    // =====================================================
    // BASIC FIELDS
    // =====================================================

    const allowedFields = [
      "arFirstName",
      "arLastName",
      "frFirstName",
      "frLastName",
      "confirmed",
    ];

    allowedFields.forEach(
      (field) => {
        if (
          req.body[field] !==
          undefined
        ) {
          customer[field] =
            typeof req.body[field] ===
              "string"
              ? req.body[
                field
              ].trim()
              : req.body[field];
        }
      },
    );

    // =====================================================
    // CUSTOMER NOTES
    // =====================================================

    if (
      req.body.note !== undefined
    ) {
      customer.note =
        cleanNotes(req.body.note);
    }

    // =====================================================
    // PASSPORT ID
    // =====================================================

    if (
      req.body.passportId !==
      undefined
    ) {
      if (
        req.body.passportId ===
        null ||
        req.body.passportId ===
        ""
      ) {
        customer.passportId =
          null;
      } else {
        if (
          !isValidObjectId(
            req.body.passportId,
          )
        ) {
          return res.status(400).json({
            message:
              "Invalid passport ID",
          });
        }

        customer.passportId =
          req.body.passportId;
      }
    }

    // =====================================================
    // VISA ID
    // =====================================================

    if (
      req.body.visaId !== undefined
    ) {
      if (
        req.body.visaId === null ||
        req.body.visaId === ""
      ) {
        customer.visaId = null;
      } else {
        if (
          !isValidObjectId(
            req.body.visaId,
          )
        ) {
          return res.status(400).json({
            message:
              "Invalid visa ID",
          });
        }

        customer.visaId =
          req.body.visaId;
      }
    }

    // =====================================================
    // TICKET ID
    // =====================================================

    if (
      req.body.ticketId !==
      undefined
    ) {
      if (
        req.body.ticketId === null ||
        req.body.ticketId === ""
      ) {
        customer.ticketId = null;
      } else {
        if (
          !isValidObjectId(
            req.body.ticketId,
          )
        ) {
          return res.status(400).json({
            message:
              "Invalid ticket ID",
          });
        }

        customer.ticketId =
          req.body.ticketId;
      }
    }

    // =====================================================
    // UPDATE NEW ACCOUNT PRICES
    //
    // Important:
    // program/agreed prices may have been changed above.
    // Make sure a newly-created account gets the final
    // values.
    // =====================================================

    if (createdAccount) {
      createdAccount.programPrice =
        Number.isFinite(
          Number(
            customer.programPrice,
          ),
        )
          ? Number(
            customer.programPrice,
          )
          : 0;

      createdAccount.agreedPrice =
        Number.isFinite(
          Number(
            customer.agreedPrice,
          ),
        )
          ? Number(
            customer.agreedPrice,
          )
          : 0;

      await createdAccount.save();

      finalAccount =
        createdAccount;
    }

    // =====================================================
    // FINAL ACCOUNT VALIDATION
    // =====================================================

    if (!finalAccount) {
      return res.status(400).json({
        message:
          "Customer's account was not found",
      });
    }

    if (
      !finalAccount.tripId ||
      !customer.tripId ||
      String(
        finalAccount.tripId,
      ) !==
      String(customer.tripId)
    ) {
      return res.status(400).json({
        message:
          "Customer and account must belong to the same trip.",
      });
    }

    // =====================================================
    // SAVE CUSTOMER
    // =====================================================

    await customer.save();

    // =====================================================
    // RECALCULATE OLD ACCOUNT
    // =====================================================

    if (oldAccountId) {
      await recalculateAccountPrices(
        oldAccountId,
      );
    }

    // =====================================================
    // RECALCULATE CURRENT ACCOUNT
    // =====================================================

    if (customer.accountId) {
      await recalculateAccountPrices(
        customer.accountId,
      );
    }

    // =====================================================
    // RELOAD FINAL ACCOUNT
    // =====================================================

    finalAccount =
      await Account.findById(
        customer.accountId,
      );

    // =====================================================
    // AUDIT
    // =====================================================

    await auditCustomerUpdated({
      oldCustomer,
      newCustomer: customer,
      userId: req.user.id,
      description:
        `تم تحديث بيانات المعتمر ${getCustomerName(customer)}.`,
    });

    // =====================================================
    // POPULATE CUSTOMER
    // =====================================================

    const updatedCustomer =
      await populateCustomer(
        customer._id,
      );

    // =====================================================
    // RESPONSE
    // =====================================================

    return res.json({
      customer:
        updatedCustomer,

      accountCreated:
        Boolean(createdAccount),

      account:
        finalAccount,
    });
  } catch (error) {
    console.error(
      "UPDATE CUSTOMER ERROR:",
      error,
    );

    // =====================================================
    // CUSTOM STATUS ERROR
    // =====================================================

    if (error.statusCode) {
      return res.status(
        error.statusCode,
      ).json({
        message:
          error.message,
      });
    }

    // =====================================================
    // MONGOOSE VALIDATION ERROR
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
    // DEFAULT ERROR
    // =====================================================

    return res.status(500).json({
      message:
        error.message ||
        "Failed to update customer.",
    });
  }
};