const Customer = require("../../models/Customer");
const Account = require("../../models/Account");
const Trip = require("../../models/Trip");
const Room = require("../../models/Room");
const Visa = require("../../models/Visa");
const Ticket = require("../../models/Ticket");

const logAudit = require("../../utils/auditLogger");

const {
  isValidObjectId,
  cleanString,
  buildCustomerUpdateAudit,
  moveEntireAccountToTrip,
  recalculateAccountPrices,
  cleanupOldAccount,
  populateCustomer,
} = require("./customerHelpers");

// =====================================================
// MOVE ONE CUSTOMER
// =====================================================

exports.moveCustomerTrip = async (req, res) => {
  try {
    const {
      tripId,
      roomId,
      accountId,
      createAccount,
      accountType,
      accountPhone,
      accountNote,
    } = req.body;

    // =================================================
    // AUTH
    // =================================================

    if (!req.user || !req.user.id) {
      return res.status(401).json({
        message: "Unauthorized",
      });
    }

    // =================================================
    // VALIDATE CUSTOMER ID
    // =================================================

    const customerId = req.params.id;

    if (!isValidObjectId(customerId)) {
      return res.status(400).json({
        message: "Invalid customer ID",
      });
    }

    // =================================================
    // VALIDATE TRIP
    // =================================================

    if (!tripId || !isValidObjectId(tripId)) {
      return res.status(400).json({
        message: "A valid destination trip is required",
      });
    }

    const newTrip = await Trip.findById(tripId);

    if (!newTrip) {
      return res.status(404).json({
        message: "Destination trip not found",
      });
    }

    // =================================================
    // LOAD CUSTOMER
    // =================================================

    const customer = await Customer.findById(customerId);

    if (!customer) {
      return res.status(404).json({
        message: "Customer not found",
      });
    }

    // =================================================
    // ALREADY IN DESTINATION TRIP
    // =================================================

    if (
      customer.tripId &&
      customer.tripId.toString() === newTrip._id.toString()
    ) {
      return res.status(400).json({
        message: "Customer is already in this trip",
      });
    }

    // =================================================
    // LOAD CURRENT ACCOUNT
    // =================================================

    const oldAccount = customer.accountId
      ? await Account.findById(customer.accountId)
      : null;

    if (!oldAccount) {
      return res.status(400).json({
        message: "Customer does not have an account",
      });
    }

    const oldTripId = customer.tripId;

    // =================================================
    // CASE 1:
    // CUSTOMER IS RESPONSIBLE CUSTOMER
    // MOVE ENTIRE ACCOUNT
    // =================================================

    if (
      oldAccount.responsibleCustomerId &&
      oldAccount.responsibleCustomerId.toString() === customer._id.toString()
    ) {
      const movedCustomers = await moveEntireAccountToTrip({
        account: oldAccount,
        newTrip,
      });

      // -------------------------------------------------
      // OPTIONAL ROOM
      // -------------------------------------------------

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

        if (room.tripId && room.tripId.toString() !== newTrip._id.toString()) {
          return res.status(400).json({
            message: "Room does not belong to the destination trip",
          });
        }

        // Assign room to responsible customer
        customer.roomId = room._id;
        await customer.save();
      }

      // -------------------------------------------------
      // AUDIT
      // -------------------------------------------------

      for (const movedCustomer of movedCustomers || []) {
        await logAudit({
          userId: req.user.id,
          action: "UPDATE",
          entity: "Customer",
          entityId: movedCustomer._id,
          description: `تم نقل العميل إلى رحلة ${newTrip.name || newTrip._id}`,
          metadata: {
            customerId: movedCustomer._id,
            fromTripId: oldTripId,
            toTripId: newTrip._id,

            // SOURCE:
            // Do NOT change sourceId.
            // sourceId belongs to Customer and stays with customer.
          },
        });
      }

      // -------------------------------------------------
      // POPULATE RESULT
      // -------------------------------------------------

      const populatedCustomer = await populateCustomer(customer._id);

      return res.status(200).json({
        message: "Customer account moved successfully",
        customer: populatedCustomer,
        movedEntireAccount: true,
        accountId: oldAccount._id,
      });
    }

    // =================================================
    // CASE 2:
    // CUSTOMER IS NOT RESPONSIBLE CUSTOMER
    // =================================================

    let destinationAccount = null;

    // =================================================
    // CREATE NEW ACCOUNT
    // =================================================

    if (createAccount === true || createAccount === "true") {
      const finalAccountType = accountType === "solo" ? "solo" : "family";

      destinationAccount = new Account({
        type: finalAccountType,

        tripId: newTrip._id,

        responsibleCustomerId: customer._id,

        // SOURCE:
        // DO NOT PUT sourceId HERE.
        // Source belongs to Customer now.

        phone: cleanString(accountPhone) || oldAccount.phone || "",

        note: cleanString(accountNote) || "",

        programPrice: 0,
        agreedPrice: 0,
      });

      await destinationAccount.save();
    }

    // =================================================
    // USE EXISTING ACCOUNT
    // =================================================
    else {
      if (!accountId) {
        return res.status(400).json({
          message:
            "An existing destination account or createAccount=true is required",
        });
      }

      if (!isValidObjectId(accountId)) {
        return res.status(400).json({
          message: "Invalid destination account ID",
        });
      }

      destinationAccount = await Account.findById(accountId);

      if (!destinationAccount) {
        return res.status(404).json({
          message: "Destination account not found",
        });
      }

      // -------------------------------------------------
      // MAKE SURE ACCOUNT BELONGS TO DESTINATION TRIP
      // -------------------------------------------------

      if (
        destinationAccount.tripId &&
        destinationAccount.tripId.toString() !== newTrip._id.toString()
      ) {
        return res.status(400).json({
          message:
            "Destination account does not belong to the destination trip",
        });
      }
    }

    // =================================================
    // SAVE OLD VALUES FOR AUDIT
    // =================================================

    const oldCustomerData = {
      tripId: customer.tripId,
      accountId: customer.accountId,
      roomId: customer.roomId,

      // SOURCE:
      // Keep the customer's source in the audit snapshot.
      sourceId: customer.sourceId || null,
    };

    // =================================================
    // MOVE CUSTOMER
    // =================================================

    customer.accountId = destinationAccount._id;

    customer.tripId = newTrip._id;

    customer.roomId = null;

    customer.reservationId = null;

    // =================================================
    // IMPORTANT:
    // DO NOT TOUCH customer.sourceId
    // =================================================
    //
    // customer.sourceId remains exactly as it was.
    //
    // Example:
    //
    // Old:
    // customer.sourceId = ABC
    //
    // After moving:
    // customer.sourceId = ABC
    //
    // The source follows the customer.
    // =================================================

    await customer.save();

    // =================================================
    // SET RESPONSIBLE CUSTOMER
    // =================================================

    if (!destinationAccount.responsibleCustomerId) {
      destinationAccount.responsibleCustomerId = customer._id;

      await destinationAccount.save();
    }

    // =================================================
    // OPTIONAL ROOM
    // =================================================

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

      if (room.tripId && room.tripId.toString() !== newTrip._id.toString()) {
        return res.status(400).json({
          message: "Room does not belong to the destination trip",
        });
      }

      customer.roomId = room._id;

      await customer.save();
    }

    // =================================================
    // MOVE VISA
    // =================================================

    if (customer.visaId) {
      await Visa.findByIdAndUpdate(
        customer.visaId,
        {
          tripId: newTrip._id,
        },
        {
          new: true,
        },
      );
    }

    // =================================================
    // MOVE TICKET
    // =================================================

    if (customer.ticketId) {
      await Ticket.findByIdAndUpdate(
        customer.ticketId,
        {
          tripId: newTrip._id,
        },
        {
          new: true,
        },
      );
    }

    // =================================================
    // RECALCULATE OLD ACCOUNT
    // =================================================

    if (oldAccount) {
      await recalculateAccountPrices(oldAccount._id);
    }

    // =================================================
    // RECALCULATE NEW ACCOUNT
    // =================================================

    await recalculateAccountPrices(destinationAccount._id);

    // =================================================
    // CLEAN OLD ACCOUNT
    // =================================================

    await cleanupOldAccount(oldAccount._id);

    // =================================================
    // AUDIT
    // =================================================

    const auditChanges = buildCustomerUpdateAudit(oldCustomerData, {
      tripId: customer.tripId,
      accountId: customer.accountId,
      roomId: customer.roomId,

      // SOURCE:
      // sourceId is still the same customer source.
      sourceId: customer.sourceId || null,
    });

    await logAudit({
      userId: req.user.id,
      action: "UPDATE",
      entity: "Customer",
      entityId: customer._id,
      description: `تم نقل العميل إلى رحلة ${newTrip.name || newTrip._id}`,
      metadata: {
        changes: auditChanges,

        fromTripId: oldTripId,
        toTripId: newTrip._id,

        oldAccountId: oldAccount._id,
        newAccountId: destinationAccount._id,

        // SOURCE:
        sourceId: customer.sourceId || null,
      },
    });

    // =================================================
    // RETURN POPULATED CUSTOMER
    // =================================================

    const populatedCustomer = await populateCustomer(customer._id);

    return res.status(200).json({
      message: "Customer moved successfully",

      customer: populatedCustomer,

      account: destinationAccount,

      movedEntireAccount: false,
    });
  } catch (error) {
    console.error("MOVE CUSTOMER TRIP ERROR:", error);

    return res.status(500).json({
      message: "Failed to move customer",
      error: error.message,
    });
  }
};

// =====================================================
// MOVE MANY CUSTOMERS
// =====================================================

exports.moveCustomersMany = async (req, res) => {
  try {
    const { customerIds, tripId, roomId, moveMode } = req.body;

    // =================================================
    // AUTH
    // =================================================

    if (!req.user || !req.user.id) {
      return res.status(401).json({
        message: "Unauthorized",
      });
    }

    // =================================================
    // VALIDATE CUSTOMER IDS
    // =================================================

    if (!Array.isArray(customerIds) || customerIds.length === 0) {
      return res.status(400).json({
        message: "customerIds must be a non-empty array",
      });
    }

    for (const customerId of customerIds) {
      if (!isValidObjectId(customerId)) {
        return res.status(400).json({
          message: `Invalid customer ID: ${customerId}`,
        });
      }
    }

    // Remove duplicates
    const uniqueCustomerIds = [
      ...new Set(customerIds.map((id) => id.toString())),
    ];

    // =================================================
    // VALIDATE TRIP
    // =================================================

    if (!tripId || !isValidObjectId(tripId)) {
      return res.status(400).json({
        message: "A valid destination trip is required",
      });
    }

    const newTrip = await Trip.findById(tripId);

    if (!newTrip) {
      return res.status(404).json({
        message: "Destination trip not found",
      });
    }

    // =================================================
    // VALIDATE MOVE MODE
    // =================================================

    if (!["accounts", "selected"].includes(moveMode)) {
      return res.status(400).json({
        message: "moveMode must be either 'accounts' or 'selected'",
      });
    }

    // =================================================
    // VALIDATE ROOM
    // =================================================

    let destinationRoom = null;

    if (roomId) {
      if (!isValidObjectId(roomId)) {
        return res.status(400).json({
          message: "Invalid room ID",
        });
      }

      destinationRoom = await Room.findById(roomId);

      if (!destinationRoom) {
        return res.status(404).json({
          message: "Room not found",
        });
      }

      if (
        destinationRoom.tripId &&
        destinationRoom.tripId.toString() !== newTrip._id.toString()
      ) {
        return res.status(400).json({
          message: "Room does not belong to destination trip",
        });
      }
    }

    // =================================================
    // LOAD CUSTOMERS
    // =================================================

    const customers = await Customer.find({
      _id: {
        $in: uniqueCustomerIds,
      },
    });

    if (customers.length !== uniqueCustomerIds.length) {
      return res.status(404).json({
        message: "One or more customers were not found",
      });
    }

    // =================================================
    // CHECK ALREADY IN DESTINATION
    // =================================================

    const alreadyInDestination = customers.filter(
      (customer) =>
        customer.tripId &&
        customer.tripId.toString() === newTrip._id.toString(),
    );

    if (alreadyInDestination.length > 0) {
      return res.status(400).json({
        message:
          "One or more selected customers are already in the destination trip",
        customerIds: alreadyInDestination.map((customer) => customer._id),
      });
    }

    // =================================================
    // LOAD ACCOUNTS
    // =================================================

    const accountIds = [
      ...new Set(
        customers
          .filter((customer) => customer.accountId)
          .map((customer) => customer.accountId.toString()),
      ),
    ];

    const accounts = await Account.find({
      _id: {
        $in: accountIds,
      },
    });

    const accountsMap = new Map(
      accounts.map((account) => [account._id.toString(), account]),
    );

    // =================================================
    // GROUP CUSTOMERS BY ACCOUNT
    // =================================================

    const customersByAccount = new Map();

    for (const customer of customers) {
      const accountKey = customer.accountId
        ? customer.accountId.toString()
        : "NO_ACCOUNT";

      if (!customersByAccount.has(accountKey)) {
        customersByAccount.set(accountKey, []);
      }

      customersByAccount.get(accountKey).push(customer);
    }

    const movedCustomers = [];
    const movedAccounts = [];
    const createdAccounts = [];

    // =================================================
    // PROCESS EACH ACCOUNT
    // =================================================

    for (const [
      accountKey,
      selectedFromAccount,
    ] of customersByAccount.entries()) {
      // =================================================
      // CUSTOMERS WITHOUT ACCOUNT
      // =================================================

      if (accountKey === "NO_ACCOUNT") {
        return res.status(400).json({
          message: "One or more selected customers do not have an account",
        });
      }

      const account = accountsMap.get(accountKey);

      if (!account) {
        return res.status(400).json({
          message: "One or more selected customers have an invalid account",
        });
      }

      // =================================================
      // ALL CUSTOMERS FROM THIS ACCOUNT
      // =================================================

      const allAccountCustomers = await Customer.find({
        accountId: account._id,
      });

      const selectedIds = new Set(
        selectedFromAccount.map((customer) => customer._id.toString()),
      );

      const allSelected =
        allAccountCustomers.length === selectedFromAccount.length &&
        allAccountCustomers.every((customer) =>
          selectedIds.has(customer._id.toString()),
        );

      // =================================================
      // MOVE ENTIRE ACCOUNT
      // =================================================

      if (moveMode === "accounts" || allSelected) {
        const oldTripId = selectedFromAccount[0].tripId;

        const result = await moveEntireAccountToTrip({
          account,
          newTrip,
        });

        // -------------------------------------------------
        // ROOM
        // -------------------------------------------------

        if (destinationRoom) {
          await Customer.updateMany(
            {
              accountId: account._id,
              tripId: newTrip._id,
            },
            {
              $set: {
                roomId: destinationRoom._id,
              },
            },
          );
        }

        // -------------------------------------------------
        // VISA + TICKET
        // -------------------------------------------------

        const movedAccountCustomers = await Customer.find({
          accountId: account._id,
          tripId: newTrip._id,
        });

        for (const customer of movedAccountCustomers) {
          if (customer.visaId) {
            await Visa.findByIdAndUpdate(customer.visaId, {
              tripId: newTrip._id,
            });
          }

          if (customer.ticketId) {
            await Ticket.findByIdAndUpdate(customer.ticketId, {
              tripId: newTrip._id,
            });
          }

          // SOURCE:
          // Nothing changes here.
          // customer.sourceId stays exactly the same.

          movedCustomers.push(customer);
        }

        movedAccounts.push(account);

        // -------------------------------------------------
        // AUDIT
        // -------------------------------------------------

        for (const customer of movedAccountCustomers) {
          await logAudit({
            userId: req.user.id,
            action: "UPDATE",
            entity: "Customer",
            entityId: customer._id,
            description: `تم نقل العميل إلى رحلة ${newTrip.name || newTrip._id}`,
            metadata: {
              fromTripId: oldTripId,
              toTripId: newTrip._id,
              accountId: account._id,

              // SOURCE:
              sourceId: customer.sourceId || null,
            },
          });
        }

        continue;
      }

      // =================================================
      // MOVE ONLY SELECTED CUSTOMERS
      // =================================================

      const destinationAccount = new Account({
        type: account.type === "solo" ? "solo" : "family",

        tripId: newTrip._id,

        responsibleCustomerId: selectedFromAccount[0]._id,

        // SOURCE:
        // IMPORTANT:
        // Do NOT copy account.sourceId.
        //
        // sourceId belongs to each Customer.
        // Each moved customer keeps its own sourceId.

        phone: account.phone || "",

        note: account.note || "",

        programPrice: 0,
        agreedPrice: 0,
      });

      await destinationAccount.save();

      createdAccounts.push(destinationAccount);

      // =================================================
      // MOVE SELECTED CUSTOMERS
      // =================================================

      for (const customer of selectedFromAccount) {
        const oldTripId = customer.tripId;
        const oldAccountId = customer.accountId;

        customer.accountId = destinationAccount._id;

        customer.tripId = newTrip._id;

        customer.roomId = destinationRoom ? destinationRoom._id : null;

        customer.reservationId = null;

        // =================================================
        // SOURCE:
        // NEVER CHANGE customer.sourceId
        // =================================================
        //
        // It remains attached to this customer.
        //
        // Example:
        //
        // customer.sourceId = ABC
        //
        // after moving:
        //
        // customer.sourceId = ABC
        // =================================================

        await customer.save();

        // -------------------------------------------------
        // VISA
        // -------------------------------------------------

        if (customer.visaId) {
          await Visa.findByIdAndUpdate(customer.visaId, {
            tripId: newTrip._id,
          });
        }

        // -------------------------------------------------
        // TICKET
        // -------------------------------------------------

        if (customer.ticketId) {
          await Ticket.findByIdAndUpdate(customer.ticketId, {
            tripId: newTrip._id,
          });
        }

        // -------------------------------------------------
        // AUDIT
        // -------------------------------------------------

        await logAudit({
          userId: req.user.id,
          action: "UPDATE",
          entity: "Customer",
          entityId: customer._id,
          description: `تم نقل العميل إلى رحلة ${newTrip.name || newTrip._id}`,
          metadata: {
            fromTripId: oldTripId,
            toTripId: newTrip._id,

            oldAccountId,
            newAccountId: destinationAccount._id,

            // SOURCE:
            sourceId: customer.sourceId || null,
          },
        });

        movedCustomers.push(customer);
      }

      // =================================================
      // RECALCULATE NEW ACCOUNT
      // =================================================

      await recalculateAccountPrices(destinationAccount._id);

      // =================================================
      // RECALCULATE OLD ACCOUNT
      // =================================================

      await recalculateAccountPrices(account._id);

      // =================================================
      // CLEAN OLD ACCOUNT
      // =================================================

      await cleanupOldAccount(account._id);
    }

    // =================================================
    // RETURN POPULATED CUSTOMERS
    // =================================================

    const populatedCustomers = [];

    for (const customer of movedCustomers) {
      const populated = await populateCustomer(customer._id);

      if (populated) {
        populatedCustomers.push(populated);
      }
    }

    // =================================================
    // RESPONSE
    // =================================================

    return res.status(200).json({
      message: "Customers moved successfully",

      movedCount: movedCustomers.length,

      movedCustomers: populatedCustomers,

      movedAccounts: movedAccounts.map((account) => account._id),

      createdAccounts: createdAccounts.map((account) => account._id),
    });
  } catch (error) {
    console.error("MOVE CUSTOMERS MANY ERROR:", error);

    return res.status(500).json({
      message: "Failed to move customers",
      error: error.message,
    });
  }
};
