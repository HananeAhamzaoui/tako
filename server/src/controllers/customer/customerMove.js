const Customer = require("../../models/Customer");
const Account = require("../../models/Account");
const Trip = require("../../models/Trip");
const Room = require("../../models/Room");
const Visa = require("../../models/Visa");
const Ticket = require("../../models/Ticket");
const Passport = require("../../models/Passport");
const Hotel = require("../../models/Hotel");

const {
  isValidObjectId,
  getCustomerName,
  recalculateAccountPrices,
  populateCustomer,
} = require("./customerHelpers");

const {
  auditCustomerMoved,
  auditAccountUpdated,
} = require("../../audits");

// =====================================================
// AUDIT HELPER
// =====================================================

const runAudit = async (auditFunction, data) => {
  try {
    return await auditFunction(data);
  } catch (error) {
    return null;
  }
};

// =====================================================
// ROOM / HOTEL HELPERS
// =====================================================

const getRoomNumber = (room) => {
  return (
    room?.roomNumber ??
    room?.number ??
    room?.roomNo ??
    ""
  );
};

const getHotelName = (room) => {
  if (!room) return "";

  const hotel = room.hotelId || room.hotel || null;

  return hotel?.name || room.hotelName || "";
};

const loadRoomWithHotel = async (roomId) => {
  if (!roomId || !isValidObjectId(roomId)) {
    return null;
  }

  const room = await Room.findById(roomId).lean();

  if (!room) return null;

  const hotelId = room.hotelId || room.hotel;
  let hotel = null;

  if (hotelId) {
    if (
      typeof hotelId === "object" &&
      hotelId.name
    ) {
      hotel = hotelId;
    } else {
      const normalizedHotelId =
        hotelId._id || hotelId;

      if (isValidObjectId(normalizedHotelId)) {
        hotel = await Hotel.findById(
          normalizedHotelId,
        )
          .select("_id name")
          .lean();
      }
    }
  }

  return {
    ...room,
    hotelId: hotel || room.hotelId || null,
    hotel: hotel || room.hotel || null,
  };
};

// =====================================================
// MOVE CUSTOMER / CHANGE ROOM
// =====================================================

exports.moveCustomerTrip = async (req, res) => {
  try {
    const { tripId, roomId } = req.body;

    // =================================================
    // AUTH
    // =================================================

    if (!req.user || !req.user.id) {
      return res.status(401).json({
        message: "Unauthorized",
      });
    }

    const userId = req.user.id;
    const customerId = req.params.id;

    // =================================================
    // VALIDATE CUSTOMER ID
    // =================================================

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

    const originalCustomer = customer.toObject();
    const customerName = getCustomerName(customer);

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

    const newTripName =
      newTrip.name || newTrip.title || "";

    // =================================================
    // VALIDATE DESTINATION ROOM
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
    // VALIDATE ROOM'S TRIP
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
    // SAME TRIP: CHANGE ROOM ONLY
    // =================================================

    if (
      customer.tripId &&
      String(customer.tripId) ===
      String(newTrip._id)
    ) {
      const oldRoom = await loadRoomWithHotel(
        customer.roomId,
      );

      const newRoom = await loadRoomWithHotel(
        destinationRoom._id,
      );

      // Preserve the original room and hotel details
      // before changing the customer's room.
      const oldRoomNumber = getRoomNumber(oldRoom);
      const oldHotelName = getHotelName(oldRoom);

      const newRoomNumber = getRoomNumber(newRoom);
      const newHotelName = getHotelName(newRoom);

      customer.roomId = destinationRoom._id;

      await customer.save();

      // =================================================
      // AUDIT: ROOM CHANGE ONLY
      // No auditCustomerUpdated call here.
      // =================================================

      await runAudit(auditCustomerMoved, {
        oldCustomer: originalCustomer,
        newCustomer: customer,
        userId,
        customerName,
        tripName: newTripName,
        oldRoomNumber,
        oldHotelName,
        newRoomNumber,
        newHotelName,
        tripChanged: false,
      });

      const populatedCustomer = await populateCustomer(
        customer._id,
      );

      return res.status(200).json({
        message: "Customer room updated successfully",
        customer: populatedCustomer,
        movedEntireAccount: false,
        roomChangedOnly: true,
        accountId: customer.accountId || null,
        tripId: newTrip._id,
        roomId: destinationRoom._id,
      });
    }

    // =================================================
    // DIFFERENT TRIP: ACCOUNT REQUIRED
    // =================================================

    if (!customer.accountId) {
      return res.status(400).json({
        message: "Customer does not have an account",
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
        message: "Customer account not found",
      });
    }

    const oldAccountData = account.toObject();

    // =================================================
    // LOAD ALL CUSTOMERS IN ACCOUNT
    // =================================================

    const customersBeforeMove = await Customer.find({
      accountId: account._id,
    });

    if (!customersBeforeMove.length) {
      return res.status(400).json({
        message: "This account has no customers",
      });
    }

    const originalCustomerById = new Map(
      customersBeforeMove.map((accountCustomer) => [
        String(accountCustomer._id),
        accountCustomer.toObject(),
      ]),
    );

    // =================================================
    // LOAD PREVIOUS TRIP NAMES
    // =================================================

    const oldTripIds = [
      ...new Set(
        customersBeforeMove
          .map((accountCustomer) =>
            accountCustomer.tripId
              ? String(accountCustomer.tripId)
              : null,
          )
          .filter(Boolean),
      ),
    ];

    const oldTrips = oldTripIds.length
      ? await Trip.find({
        _id: { $in: oldTripIds },
      }).select("_id name title")
      : [];

    const oldTripNameById = new Map(
      oldTrips.map((trip) => [
        String(trip._id),
        trip.name || trip.title || "",
      ]),
    );

    // =================================================
    // CHECK PASSPORT DUPLICATES
    // =================================================

    const passportIds = customersBeforeMove
      .map((accountCustomer) =>
        accountCustomer.passportId,
      )
      .filter(Boolean);

    if (passportIds.length > 0) {
      const passports = await Passport.find({
        _id: { $in: passportIds },
      }).select("_id number customerId");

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

      // Check duplicates among customers being moved.
      const movingPassportNumbers = new Set();

      for (const passport of passportNumbers) {
        const normalizedNumber = String(
          passport.number,
        ).trim();

        if (
          movingPassportNumbers.has(normalizedNumber)
        ) {
          return res.status(409).json({
            message:
              "رقم جواز السفر مستخدم بالفعل في هذه الرحلة.",
          });
        }

        movingPassportNumbers.add(normalizedNumber);
      }

      // Check passports already assigned to customers
      // in the destination trip, excluding this account.
      const existingCustomersInDestination =
        await Customer.find({
          tripId: newTrip._id,
          passportId: {
            $nin: passportIds,
            $ne: null,
          },
        }).select("_id passportId");

      const existingPassportIds =
        existingCustomersInDestination
          .map((destinationCustomer) =>
            destinationCustomer.passportId,
          )
          .filter(Boolean);

      if (existingPassportIds.length > 0) {
        const existingPassports = await Passport.find({
          _id: { $in: existingPassportIds },
        }).select("_id number");

        const existingNumbers = new Set(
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
            .map((number) => String(number).trim()),
        );

        for (const passport of passportNumbers) {
          const normalizedNumber = String(
            passport.number,
          ).trim();

          if (existingNumbers.has(normalizedNumber)) {
            return res.status(409).json({
              message:
                "رقم جواز السفر مستخدم بالفعل في هذه الرحلة.",
            });
          }
        }
      }
    }

    // =================================================
    // RESOLVE RESPONSIBLE CUSTOMER NAME
    // =================================================

    const responsibleCustomer = customersBeforeMove.find(
      (accountCustomer) =>
        String(accountCustomer._id) ===
        String(account.responsibleCustomerId),
    );

    const responsibleName = responsibleCustomer
      ? getCustomerName(responsibleCustomer)
      : customerName;

    // =================================================
    // SAVE OLD TRIP ID
    // =================================================

    const oldTripId = customer.tripId || null;

    // =================================================
    // UPDATE ACCOUNT TRIP
    // =================================================

    account.tripId = newTrip._id;

    await account.save();

    // =================================================
    // MOVE ALL CUSTOMERS IN THE ACCOUNT
    // =================================================

    for (const accountCustomer of customersBeforeMove) {
      const originalData =
        originalCustomerById.get(
          String(accountCustomer._id),
        );

      const previousTripId =
        originalData?.tripId || null;

      const previousTripName = previousTripId
        ? oldTripNameById.get(
          String(previousTripId),
        ) || ""
        : "";

      // Update the customer.
      accountCustomer.tripId = newTrip._id;
      accountCustomer.roomId = destinationRoom._id;
      accountCustomer.reservationId = null;

      // Add a note about the trip change.
      const oldTripName = previousTripName || "رحلة غير محددة";

      const tripChangeNote =
        `من "\u200E${oldTripName}\u200E" إلى "\u200E${newTripName}\u200E"`;

      if (!Array.isArray(accountCustomer.note)) {
        accountCustomer.note = [];
      }

      accountCustomer.note.push(tripChangeNote);

      await accountCustomer.save();

      // Update associated visa.
      if (accountCustomer.visaId) {
        await Visa.findByIdAndUpdate(
          accountCustomer.visaId,
          { tripId: newTrip._id },
        );
      }

      // Update associated ticket.
      if (accountCustomer.ticketId) {
        await Ticket.findByIdAndUpdate(
          accountCustomer.ticketId,
          { tripId: newTrip._id },
        );
      }

      // =================================================
      // AUDIT: CUSTOMER AND ACCOUNT MOVED TO ANOTHER TRIP
      // Replaces auditCustomerUpdated for this operation.
      // =================================================

      await runAudit(auditCustomerMoved, {
        oldCustomer: originalData,
        newCustomer: accountCustomer,
        userId,
        customerName: getCustomerName(accountCustomer),
        oldTripName: previousTripName,
        newTripName,
        tripName: newTripName,
        tripChanged: true,
      });
    }

    // =================================================
    // RECALCULATE ACCOUNT PRICES
    // =================================================

    await recalculateAccountPrices(account._id);

    // =================================================
    // AUDIT ACCOUNT UPDATE
    // This is separate from the customer movement audit.
    // =================================================

    const updatedAccount = await Account.findById(
      account._id,
    );

    if (updatedAccount) {
      await runAudit(auditAccountUpdated, {
        oldRecord: oldAccountData,
        newRecord: updatedAccount,
        userId,
        context: {
          responsibleName,
          tripName: newTripName,
        },
      });
    }

    // =================================================
    // RELOAD MOVED CUSTOMERS
    // =================================================

    const movedCustomers = await Customer.find({
      accountId: account._id,
      tripId: newTrip._id,
    });

    // =================================================
    // POPULATE INITIATING CUSTOMER
    // =================================================

    const populatedCustomer = await populateCustomer(
      customer._id,
    );

    // =================================================
    // RESPONSE
    // =================================================

    return res.status(200).json({
      message: "Customer account moved successfully",
      customer: populatedCustomer,
      movedEntireAccount: true,
      roomChangedOnly: false,
      accountId: account._id,
      oldTripId,
      newTripId: newTrip._id,
      roomId: destinationRoom._id,
      movedCustomersCount: movedCustomers.length,
    });
  } catch (error) {
    return res.status(error.statusCode || 500).json({
      message:
        error.message || "Failed to move customer",
    });
  }
};