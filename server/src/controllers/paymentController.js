
const Payment = require("../models/Payment");
const Receipt = require("../models/Receipt");
const Account = require("../models/Account");
const Customer = require("../models/Customer");
const Trip = require("../models/Trip");

const generateReceiptPdf = require("../utils/generateReceiptPdf");

// =====================================================
// PAYMENT AUDITS
// =====================================================

const {
  auditPaymentCreated,
  auditPaymentDeleted,
} = require("../audits");

// =====================================================
// AUDIT HELPERS
// =====================================================

const getPaymentAuditContext = async (account) => {
  if (!account) {
    console.warn("PAYMENT AUDIT: Account not found.");

    return {
      responsibleName: "",
      tripName: "",
    };
  }

  try {
    const customerId =
      account.responsibleCustomerId?._id ||
      account.responsibleCustomerId;

    const tripId =
      account.tripId?._id ||
      account.tripId;

    const [customer, trip] = await Promise.all([
      customerId
        ? Customer.findById(customerId).lean()
        : null,

      tripId
        ? Trip.findById(tripId).lean()
        : null,
    ]);

    // =================================================
    // RESPONSIBLE CUSTOMER NAME
    // =================================================

    const getName = (...values) =>
      values
        .filter(
          (value) =>
            typeof value === "string" &&
            value.trim(),
        )
        .join(" ")
        .trim();

    const responsibleName =
      getName(
        customer?.arFirstName,
        customer?.arLastName,
      ) ||
      getName(
        customer?.frFirstName,
        customer?.frLastName,
      ) ||
      getName(
        customer?.firstName,
        customer?.lastName,
      ) ||
      customer?.fullName ||
      customer?.name ||
      "";

    // =================================================
    // TRIP NAME
    // =================================================

    const tripName =
      trip?.name ||
      trip?.title ||
      trip?.tripName ||
      "";

    // =================================================
    // AUDIT CONTEXT
    // =================================================

    const context = {
      customer,
      trip,
      customerName: responsibleName,
      responsibleName,
      accountName: responsibleName,
      tripName,
    };

    // =================================================
    // DEBUGGING
    // =================================================

    if (!responsibleName || !tripName) {
      console.warn(
        "PAYMENT AUDIT: Missing required context.",
        {
          accountId: String(account._id),
          responsibleCustomerId: customerId
            ? String(customerId)
            : null,
          tripId: tripId ? String(tripId) : null,
          customerFound: Boolean(customer),
          responsibleName,
          tripFound: Boolean(trip),
          tripName,
        },
      );
    }

    return context;
  } catch (error) {
    console.error(
      "GET PAYMENT AUDIT CONTEXT ERROR:",
      error,
    );

    return {
      responsibleName: "",
      tripName: "",
    };
  }
};

// =====================================================
// SAFE PAYMENT AUDIT
// =====================================================

const safePaymentAudit = async (label, callback) => {
  try {
    const result = await callback();

    if (!result) {
      console.warn(
        `${label}: No audit was created. Check the audit helper's required fields.`,
      );
    }

    return result;
  } catch (error) {
    // An audit failure must not break the payment operation.
    console.error(`${label} ERROR:`, error);

    return null;
  }
};

// =====================================================
// PARSE DATE-ONLY PAYMENT DATE
// =====================================================

const parsePaymentDate = (value) => {
  if (typeof value !== "string") return null;

  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return null;
  }

  const date = new Date(`${value}T00:00:00.000Z`);

  if (
    Number.isNaN(date.getTime()) ||
    date.toISOString().slice(0, 10) !== value
  ) {
    return null;
  }

  return value;
};

// =====================================================
// GENERATE RECEIPT NUMBER
// =====================================================

async function generateReceiptNumber() {
  const year = new Date().getFullYear();

  const count = await Receipt.countDocuments({
    receiptNumber: new RegExp(`^REC-${year}-`),
  });

  return `REC-${year}-${String(count + 1).padStart(5, "0")}`;
}

// =====================================================
// GET ALL PAYMENTS
// =====================================================

exports.getPayments = async (req, res) => {
  try {
    const payments = await Payment.find()
      .populate("accountId")
      .populate("createdBy")
      .populate("receiptId")
      .sort({ paymentDate: -1 });

    res.json(payments);
  } catch (error) {
    console.error("GET PAYMENTS ERROR:", error);

    res.status(500).json({
      message: error.message,
    });
  }
};

// =====================================================
// GET ONE PAYMENT
// =====================================================

exports.getPayment = async (req, res) => {
  try {
    const payment = await Payment.findById(req.params.id)
      .populate("accountId")
      .populate("createdBy")
      .populate("receiptId");

    if (!payment) {
      return res.status(404).json({
        message: "Payment not found",
      });
    }

    res.json(payment);
  } catch (error) {
    console.error("GET PAYMENT ERROR:", error);

    res.status(500).json({
      message: error.message,
    });
  }
};

// =====================================================
// GET PAYMENTS FOR ACCOUNT
// =====================================================

exports.getAccountPayments = async (req, res) => {
  try {
    const account = await Account.findById(req.params.accountId);

    if (!account) {
      return res.status(404).json({
        message: "Account not found",
      });
    }

    const payments = await Payment.find({
      accountId: account._id,
    })
      .populate("createdBy")
      .populate("receiptId")
      .sort({ paymentDate: -1 });

    const totalPaid = payments.reduce(
      (total, payment) => total + Number(payment.amount || 0),
      0,
    );

    const agreedPrice = Number(account.agreedPrice || 0);

    const remaining = agreedPrice - totalPaid;

    const status =
      remaining < 0
        ? "credit"
        : remaining === 0
          ? "paid"
          : "remaining";

    res.json({
      account,
      payments,
      summary: {
        agreedPrice,
        totalPaid,
        remaining,
        status,
        isFullyPaid: remaining === 0,
      },
    });
  } catch (error) {
    console.error("GET ACCOUNT PAYMENTS ERROR:", error);

    res.status(500).json({
      message: error.message,
    });
  }
};

// =====================================================
// CREATE PAYMENT + RECEIPT
// =====================================================

exports.createPayment = async (req, res) => {
  try {
    const {
      accountId,
      paidBy,
      receivedBy,
      amount,
      amountInWords,
      method,
      paymentDate,
      issueDate,
      bank,
      reference,
      chequeNumber,
      note,
    } = req.body;

    // =================================================
    // ACCOUNT
    // =================================================

    const account = await Account.findById(accountId);

    if (!account) {
      return res.status(404).json({
        message: "Account not found",
      });
    }

    // =================================================
    // PAID BY
    // =================================================

    if (!paidBy || !paidBy.trim()) {
      return res.status(400).json({
        message: "Le nom du payeur est obligatoire.",
      });
    }

    // =================================================
    // RECEIVED BY
    // =================================================

    if (!receivedBy || !receivedBy.trim()) {
      return res.status(400).json({
        message:
          "Le nom de la personne qui a reçu le paiement est obligatoire.",
      });
    }

    // =================================================
    // AMOUNT
    // =================================================

    const numericAmount = Number(amount);

    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      return res.status(400).json({
        message: "Montant invalide.",
      });
    }

    // =================================================
    // AMOUNT IN WORDS
    // =================================================

    if (!amountInWords || !amountInWords.trim()) {
      return res.status(400).json({
        message: "Le montant en lettres est obligatoire.",
      });
    }

    // =================================================
    // METHOD
    // =================================================

    const validMethods = ["espece", "cheque", "virement", "versement"];

    if (!validMethods.includes(method)) {
      return res.status(400).json({
        message: "Mode de paiement invalide.",
      });
    }

    // =================================================
    // PAYMENT DATE — DATE ONLY
    // =================================================

    const finalPaymentDate = parsePaymentDate(paymentDate);

    if (!finalPaymentDate) {
      return res.status(400).json({
        message: "Date du paiement invalide.",
      });
    }

    // =================================================
    // ISSUE DATE
    // =================================================

    const finalIssueDate = issueDate ? new Date(issueDate) : new Date();

    if (Number.isNaN(finalIssueDate.getTime())) {
      return res.status(400).json({
        message: "Date d'émission invalide.",
      });
    }

    // =================================================
    // BANK
    // =================================================

    if (
      method === "cheque" ||
      method === "virement" ||
      method === "versement"
    ) {
      if (!bank || !bank.trim()) {
        return res.status(400).json({
          message: "La banque est obligatoire.",
        });
      }
    }

    // =================================================
    // CHEQUE NUMBER
    // =================================================

    if (method === "cheque") {
      if (!chequeNumber || !chequeNumber.trim()) {
        return res.status(400).json({
          message: "Le numéro du chèque est obligatoire.",
        });
      }
    }

    // =================================================
    // REFERENCE
    // =================================================

    if (method === "virement" || method === "versement") {
      if (!reference || !reference.trim()) {
        return res.status(400).json({
          message: "La référence bancaire est obligatoire.",
        });
      }
    }

    // =================================================
    // CREATE PAYMENT
    // =================================================

    const payment = await Payment.create({
      accountId: account._id,
      paidBy: paidBy.trim(),
      receivedBy: receivedBy.trim(),
      amount: numericAmount,
      amountInWords: amountInWords.trim(),
      method,
      paymentDate: finalPaymentDate,
      issueDate: finalIssueDate,

      bank:
        method === "cheque" ||
          method === "virement" ||
          method === "versement"
          ? bank.trim()
          : null,

      reference:
        method === "virement" || method === "versement"
          ? reference.trim()
          : "",

      chequeNumber:
        method === "cheque"
          ? chequeNumber.trim()
          : null,

      note: note ? note.trim() : "",
      createdBy: req.user.id,
    });

    // =================================================
    // CREATE RECEIPT
    // =================================================

    const receiptNumber = await generateReceiptNumber();

    const receipt = await Receipt.create({
      paymentId: payment._id,
      accountId: account._id,
      receiptNumber,
      createdBy: req.user.id,
    });

    // =================================================
    // CONNECT PAYMENT -> RECEIPT
    // =================================================

    payment.receiptId = receipt._id;

    await payment.save();

    // =================================================
    // GENERATE RECEIPT PDF
    // =================================================

    await generateReceiptPdf(receipt._id, req.user.id);

    // =================================================
    // POPULATE PAYMENT
    // =================================================

    const populatedPayment = await Payment.findById(payment._id)
      .populate("accountId")
      .populate("createdBy")
      .populate("receiptId");

    // =================================================
    // AUDIT PAYMENT CREATED
    // Receipt audits remain disabled.
    // =================================================

    const auditContext = await getPaymentAuditContext(account);

    await safePaymentAudit("AUDIT PAYMENT CREATED", () =>
      auditPaymentCreated({
        payment: populatedPayment || payment,
        userId: req.user?.id,
        context: auditContext,
      }),
    );

    // =================================================
    // RESPONSE
    // =================================================

    res.status(201).json(populatedPayment);
  } catch (error) {
    console.error("CREATE PAYMENT ERROR:", error);

    res.status(500).json({
      message: error.message,
    });
  }
};

// =====================================================
// UPDATE PAYMENT
// ENTIRE SECTION COMMENTED OUT AS REQUESTED
// =====================================================

// exports.updatePayment = async (req, res) => {
//   try {
//     const payment = await Payment.findById(req.params.id);
//
//     if (!payment) {
//       return res.status(404).json({
//         message: "Payment not found",
//       });
//     }
//
//     // =================================================
//     // OLD DATA
//     // =================================================
//
//     const oldData = payment.toObject();
//
//     // =================================================
//     // ACCOUNT
//     // =================================================
//
//     const account = await Account.findById(payment.accountId);
//
//     if (!account) {
//       return res.status(404).json({
//         message: "Account not found",
//       });
//     }
//
//     const {
//       paidBy,
//       receivedBy,
//       amount,
//       amountInWords,
//       method,
//       paymentDate,
//       issueDate,
//       bank,
//       reference,
//       chequeNumber,
//       note,
//     } = req.body;
//
//     // =================================================
//     // PAID BY
//     // =================================================
//
//     if (!paidBy || !paidBy.trim()) {
//       return res.status(400).json({
//         message: "Le nom du payeur est obligatoire.",
//       });
//     }
//
//     // =================================================
//     // RECEIVED BY
//     // =================================================
//
//     if (!receivedBy || !receivedBy.trim()) {
//       return res.status(400).json({
//         message:
//           "Le nom de la personne qui a reçu le paiement est obligatoire.",
//       });
//     }
//
//     // =================================================
//     // AMOUNT
//     // =================================================
//
//     const numericAmount = Number(amount);
//
//     if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
//       return res.status(400).json({
//         message: "Montant invalide.",
//       });
//     }
//
//     // =================================================
//     // AMOUNT IN WORDS
//     // =================================================
//
//     if (!amountInWords || !amountInWords.trim()) {
//       return res.status(400).json({
//         message: "Le montant en lettres est obligatoire.",
//       });
//     }
//
//     // =================================================
//     // METHOD
//     // =================================================
//
//     const validMethods = ["espece", "cheque", "virement", "versement"];
//
//     if (!validMethods.includes(method)) {
//       return res.status(400).json({
//         message: "Mode de paiement invalide.",
//       });
//     }
//
//     // =================================================
//     // PAYMENT DATE — DATE ONLY
//     // =================================================
//
//     const finalPaymentDate = parsePaymentDate(paymentDate);
//
//     if (!finalPaymentDate) {
//       return res.status(400).json({
//         message: "Date du paiement invalide.",
//       });
//     }
//
//     // =================================================
//     // ISSUE DATE
//     // =================================================
//
//     let finalIssueDate = payment.issueDate;
//
//     if (issueDate !== undefined) {
//       finalIssueDate = new Date(issueDate);
//
//       if (Number.isNaN(finalIssueDate.getTime())) {
//         return res.status(400).json({
//           message: "Date d'émission invalide.",
//         });
//       }
//     }
//
//     // =================================================
//     // BANK
//     // =================================================
//
//     if (
//       method === "cheque" ||
//       method === "virement" ||
//       method === "versement"
//     ) {
//       if (!bank || !bank.trim()) {
//         return res.status(400).json({
//           message: "La banque est obligatoire.",
//         });
//       }
//     }
//
//     // =================================================
//     // CHEQUE
//     // =================================================
//
//     if (method === "cheque") {
//       if (!chequeNumber || !chequeNumber.trim()) {
//         return res.status(400).json({
//           message: "Le numéro du chèque est obligatoire.",
//         });
//       }
//     }
//
//     // =================================================
//     // REFERENCE
//     // =================================================
//
//     if (method === "virement" || method === "versement") {
//       if (!reference || !reference.trim()) {
//         return res.status(400).json({
//           message: "La référence bancaire est obligatoire.",
//         });
//       }
//     }
//
//     // =================================================
//     // UPDATE PAYMENT
//     // =================================================
//
//     payment.paidBy = paidBy.trim();
//
//     payment.receivedBy = receivedBy.trim();
//
//     payment.amount = numericAmount;
//
//     payment.amountInWords = amountInWords.trim();
//
//     payment.method = method;
//
//     // Store the selected calendar date at midnight UTC
//     payment.paymentDate = finalPaymentDate;
//
//     payment.issueDate = finalIssueDate;
//
//     payment.bank =
//       method === "cheque" ||
//       method === "virement" ||
//       method === "versement"
//         ? bank.trim()
//         : null;
//
//     payment.reference =
//       method === "virement" || method === "versement"
//         ? reference.trim()
//         : "";
//
//     payment.chequeNumber =
//       method === "cheque"
//         ? chequeNumber.trim()
//         : null;
//
//     payment.note = note ? note.trim() : "";
//
//     await payment.save();
//
//     // =================================================
//     // NEW DATA
//     // =================================================
//
//     const newData = payment.toObject();
//
//     // =================================================
//     // AUDIT LOG
//     // =================================================
//
//     const { customerName, tripName } =
//       await getPaymentAuditContext(account);
//
//     await logAudit({
//       action: "UPDATE",
//       entity: "Payment",
//       entityId: payment._id,
//       userId: req.user.id,
//
//       description:
//         `تم تحديث دفعة للحساب ${customerName} في رحلة ${tripName}.`,
//
//       oldData,
//       newData,
//     });
//
//     // =================================================
//     // RETURN
//     // =================================================
//
//     const populatedPayment = await Payment.findById(payment._id)
//       .populate("accountId")
//       .populate("createdBy")
//       .populate("receiptId");
//
//     res.json(populatedPayment);
//   } catch (error) {
//     console.error("UPDATE PAYMENT ERROR:", error);
//
//     res.status(500).json({
//       message: error.message,
//     });
//   }
// };

// =====================================================
// CHECK ACCOUNT PAYMENTS
// =====================================================

exports.checkAccountPayments = async (req, res) => {
  try {
    const { accountId } = req.params;

    const account = await Account.findById(accountId).select("_id");

    if (!account) {
      return res.status(404).json({
        message: "Account not found",
      });
    }

    const paymentCount = await Payment.countDocuments({
      accountId: account._id,
    });

    res.json({
      hasPayments: paymentCount > 0,
      paymentCount,
    });
  } catch (error) {
    console.error("CHECK ACCOUNT PAYMENTS ERROR:", error);

    res.status(500).json({
      message: error.message,
    });
  }
};

// =====================================================
// DELETE PAYMENT
// =====================================================

exports.deletePayment = async (req, res) => {
  try {
    const payment = await Payment.findById(req.params.id);

    if (!payment) {
      return res.status(404).json({
        message: "Payment not found",
      });
    }

    // =================================================
    // GET AUDIT CONTEXT BEFORE DELETING
    // =================================================

    const account = await Account.findById(payment.accountId);
    const auditContext = await getPaymentAuditContext(account);

    // =================================================
    // DELETE PAYMENT ONLY
    // RECEIPT IS KEPT
    // =================================================

    await Payment.findByIdAndDelete(payment._id);

    // =================================================
    // AUDIT PAYMENT DELETED
    // Uses the payment document fetched before deletion.
    // Receipt audits remain disabled.
    // =================================================

    await safePaymentAudit("AUDIT PAYMENT DELETED", () =>
      auditPaymentDeleted({
        payment,
        userId: req.user?.id,
        context: auditContext,
      }),
    );

    // =================================================
    // RESPONSE
    // =================================================

    res.json({
      message: "Payment deleted. Receipt kept.",
    });
  } catch (error) {
    console.error("DELETE PAYMENT ERROR:", error);

    res.status(500).json({
      message: error.message,
    });
  }
};
