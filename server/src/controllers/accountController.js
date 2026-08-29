const Account = require("../models/Account");
const Customer = require("../models/Customer");
const Payment = require("../models/Payment");

const logAudit = require("../utils/auditLogger");

// =====================================================
// GET ALL ACCOUNTS
// =====================================================

exports.getAccounts = async (req, res) => {
  try {
    const { tripId } = req.query;

    // -------------------------------------------------
    // FILTER
    // -------------------------------------------------

    const filter = {};

    if (tripId) {
      filter.tripId = tripId;
    }

    // -------------------------------------------------
    // ACCOUNTS
    // -------------------------------------------------

    const accounts = await Account.find(filter)
      .populate("responsibleCustomerId")
      .populate("sourceId")
      .populate("tripId")
      .sort({ createdAt: -1 });

    // -------------------------------------------------
    // BUILD RESULT
    // -------------------------------------------------

    const result = await Promise.all(
      accounts.map(async (account) => {
        // =================================================
        // CUSTOMERS
        // =================================================

        const customers = await Customer.find({
          accountId: account._id,
        }).populate("programId");

        // =================================================
        // PAYMENTS
        // =================================================

        const payments = await Payment.find({
          accountId: account._id,
        });

        // =================================================
        // TOTAL PROGRAM PRICE
        // =================================================

        const totalProgramPrice = customers.reduce(
          (total, customer) => total + (Number(customer.programPrice) || 0),
          0,
        );

        // =================================================
        // TOTAL AGREED PRICE
        // =================================================

        const totalAgreedPrice = customers.reduce(
          (total, customer) => total + (Number(customer.agreedPrice) || 0),
          0,
        );

        // =================================================
        // TOTAL PAID
        // =================================================

        const totalPaid = payments.reduce(
          (total, payment) => total + (Number(payment.amount) || 0),
          0,
        );

        // =================================================
        // REMAINING
        // =================================================

        const remaining = Math.max(totalAgreedPrice - totalPaid, 0);

        return {
          ...account.toObject(),

          customers,

          // =================================================
          // PRICES
          // =================================================

          totalProgramPrice,
          totalAgreedPrice,

          // =================================================
          // PAYMENT SUMMARY
          // =================================================

          paymentSummary: {
            totalProgramPrice,
            totalAgreedPrice,
            totalPaid,
            remaining,

            isFullyPaid: remaining === 0,

            paymentCount: payments.length,
          },
        };
      }),
    );

    res.json(result);
  } catch (error) {
    console.error("GET ACCOUNTS ERROR:", error);

    res.status(500).json({
      message: error.message,
    });
  }
};

// =====================================================
// GET ONE ACCOUNT
// =====================================================

exports.getAccount = async (req, res) => {
  try {
    // =================================================
    // ACCOUNT
    // =================================================

    const account = await Account.findById(req.params.id)
      .populate("responsibleCustomerId")
      .populate("sourceId")
      .populate("tripId");

    if (!account) {
      return res.status(404).json({
        message: "Account not found",
      });
    }

    // =================================================
    // CUSTOMERS
    // =================================================

    const customers = await Customer.find({
      accountId: account._id,
    }).populate("programId");

    // =================================================
    // PAYMENTS
    // =================================================

    const payments = await Payment.find({
      accountId: account._id,
    })
      .populate("paidByCustomerId")
      .populate("createdBy")
      .populate("receiptId")
      .sort({ paymentDate: -1 });

    // =================================================
    // TOTAL PROGRAM PRICE
    // =================================================

    const totalProgramPrice = customers.reduce(
      (total, customer) => total + (Number(customer.programPrice) || 0),
      0,
    );

    // =================================================
    // TOTAL AGREED PRICE
    // =================================================

    const totalAgreedPrice = customers.reduce(
      (total, customer) => total + (Number(customer.agreedPrice) || 0),
      0,
    );

    // =================================================
    // TOTAL PAID
    // =================================================

    const totalPaid = payments.reduce(
      (total, payment) => total + (Number(payment.amount) || 0),
      0,
    );

    // =================================================
    // REMAINING
    // =================================================

    const remaining = Math.max(totalAgreedPrice - totalPaid, 0);

    // =================================================
    // RESPONSE
    // =================================================

    res.json({
      ...account.toObject(),

      customers,

      payments,

      priceSummary: {
        totalProgramPrice,
        totalAgreedPrice,
      },

      paymentSummary: {
        totalProgramPrice,
        totalAgreedPrice,

        totalPaid,

        remaining,

        isFullyPaid: remaining === 0,

        paymentCount: payments.length,
      },
    });
  } catch (error) {
    console.error("GET ACCOUNT ERROR:", error);

    res.status(500).json({
      message: error.message,
    });
  }
};

// =====================================================
// CREATE ACCOUNT
// =====================================================

exports.createAccount = async (req, res) => {
  try {
    const { type, tripId, responsibleCustomerId, sourceId, phone, note } =
      req.body;

    // =================================================
    // VALIDATION
    // =================================================

    if (!type) {
      return res.status(400).json({
        message: "Account type is required",
      });
    }

    if (!tripId) {
      return res.status(400).json({
        message: "Trip is required",
      });
    }

    if (!phone || !phone.trim()) {
      return res.status(400).json({
        message: "Phone is required",
      });
    }

    // =================================================
    // CREATE
    // =================================================

    const account = await Account.create({
      type,

      tripId,

      responsibleCustomerId: responsibleCustomerId || null,

      sourceId: sourceId || null,

      phone: phone.trim(),

      note: note || "",
    });

    // =================================================
    // AUDIT LOG
    // =================================================

    await logAudit({
      action: "CREATE",

      entity: "Account",

      entityId: account._id,

      userId: req.user.id,

      description: `Created account ${account.phone || ""}`.trim(),

      oldData: null,

      newData: account.toObject(),
    });

    // =================================================
    // POPULATE
    // =================================================

    const populatedAccount = await Account.findById(account._id)
      .populate("responsibleCustomerId")
      .populate("sourceId")
      .populate("tripId");

    // =================================================
    // RESPONSE
    // =================================================

    res.status(201).json({
      ...populatedAccount.toObject(),

      totalProgramPrice: 0,

      totalAgreedPrice: 0,
    });
  } catch (error) {
    console.error("CREATE ACCOUNT ERROR:", error);

    res.status(500).json({
      message: error.message,
    });
  }
};

// =====================================================
// UPDATE ACCOUNT
// =====================================================

exports.updateAccount = async (req, res) => {
  try {
    const { type, tripId, responsibleCustomerId, sourceId, phone, note } =
      req.body;

    const account = await Account.findById(req.params.id);

    if (!account) {
      return res.status(404).json({
        message: "Account not found",
      });
    }

    // =================================================
    // SAVE ORIGINAL DATA FOR AUDIT
    // =================================================

    const oldData = account.toObject();

    // =================================================
    // UPDATE
    // =================================================

    if (type !== undefined) {
      account.type = type;
    }

    if (tripId !== undefined) {
      if (!tripId) {
        return res.status(400).json({
          message: "Trip is required",
        });
      }

      account.tripId = tripId;
    }

    if (responsibleCustomerId !== undefined) {
      // IMPORTANT:
      // No trip validation here.
      // Responsible customer can belong to ANY trip.

      account.responsibleCustomerId = responsibleCustomerId || null;
    }

    if (sourceId !== undefined) {
      account.sourceId = sourceId || null;
    }

    if (phone !== undefined) {
      if (!phone.trim()) {
        return res.status(400).json({
          message: "Phone is required",
        });
      }

      account.phone = phone.trim();
    }

    if (note !== undefined) {
      account.note = note;
    }

    // =================================================
    // SAVE
    // =================================================

    await account.save();

    // =================================================
    // NEW DATA FOR AUDIT
    // =================================================

    const newData = account.toObject();

    // =================================================
    // AUDIT LOG
    // =================================================

    await logAudit({
      action: "UPDATE",

      entity: "Account",

      entityId: account._id,

      userId: req.user.id,

      description: `Updated account ${account.phone || ""}`.trim(),

      oldData,

      newData,
    });

    // =================================================
    // POPULATE
    // =================================================

    const populatedAccount = await Account.findById(account._id)
      .populate("responsibleCustomerId")
      .populate("sourceId")
      .populate("tripId");

    // =================================================
    // CUSTOMERS
    // =================================================

    const customers = await Customer.find({
      accountId: account._id,
    });

    // =================================================
    // TOTALS
    // =================================================

    const totalProgramPrice = customers.reduce(
      (total, customer) => total + (Number(customer.programPrice) || 0),
      0,
    );

    const totalAgreedPrice = customers.reduce(
      (total, customer) => total + (Number(customer.agreedPrice) || 0),
      0,
    );

    // =================================================
    // RESPONSE
    // =================================================

    res.json({
      ...populatedAccount.toObject(),

      totalProgramPrice,

      totalAgreedPrice,
    });
  } catch (error) {
    console.error("UPDATE ACCOUNT ERROR:", error);

    res.status(500).json({
      message: error.message,
    });
  }
};

// =====================================================
// DELETE ACCOUNT
// =====================================================

exports.deleteAccount = async (req, res) => {
  try {
    const account = await Account.findById(req.params.id);

    if (!account) {
      return res.status(404).json({
        message: "Account not found",
      });
    }

    // =================================================
    // CHECK CUSTOMERS
    // =================================================

    const customerCount = await Customer.countDocuments({
      accountId: account._id,
    });

    if (customerCount > 0) {
      return res.status(400).json({
        message: "لا يمكن حذف الحساب لأنه يحتوي على معتمرين",
      });
    }

    // =================================================
    // CHECK PAYMENTS
    // =================================================

    const paymentCount = await Payment.countDocuments({
      accountId: account._id,
    });

    if (paymentCount > 0) {
      return res.status(400).json({
        message: "لا يمكن حذف الحساب لأنه يحتوي على دفعات",
      });
    }

    // =================================================
    // SAVE ACCOUNT DATA BEFORE DELETE
    // =================================================

    const oldData = account.toObject();

    // =================================================
    // DELETE
    // =================================================

    await Account.findByIdAndDelete(account._id);

    // =================================================
    // AUDIT LOG
    // =================================================

    await logAudit({
      action: "DELETE",

      entity: "Account",

      entityId: account._id,

      userId: req.user.id,

      description: `Deleted account ${account.phone || ""}`.trim(),

      oldData,

      newData: null,
    });

    // =================================================
    // RESPONSE
    // =================================================

    res.json({
      message: "Account deleted",
    });
  } catch (error) {
    console.error("DELETE ACCOUNT ERROR:", error);

    res.status(500).json({
      message: error.message,
    });
  }
};
