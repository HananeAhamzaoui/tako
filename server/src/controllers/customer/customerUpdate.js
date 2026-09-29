const Customer = require("../../models/Customer");
const Account = require("../../models/Account");
const Program = require("../../models/Program");
const Trip = require("../../models/Trip");
const Room = require("../../models/Room");
const Visa = require("../../models/Visa");
const Ticket = require("../../models/Ticket");
const Source = require("../../models/Source");

const logAudit = require("../../utils/auditLogger");

const {
  isValidObjectId,
  normalizePrice,
  cleanNotes,
  getCustomerName,
  recalculateAccountPrices,
  populateCustomer,
} = require("./customerHelpers");

// =====================================================
// HELPERS
// =====================================================

// Properly convert boolean values coming from frontend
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
//
// Supports:
//
// 1. Existing source
//
//    {
//      sourceId: "..."
//
//    }
//
// 2. New source
//
//    {
//      newSource: {
//        type: "person",
//        name: "qq",
//        phone: ""
//      }
//    }
//
// 3. No source
//
//    {
//      sourceId: null
//    }
//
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
// AUDIT CREATED SOURCE
// =====================================================

const auditCreatedSource = async ({
  source,
  userId,
  description,
}) => {
  if (!source) return;

  await logAudit({
    action: "CREATE",
    entity: "Source",
    entityId: source._id,
    userId,
    description,
    oldData: null,
    newData: source.toObject(),
  });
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
    // LOAD CUSTOMER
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

    const oldData =
      customer.toObject();

    const oldAccountId =
      customer.accountId || null;

    // =====================================================
    // SOURCE
    // =====================================================
    //
    // Existing source:
    //
    // {
    //   sourceId: "..."
    // }
    //
    // New source:
    //
    // {
    //   newSource: {
    //     type: "person",
    //     name: "qq",
    //     phone: ""
    //   }
    // }
    //
    // Remove source:
    //
    // {
    //   sourceId: null
    // }
    //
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

      // IMPORTANT:
      // sourceId belongs to Customer.
      customer.sourceId =
        finalSourceId;

      // Audit newly created source
      if (newSourceDocument) {
        await auditCreatedSource({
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
    // ACCOUNT
    // =====================================================

    let requestedAccount = null;

    if (
      req.body.accountId !== undefined
    ) {
      if (
        req.body.accountId === null ||
        req.body.accountId === ""
      ) {
        return res.status(400).json({
          message:
            "Invalid account ID. Leave accountId unchanged or provide a valid account.",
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
            const price = Number(
              program.price,
            );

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

        // No room = no housing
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

    // No room = no housing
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

      // -----------------------------------------------
      // FALSE -> TRUE
      // -----------------------------------------------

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

              status: "pending",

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

      // -----------------------------------------------
      // TRUE -> FALSE
      // -----------------------------------------------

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

      // -----------------------------------------------
      // FALSE -> TRUE
      // -----------------------------------------------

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

              status: "pending",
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

      // -----------------------------------------------
      // TRUE -> FALSE
      // -----------------------------------------------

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
    // NOTES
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
    // RESERVED CUSTOMER -> CREATE ACCOUNT
    // =====================================================
    //
    // sourceId belongs to Customer.
    //
    // NEVER put sourceId on Account.
    //
    // =====================================================

    let createdAccount = null;

    if (!customer.accountId) {
      if (!customer.tripId) {
        return res.status(400).json({
          message:
            "A reserved customer must have a trip before an account can be created.",
        });
      }

      const accountType =
        req.body.accountType ===
        "solo"
          ? "solo"
          : "family";

      createdAccount =
        new Account({
          type: accountType,

          tripId:
            customer.tripId,

          responsibleCustomerId:
            customer._id,

          phone:
            typeof req.body
              .accountPhone ===
            "string"
              ? req.body.accountPhone.trim()
              : "",

          note:
            typeof req.body
              .accountNote ===
            "string"
              ? req.body.accountNote.trim()
              : "",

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
    // FINAL ACCOUNT VALIDATION
    // =====================================================

    const finalAccount =
      await Account.findById(
        customer.accountId,
      );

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
    // RECALCULATE ACCOUNT
    // =====================================================

    if (oldAccountId) {
      await recalculateAccountPrices(
        oldAccountId,
      );
    }

    if (customer.accountId) {
      await recalculateAccountPrices(
        customer.accountId,
      );
    }

    // =====================================================
    // NEW SNAPSHOT
    // =====================================================

    const newData =
      customer.toObject();

    // =====================================================
    // AUDIT
    // =====================================================

    await logAudit({
      action: "UPDATE",

      entity: "Customer",

      entityId: customer._id,

      userId: req.user.id,

      description: `تم تحديث بيانات المعتمر ${getCustomerName(customer)}.`,

      oldData,

      newData,
    });

    // =====================================================
    // RESPONSE
    // =====================================================

    const updatedCustomer =
      await populateCustomer(
        customer._id,
      );

    return res.json({
      customer:
        updatedCustomer,

      // Helpful when a reservation was converted
      accountCreated:
        Boolean(createdAccount),

      account:
        createdAccount ||
        finalAccount,
    });
  } catch (error) {
    console.error(
      "UPDATE CUSTOMER ERROR:",
      error,
    );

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