const mongoose = require("mongoose");

const Account = require("../models/Account");
const Customer = require("../models/Customer");
const Payment = require("../models/Payment");
const Visa = require("../models/Visa");
const Ticket = require("../models/Ticket");
const Trip = require("../models/Trip");
const Room = require("../models/Room");

const logAudit = require("../utils/auditLogger");

// =====================================================
// HELPERS
// =====================================================

const isValidObjectId = (id) =>
  mongoose.Types.ObjectId.isValid(id);

const cleanString = (value) =>
  typeof value === "string" ? value.trim() : "";

const cleanNotes = (value) => {
  if (Array.isArray(value)) {
    return value
      .filter((item) => typeof item === "string")
      .map((item) => item.trim())
      .filter(Boolean);
  }

  if (
    typeof value === "string" &&
    value.trim()
  ) {
    return [value.trim()];
  }

  return [];
};

// =====================================================
// ACCOUNT AUDIT HELPERS
// =====================================================

const getAccountTypeName = (type) => {
  return type === "solo" ? "الفردي" : "العائلي";
};

const getCustomerName = (customer) => {
  if (!customer) {
    return "غير محدد";
  }

  const frName = [
    cleanString(customer.frFirstName),
    cleanString(customer.frLastName),
  ]
    .filter(Boolean)
    .join(" ");

  if (frName) {
    return frName;
  }

  const arName = [
    cleanString(customer.arFirstName),
    cleanString(customer.arLastName),
  ]
    .filter(Boolean)
    .join(" ");

  if (arName) {
    return arName;
  }

  return "غير محدد";
};

const getAccountAuditName = (
  account,
  responsibleCustomer = null,
) => {
  const accountType = getAccountTypeName(
    account.type,
  );

  const responsibleName = responsibleCustomer
    ? getCustomerName(responsibleCustomer)
    : "غير محدد";

  return `الحساب ${accountType}، المسؤول عنه ${responsibleName}`;
};

// =====================================================
// RECALCULATE ACCOUNT PRICES
// =====================================================

async function recalculateAccountPrices(accountId) {
  if (!accountId) {
    return {
      programPrice: 0,
      agreedPrice: 0,
    };
  }

  const customers = await Customer.find({
    accountId,
  });

  const programPrice = customers.reduce(
    (total, customer) =>
      total +
      (Number(customer.programPrice) || 0),
    0,
  );

  const agreedPrice = customers.reduce(
    (total, customer) =>
      total +
      (Number(customer.agreedPrice) || 0),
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
    },
  );

  return {
    programPrice,
    agreedPrice,
  };
}

// =====================================================
// BUILD ACCOUNTS RESULT
// =====================================================

async function buildAccountsResult(
  accounts,
  tripId = null,
) {
  const result = [];

  for (const account of accounts) {
    // =================================================
    // CUSTOMERS
    // =================================================
    //
    // IMPORTANT:
    //
    // sourceId belongs to Customer.
    //
    // We populate:
    //
    // customer.sourceId
    //
    // NOT:
    //
    // account.sourceId
    //
    // =================================================

    const customers = await Customer.find({
      accountId: account._id,
    })
      .populate("programId")
      .populate("sourceId")
      .populate({
        path: "roomId",
        populate: {
          path: "hotelId",
        },
      })
      .populate("visaId")
      .populate("ticketId")
      .sort({
        createdAt: 1,
      });

    const totalCustomers =
      customers.length;

    const customersWithRoom =
      customers.filter(
        (customer) => customer.roomId,
      ).length;

    let accommodationStatus = "none";

    if (customersWithRoom === 0) {
      accommodationStatus = "none";
    } else if (
      customersWithRoom < totalCustomers
    ) {
      accommodationStatus = "partial";
    } else {
      accommodationStatus = "complete";
    }

    // =================================================
    // PAYMENTS
    // =================================================

    const payments = await Payment.find({
      accountId: account._id,
    });

    const totalPaid = payments.reduce(
      (total, payment) =>
        total +
        (Number(payment.amount) || 0),
      0,
    );

    // =================================================
    // PRICES
    // =================================================

    const totalProgramPrice =
      customers.reduce(
        (total, customer) =>
          total +
          (Number(customer.programPrice) || 0),
        0,
      );

    const totalAgreedPrice =
      customers.reduce(
        (total, customer) =>
          total +
          (Number(customer.agreedPrice) || 0),
        0,
      );

    const remaining =
      totalAgreedPrice - totalPaid;

    const paymentStatus =
      remaining < 0
        ? "credit"
        : remaining === 0
          ? "paid"
          : "remaining";

    result.push({
      ...account.toObject(),

      note: cleanNotes(account.note),

      customers,

      totalCustomers,

      customersWithRoom,

      accommodationStatus,

      totalPaid,

      totalProgramPrice,

      totalAgreedPrice,

      remaining,

      paymentStatus,

      isFullyPaid: remaining === 0,
    });
  }

  return result;
}

// =====================================================
// GET ALL ACCOUNTS
// =====================================================

exports.getAccounts = async (req, res) => {
  try {
    const filter = {};

    if (req.query.tripId) {
      if (
        !isValidObjectId(
          req.query.tripId,
        )
      ) {
        return res.status(400).json({
          message: "معرف الرحلة غير صالح.",
        });
      }

      filter.tripId = req.query.tripId;
    }

    const accounts = await Account.find(
      filter,
    )
      .populate("responsibleCustomerId")
      .populate("tripId")
      .sort({
        createdAt: -1,
      });

    const result =
      await buildAccountsResult(
        accounts,
        req.query.tripId || null,
      );

    res.json(result);
  } catch (error) {
    console.error(
      "GET ACCOUNTS ERROR:",
      error,
    );

    res.status(500).json({
      message:
        "حدث خطأ أثناء تحميل الحسابات.",
    });
  }
};

// =====================================================
// GET ACCOUNTS BY TRIP
// =====================================================

exports.getAccountsByTrip = async (
  req,
  res,
) => {
  try {
    const { tripId } = req.params;

    if (!isValidObjectId(tripId)) {
      return res.status(400).json({
        message: "معرف الرحلة غير صالح.",
      });
    }

    const trip =
      await Trip.findById(tripId);

    if (!trip) {
      return res.status(404).json({
        message: "الرحلة غير موجودة.",
      });
    }

    const accounts =
      await Account.find({
        tripId,
      })
        .populate("responsibleCustomerId")
        .populate("tripId")
        .sort({
          createdAt: -1,
        });

    const result =
      await buildAccountsResult(
        accounts,
        tripId,
      );

    res.json(result);
  } catch (error) {
    console.error(
      "GET ACCOUNTS BY TRIP ERROR:",
      error,
    );

    res.status(500).json({
      message:
        "حدث خطأ أثناء تحميل حسابات الرحلة.",
    });
  }
};

// =====================================================
// GET ONE ACCOUNT
// =====================================================

exports.getAccount = async (
  req,
  res,
) => {
  try {
    const { id } = req.params;

    if (!isValidObjectId(id)) {
      return res.status(400).json({
        message: "معرف الحساب غير صالح.",
      });
    }

    const account =
      await Account.findById(id)
        .populate("responsibleCustomerId")
        .populate("tripId");

    if (!account) {
      return res.status(404).json({
        message: "الحساب غير موجود.",
      });
    }

    const result =
      await buildAccountsResult([
        account,
      ]);

    res.json(result[0]);
  } catch (error) {
    console.error(
      "GET ACCOUNT ERROR:",
      error,
    );

    res.status(500).json({
      message:
        "حدث خطأ أثناء تحميل الحساب.",
    });
  }
};

// =====================================================
// CREATE ACCOUNT
// =====================================================

exports.createAccount = async (
  req,
  res,
) => {
  try {
    const {
      type,
      tripId,
      responsibleCustomerId,
      phone,
      note,
    } = req.body;

    // =================================================
    // TRIP
    // =================================================

    if (
      tripId &&
      !isValidObjectId(tripId)
    ) {
      return res.status(400).json({
        message: "معرف الرحلة غير صالح.",
      });
    }

    if (
      tripId &&
      !(await Trip.exists({
        _id: tripId,
      }))
    ) {
      return res.status(404).json({
        message: "الرحلة غير موجودة.",
      });
    }

    // =================================================
    // RESPONSIBLE CUSTOMER
    // =================================================

    if (responsibleCustomerId) {
      if (
        !isValidObjectId(
          responsibleCustomerId,
        )
      ) {
        return res.status(400).json({
          message:
            "معرف العميل المسؤول غير صالح.",
        });
      }

      const responsibleCustomer =
        await Customer.findById(
          responsibleCustomerId,
        );

      if (!responsibleCustomer) {
        return res.status(404).json({
          message:
            "العميل المسؤول غير موجود.",
        });
      }

      if (
        tripId &&
        responsibleCustomer.tripId &&
        String(
          responsibleCustomer.tripId,
        ) !== String(tripId)
      ) {
        return res.status(400).json({
          message:
            "العميل المسؤول لا ينتمي إلى هذه الرحلة.",
        });
      }
    }

    // =================================================
    // CREATE ACCOUNT
    // =================================================
    //
    // IMPORTANT:
    //
    // NO sourceId here.
    //
    // Source belongs to Customer.
    //
    // =================================================

    const account =
      await Account.create({
        type:
          type === "solo"
            ? "solo"
            : "family",

        tripId: tripId || null,

        responsibleCustomerId:
          responsibleCustomerId || null,

        phone: cleanString(phone),

        note: cleanNotes(note),
      });

    // =================================================
    // AUDIT DATA
    // =================================================

    const responsibleCustomer =
      account.responsibleCustomerId
        ? await Customer.findById(
          account.responsibleCustomerId,
        )
        : null;

    const accountAuditName =
      getAccountAuditName(
        account,
        responsibleCustomer,
      );

    // =================================================
    // AUDIT
    // =================================================

    await logAudit({
      action: "CREATE",

      entity: "Account",

      entityId: account._id,

      userId: req.user.id,

      description: `تم إنشاء ${accountAuditName}.`,

      oldData: null,

      newData: account.toObject(),
    });

    // =================================================
    // POPULATE
    // =================================================

    const populated =
      await Account.findById(
        account._id,
      )
        .populate(
          "responsibleCustomerId",
        )
        .populate("tripId");

    const result =
      await buildAccountsResult([
        populated,
      ]);

    res.status(201).json(result[0]);
  } catch (error) {
    console.error(
      "CREATE ACCOUNT ERROR:",
      error,
    );

    res.status(500).json({
      message:
        "حدث خطأ أثناء إنشاء الحساب.",
    });
  }
};

// =====================================================
// MOVE ACCOUNT TRIP
// =====================================================

exports.moveAccountTrip = async (
  req,
  res,
) => {
  try {
    const { id } = req.params;

    const {
      tripId,
      roomId,
      customerId,
    } = req.body;

    // =================================================
    // VALIDATE ACCOUNT ID
    // =================================================

    if (!isValidObjectId(id)) {
      return res.status(400).json({
        message: "معرف الحساب غير صالح.",
      });
    }

    // =================================================
    // VALIDATE DESTINATION TRIP
    // =================================================

    if (!isValidObjectId(tripId)) {
      return res.status(400).json({
        message:
          "معرف الرحلة الجديدة غير صالح.",
      });
    }

    const destinationTrip =
      await Trip.findById(tripId);

    if (!destinationTrip) {
      return res.status(404).json({
        message:
          "الرحلة الجديدة غير موجودة.",
      });
    }

    // =================================================
    // FIND ACCOUNT
    // =================================================

    const account =
      await Account.findById(id);

    if (!account) {
      return res.status(404).json({
        message: "الحساب غير موجود.",
      });
    }

    // =================================================
    // CHECK SAME TRIP
    // =================================================

    if (
      account.tripId &&
      String(account.tripId) ===
      String(tripId)
    ) {
      return res.status(400).json({
        message:
          "الحساب موجود بالفعل في هذه الرحلة.",
      });
    }

    // =================================================
    // GET ACCOUNT CUSTOMERS
    // =================================================

    const customers =
      await Customer.find({
        accountId: account._id,
      });

    if (customers.length === 0) {
      return res.status(400).json({
        message:
          "لا يمكن نقل حساب لا يحتوي على عملاء.",
      });
    }

    // =================================================
    // SELECT CUSTOMER
    // =================================================

    let selectedCustomer = null;

    if (customerId) {
      if (!isValidObjectId(customerId)) {
        return res.status(400).json({
          message:
            "معرف العميل غير صالح.",
        });
      }

      selectedCustomer =
        customers.find(
          (customer) =>
            String(customer._id) ===
            String(customerId),
        );

      if (!selectedCustomer) {
        return res.status(400).json({
          message:
            "العميل لا ينتمي إلى هذا الحساب.",
        });
      }
    } else if (
      account.responsibleCustomerId
    ) {
      selectedCustomer =
        customers.find(
          (customer) =>
            String(customer._id) ===
            String(
              account.responsibleCustomerId,
            ),
        );
    }

    // =================================================
    // DESTINATION ROOM
    // =================================================

    let destinationRoom = null;

    if (roomId) {
      if (!isValidObjectId(roomId)) {
        return res.status(400).json({
          message:
            "معرف الغرفة غير صالح.",
        });
      }

      destinationRoom =
        await Room.findById(roomId);

      if (!destinationRoom) {
        return res.status(404).json({
          message:
            "الغرفة الجديدة غير موجودة.",
        });
      }

      if (
        !destinationRoom.tripId ||
        String(
          destinationRoom.tripId,
        ) !== String(tripId)
      ) {
        return res.status(400).json({
          message:
            "الغرفة لا تنتمي إلى الرحلة الجديدة.",
        });
      }
    }

    // =================================================
    // OLD DATA FOR AUDIT
    // =================================================

    const oldData = {
      account: account.toObject(),

      customers: customers.map(
        (customer) =>
          customer.toObject(),
      ),
    };

    // =================================================
    // MOVE ACCOUNT
    // =================================================

    account.tripId = tripId;

    await account.save();

    // =================================================
    // MOVE ALL CUSTOMERS
    // =================================================

    for (const customer of customers) {
      customer.tripId = tripId;

      customer.roomId =
        destinationRoom
          ? destinationRoom._id
          : null;

      customer.reservationId = null;

      // =================================================
      // SOURCE
      // =================================================
      //
      // DO NOT CHANGE customer.sourceId.
      //
      // The source belongs to the customer and
      // follows the customer when the account moves.
      //
      // =================================================

      await customer.save();

      // -----------------------------------------------
      // MOVE VISA
      // -----------------------------------------------

      if (customer.visaId) {
        await Visa.findByIdAndUpdate(
          customer.visaId,
          {
            tripId,
          },
        );
      }

      // -----------------------------------------------
      // MOVE TICKET
      // -----------------------------------------------

      if (customer.ticketId) {
        await Ticket.findByIdAndUpdate(
          customer.ticketId,
          {
            tripId,
          },
        );
      }
    }

    // =================================================
    // RECALCULATE ACCOUNT PRICES
    // =================================================

    await recalculateAccountPrices(
      account._id,
    );

    // =================================================
    // NEW DATA FOR AUDIT
    // =================================================

    const updatedCustomers =
      await Customer.find({
        accountId: account._id,
      });

    const newData = {
      account: account.toObject(),

      customers:
        updatedCustomers.map(
          (customer) =>
            customer.toObject(),
        ),
    };

    // =================================================
    // AUDIT
    // =================================================

    const responsibleCustomer =
      account.responsibleCustomerId
        ? await Customer.findById(
          account.responsibleCustomerId,
        )
        : null;

    const accountAuditName =
      getAccountAuditName(
        account,
        responsibleCustomer,
      );

    const tripName =
      cleanString(destinationTrip.name) ||
      "رحلة غير محددة";

    await logAudit({
      action: "UPDATE",

      entity: "Account",

      entityId: account._id,

      userId: req.user.id,

      description: `تم نقل ${accountAuditName} إلى رحلة ${tripName}.`,

      oldData,

      newData,
    });

    // =================================================
    // POPULATE RESULT
    // =================================================

    const populated =
      await Account.findById(
        account._id,
      )
        .populate(
          "responsibleCustomerId",
        )
        .populate("tripId");

    const result =
      await buildAccountsResult([
        populated,
      ]);

    // =================================================
    // RESPONSE
    // =================================================

    res.json({
      ...result[0],

      move: {
        customerId:
          selectedCustomer?._id ||
          null,

        roomId:
          destinationRoom?._id ||
          null,

        allCustomersAssignedToRoom:
          Boolean(destinationRoom),
      },
    });
  } catch (error) {
    console.error(
      "MOVE ACCOUNT ERROR:",
      error,
    );

    res.status(500).json({
      message:
        "حدث خطأ أثناء نقل الحساب إلى الرحلة.",
    });
  }
};

// =====================================================
// UPDATE ACCOUNT
// =====================================================

exports.updateAccount = async (
  req,
  res,
) => {
  try {
    const { id } = req.params;

    if (!isValidObjectId(id)) {
      return res.status(400).json({
        message: "معرف الحساب غير صالح.",
      });
    }

    const account =
      await Account.findById(id);

    if (!account) {
      return res.status(404).json({
        message: "الحساب غير موجود.",
      });
    }

    // =================================================
    // TRIP CANNOT BE CHANGED HERE
    // =================================================

    if (
      req.body.tripId !== undefined &&
      String(req.body.tripId) !==
      String(account.tripId)
    ) {
      return res.status(400).json({
        message:
          "لا يمكن تغيير الرحلة من هنا. استخدم خيار نقل الحساب إلى رحلة أخرى.",
      });
    }

    const oldData =
      account.toObject();

    // =================================================
    // FIELDS
    // =================================================

    const {
      type,
      phone,
      note,
      responsibleCustomerId,
      programPrice,
      agreedPrice,
    } = req.body;

    // =================================================
    // TYPE
    // =================================================

    if (type !== undefined) {
      if (
        !["family", "solo"].includes(type)
      ) {
        return res.status(400).json({
          message:
            "نوع الحساب غير صالح.",
        });
      }

      account.type = type;
    }

    // =================================================
    // PHONE
    // =================================================

    if (phone !== undefined) {
      account.phone =
        cleanString(phone);
    }

    // =================================================
    // NOTE
    // =================================================

    if (note !== undefined) {
      account.note =
        cleanNotes(note);
    }

    // =================================================
    // IMPORTANT:
    // NO SOURCE HERE
    // =================================================
    //
    // sourceId is NOT an Account field.
    //
    // To change a customer's source, update:
    //
    // Customer.sourceId
    //
    // =================================================

    // =================================================
    // RESPONSIBLE CUSTOMER
    // =================================================

    if (
      responsibleCustomerId !==
      undefined
    ) {
      if (responsibleCustomerId) {
        if (
          !isValidObjectId(
            responsibleCustomerId,
          )
        ) {
          return res.status(400).json({
            message:
              "معرف العميل المسؤول غير صالح.",
          });
        }

        const customer =
          await Customer.findOne({
            _id: responsibleCustomerId,

            accountId: account._id,
          });

        if (!customer) {
          return res.status(400).json({
            message:
              "العميل المسؤول لا ينتمي إلى هذا الحساب.",
          });
        }

        account.responsibleCustomerId =
          customer._id;
      } else {
        account.responsibleCustomerId =
          null;
      }
    }

    // =================================================
    // PROGRAM PRICE
    // =================================================

    if (
      programPrice !== undefined
    ) {
      const price =
        Number(programPrice);

      account.programPrice =
        Number.isFinite(price) &&
          price >= 0
          ? price
          : 0;
    }

    // =================================================
    // AGREED PRICE
    // =================================================

    if (
      agreedPrice !== undefined
    ) {
      const price =
        Number(agreedPrice);

      account.agreedPrice =
        Number.isFinite(price) &&
          price >= 0
          ? price
          : 0;
    }

    // =================================================
    // SAVE
    // =================================================

    await account.save();

    // =================================================
    // AUDIT
    // =================================================

    const responsibleCustomer =
      account.responsibleCustomerId
        ? await Customer.findById(
          account.responsibleCustomerId,
        )
        : null;

    const accountAuditName =
      getAccountAuditName(
        account,
        responsibleCustomer,
      );

    await logAudit({
      action: "UPDATE",

      entity: "Account",

      entityId: account._id,

      userId: req.user.id,

      description: `تم تحديث ${accountAuditName}.`,

      oldData,

      newData: account.toObject(),
    });

    // =================================================
    // POPULATE
    // =================================================

    const populated =
      await Account.findById(
        account._id,
      )
        .populate(
          "responsibleCustomerId",
        )
        .populate("tripId");

    const result =
      await buildAccountsResult([
        populated,
      ]);

    res.json(result[0]);
  } catch (error) {
    console.error(
      "UPDATE ACCOUNT ERROR:",
      error,
    );

    res.status(500).json({
      message:
        "حدث خطأ أثناء تحديث الحساب.",
    });
  }
};

// =====================================================
// DELETE ACCOUNT
// =====================================================

exports.deleteAccount = async (
  req,
  res,
) => {
  try {
    const { id } = req.params;

    if (!isValidObjectId(id)) {
      return res.status(400).json({
        message: "معرف الحساب غير صالح.",
      });
    }

    const account =
      await Account.findById(id);

    if (!account) {
      return res.status(404).json({
        message: "الحساب غير موجود.",
      });
    }

    // =================================================
    // GET RESPONSIBLE CUSTOMER
    // =================================================

    const responsibleCustomer =
      account.responsibleCustomerId
        ? await Customer.findById(
          account.responsibleCustomerId,
        )
        : null;

    const accountAuditName =
      getAccountAuditName(
        account,
        responsibleCustomer,
      );

    // =================================================
    // CHECK CUSTOMERS
    // =================================================

    const customerCount =
      await Customer.countDocuments({
        accountId: account._id,
      });

    if (customerCount > 0) {
      return res.status(400).json({
        message:
          "لا يمكن حذف حساب يحتوي على عملاء.",
      });
    }

    // =================================================
    // CHECK PAYMENTS
    // =================================================

    const paymentCount =
      await Payment.countDocuments({
        accountId: account._id,
      });

    if (paymentCount > 0) {
      return res.status(400).json({
        message:
          "لا يمكن حذف حساب يحتوي على دفعات.",
      });
    }

    // =================================================
    // OLD DATA
    // =================================================

    const oldData =
      account.toObject();

    // =================================================
    // DELETE
    // =================================================

    await Account.findByIdAndDelete(
      account._id,
    );

    // =================================================
    // AUDIT
    // =================================================

    await logAudit({
      action: "DELETE",

      entity: "Account",

      entityId: account._id,

      userId: req.user.id,

      description: `تم حذف ${accountAuditName}.`,

      oldData,

      newData: null,
    });

    // =================================================
    // RESPONSE
    // =================================================

    res.json({
      message: "تم حذف الحساب بنجاح.",
    });
  } catch (error) {
    console.error(
      "DELETE ACCOUNT ERROR:",
      error,
    );

    res.status(500).json({
      message:
        "حدث خطأ أثناء حذف الحساب.",
    });
  }
};

// =====================================================
// EXPORT HELPERS
// =====================================================

exports.recalculateAccountPrices =
  recalculateAccountPrices;