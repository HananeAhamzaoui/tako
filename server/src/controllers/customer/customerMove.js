const Customer = require("../../models/Customer");
const Account = require("../../models/Account");
const Trip = require("../../models/Trip");
const Room = require("../../models/Room");
const Visa = require("../../models/Visa");
const Ticket = require("../../models/Ticket");
const Passport = require("../../models/Passport");

const {
  isValidObjectId,
  recalculateAccountPrices,
  populateCustomer,
} = require("./customerHelpers");

const {
  auditCustomerMoved,
} = require("./customerAudit");

// =====================================================
// MOVE ONE CUSTOMER / CHANGE ROOM
// =====================================================

exports.moveCustomerTrip = async (req, res) => {
  try {
    const {
      tripId,
      roomId,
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
    // CUSTOMER ID
    // =================================================

    const customerId = req.params.id;

    if (!isValidObjectId(customerId)) {
      return res.status(400).json({
        message: "Invalid customer ID",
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
    // VALIDATE DESTINATION TRIP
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
    // VALIDATE ROOM
    // =================================================

    if (!roomId || !isValidObjectId(roomId)) {
      return res.status(400).json({
        message: "A valid destination room is required",
      });
    }

    const destinationRoom = await Room.findById(roomId);

    if (!destinationRoom) {
      return res.status(404).json({
        message: "Room not found",
      });
    }

    // =================================================
    // ROOM MUST BELONG TO DESTINATION TRIP
    // =================================================

    if (
      !destinationRoom.tripId ||
      String(destinationRoom.tripId) !==
      String(newTrip._id)
    ) {
      return res.status(400).json({
        message:
          "Room does not belong to the destination trip",
      });
    }

    // =================================================
    // SAME TRIP = CHANGE ROOM ONLY
    // =================================================

    if (
      customer.tripId &&
      String(customer.tripId) ===
      String(newTrip._id)
    ) {
      customer.roomId = destinationRoom._id;

      await customer.save();

      const populatedCustomer =
        await populateCustomer(customer._id);

      return res.status(200).json({
        message:
          "Customer room updated successfully",

        customer: populatedCustomer,

        movedEntireAccount: false,

        roomChangedOnly: true,

        accountId:
          customer.accountId || null,

        tripId: newTrip._id,

        roomId: destinationRoom._id,
      });
    }

    // =================================================
    // CUSTOMER MUST HAVE ACCOUNT
    // =================================================

    if (!customer.accountId) {
      return res.status(400).json({
        message:
          "Customer does not have an account",
      });
    }

    // =================================================
    // LOAD ACCOUNT
    // =================================================

    const account = await Account.findById(
      customer.accountId,
    );

    if (!account) {
      return res.status(400).json({
        message:
          "Customer account not found",
      });
    }

    // =================================================
    // LOAD ALL ACCOUNT CUSTOMERS
    // =================================================

    const customersBeforeMove =
      await Customer.find({
        accountId: account._id,
      });

    if (!customersBeforeMove.length) {
      return res.status(400).json({
        message:
          "This account has no customers",
      });
    }

    // =================================================
    // CHECK PASSPORT DUPLICATES IN DESTINATION TRIP
    // =================================================

    const passportIds = customersBeforeMove
      .map((accountCustomer) =>
        accountCustomer.passportId,
      )
      .filter(Boolean);

    if (passportIds.length > 0) {
      const passports = await Passport.find({
        _id: {
          $in: passportIds,
        },
      }).select(
        "_id number customerId",
      );

      // =================================================
      // GET NON-EMPTY PASSPORT NUMBERS
      // =================================================

      const passportNumbers = passports
        .map((passport) => ({
          passportId: passport._id,
          number:
            typeof passport.number === "string"
              ? passport.number.trim()
              : passport.number,
        }))
        .filter(
          (passport) =>
            passport.number !== undefined &&
            passport.number !== null &&
            String(passport.number).trim() !== "",
        );

      // =================================================
      // CHECK DUPLICATES BETWEEN CUSTOMERS BEING MOVED
      // =================================================

      const movingPassportNumbers = new Set();

      for (const passport of passportNumbers) {
        const normalizedNumber =
          String(passport.number).trim();

        if (
          movingPassportNumbers.has(
            normalizedNumber,
          )
        ) {
          return res.status(409).json({
            message:
              "رقم جواز السفر مستخدم بالفعل في هذه الرحلة.",
          });
        }

        movingPassportNumbers.add(
          normalizedNumber,
        );
      }

      // =================================================
      // CHECK PASSPORTS ALREADY IN DESTINATION TRIP
      // =================================================

      const existingCustomersInDestination =
        await Customer.find({
          tripId: newTrip._id,

          passportId: {
            $nin: passportIds,
            $ne: null,
          },
        }).select(
          "_id passportId",
        );

      const existingPassportIds =
        existingCustomersInDestination
          .map(
            (destinationCustomer) =>
              destinationCustomer.passportId,
          )
          .filter(Boolean);

      if (existingPassportIds.length > 0) {
        const existingPassports =
          await Passport.find({
            _id: {
              $in: existingPassportIds,
            },
          }).select(
            "_id number",
          );

        const existingNumbers =
          new Set(
            existingPassports
              .map((passport) =>
                typeof passport.number === "string"
                  ? passport.number.trim()
                  : passport.number,
              )
              .filter(
                (number) =>
                  number !== undefined &&
                  number !== null &&
                  String(number).trim() !== "",
              )
              .map((number) =>
                String(number).trim(),
              ),
          );

        for (const passport of passportNumbers) {
          const normalizedNumber =
            String(passport.number).trim();

          if (
            existingNumbers.has(
              normalizedNumber,
            )
          ) {
            return res.status(409).json({
              message:
                "رقم جواز السفر مستخدم بالفعل في هذه الرحلة.",
            });
          }
        }
      }
    }

    // =================================================
    // SAVE OLD TRIP
    // =================================================

    const oldTripId =
      customer.tripId || null;

    // =================================================
    // MOVE ACCOUNT
    // =================================================

    account.tripId = newTrip._id;

    await account.save();

    // =================================================
    // MOVE ALL CUSTOMERS IN ACCOUNT
    // =================================================

    for (
      const accountCustomer of
      customersBeforeMove
    ) {
      accountCustomer.tripId =
        newTrip._id;

      accountCustomer.roomId =
        destinationRoom._id;

      accountCustomer.reservationId =
        null;

      await accountCustomer.save();

      // =================================================
      // MOVE VISA
      // =================================================

      if (accountCustomer.visaId) {
        await Visa.findByIdAndUpdate(
          accountCustomer.visaId,
          {
            tripId: newTrip._id,
          },
        );
      }

      // =================================================
      // MOVE TICKET
      // =================================================

      if (accountCustomer.ticketId) {
        await Ticket.findByIdAndUpdate(
          accountCustomer.ticketId,
          {
            tripId: newTrip._id,
          },
        );
      }
    }

    // =================================================
    // RECALCULATE ACCOUNT
    // =================================================

    await recalculateAccountPrices(
      account._id,
    );

    // =================================================
    // RELOAD MOVED CUSTOMERS
    // =================================================

    const movedCustomers =
      await Customer.find({
        accountId: account._id,
        tripId: newTrip._id,
      });

    // =================================================
    // AUDIT EVERY MOVED CUSTOMER
    // =================================================

    for (
      const movedCustomer of
      movedCustomers
    ) {
      const oldCustomer =
        customersBeforeMove.find(
          (item) =>
            String(item._id) ===
            String(movedCustomer._id),
        );

      if (!oldCustomer) {
        continue;
      }

      const newCustomer =
        await Customer.findById(
          movedCustomer._id,
        );

      if (!newCustomer) {
        continue;
      }

      await auditCustomerMoved({
        oldCustomer,

        newCustomer,

        userId: req.user.id,

        description:
          `تم نقل العميل إلى رحلة ${newTrip.name ||
          newTrip._id
          }`,
      });
    }

    // =================================================
    // POPULATE INITIATING CUSTOMER
    // =================================================

    const populatedCustomer =
      await populateCustomer(
        customer._id,
      );

    // =================================================
    // RESPONSE
    // =================================================

    return res.status(200).json({
      message:
        "Customer account moved successfully",

      customer:
        populatedCustomer,

      movedEntireAccount: true,

      roomChangedOnly: false,

      accountId:
        account._id,

      oldTripId,

      newTripId:
        newTrip._id,

      roomId:
        destinationRoom._id,

      movedCustomersCount:
        movedCustomers.length,
    });
  } catch (error) {
    console.error(
      "MOVE CUSTOMER TRIP ERROR:",
      error,
    );

    return res.status(
      error.statusCode || 500,
    ).json({
      message:
        error.message ||
        "Failed to move customer",
    });
  }
};