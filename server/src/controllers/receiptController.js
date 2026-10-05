const fs = require("fs");
const path = require("path");

const Receipt = require("../models/Receipt");
const Payment = require("../models/Payment");
const Account = require("../models/Account");
const Customer = require("../models/Customer");
const Trip = require("../models/Trip");

const PDFDocument = require("pdfkit");

const { getTripFolderPath } = require("../utils/tripFolders");

const logAudit = require("../utils/auditLogger");

// =====================================================
// GET ALL RECEIPTS
// =====================================================

exports.getReceipts = async (req, res) => {
  try {
    const receipts = await Receipt.find()
      .populate({
        path: "paymentId",
        populate: {
          path: "createdBy",
        },
      })
      .populate("accountId")
      .populate("createdBy")
      .sort({ createdAt: -1 });

    res.json(receipts);
  } catch (error) {
    console.error("GET RECEIPTS ERROR:", error);

    res.status(500).json({
      message: error.message,
    });
  }
};

// =====================================================
// GET ONE RECEIPT
// =====================================================

exports.getReceipt = async (req, res) => {
  try {
    const receipt = await Receipt.findById(req.params.id)
      .populate({
        path: "paymentId",
        populate: {
          path: "createdBy",
        },
      })
      .populate("accountId")
      .populate("createdBy");

    if (!receipt) {
      return res.status(404).json({
        message: "Receipt not found",
      });
    }

    res.json(receipt);
  } catch (error) {
    console.error("GET RECEIPT ERROR:", error);

    res.status(500).json({
      message: error.message,
    });
  }
};

// =====================================================
// GET RECEIPT BY PAYMENT
// =====================================================

exports.getReceiptByPayment = async (req, res) => {
  try {
    const receipt = await Receipt.findOne({
      paymentId: req.params.paymentId,
    })
      .populate({
        path: "paymentId",
        populate: {
          path: "createdBy",
        },
      })
      .populate("accountId")
      .populate("createdBy");

    if (!receipt) {
      return res.status(404).json({
        message: "Receipt not found",
      });
    }

    res.json(receipt);
  } catch (error) {
    console.error("GET RECEIPT BY PAYMENT ERROR:", error);

    res.status(500).json({
      message: error.message,
    });
  }
};

// =====================================================
// GET RECEIPTS FOR ACCOUNT
// =====================================================

exports.getAccountReceipts = async (req, res) => {
  try {
    const receipts = await Receipt.find({
      accountId: req.params.accountId,
    })
      .populate({
        path: "paymentId",
        populate: {
          path: "createdBy",
        },
      })
      .populate("accountId")
      .populate("createdBy")
      .sort({ createdAt: -1 });

    res.json(receipts);
  } catch (error) {
    console.error("GET ACCOUNT RECEIPTS ERROR:", error);

    res.status(500).json({
      message: error.message,
    });
  }
};

// =====================================================
// DOWNLOAD / VIEW RECEIPT PDF
// =====================================================

exports.downloadReceiptPdf = async (req, res) => {
  try {
    const receipt = await Receipt.findById(req.params.id);

    if (!receipt) {
      return res.status(404).json({
        message: "Receipt not found",
      });
    }

    if (!receipt.pdfPath) {
      return res.status(404).json({
        message: "Receipt PDF not found",
      });
    }

    const filePath = path.join(
      __dirname,
      "..",
      receipt.pdfPath.replace(/^\/+/, "")
    );

    if (!fs.existsSync(filePath)) {
      return res.status(404).json({
        message: "Receipt PDF file not found",
      });
    }

    res.setHeader(
      "Content-Type",
      "application/pdf"
    );

    res.setHeader(
      "Content-Disposition",
      `inline; filename="${receipt.receiptNumber}.pdf"`
    );

    fs.createReadStream(filePath).pipe(res);
  } catch (error) {
    console.error(
      "DOWNLOAD RECEIPT PDF ERROR:",
      error
    );

    res.status(500).json({
      message: error.message,
    });
  }
};

// =====================================================
// DELETE RECEIPT
// =====================================================

exports.deleteReceipt = async (req, res) => {
  try {
    const receipt = await Receipt.findById(req.params.id);

    if (!receipt) {
      return res.status(404).json({
        message: "Receipt not found",
      });
    }

    // =================================================
    // GET CUSTOMER NAME
    // =================================================

    const account = await Account.findById(receipt.accountId);

    let customerName = "";

    if (account?.responsibleCustomerId) {
      const customer = await Customer.findById(account.responsibleCustomerId);

      if (customer) {
        customerName = `${customer.frFirstName || ""} ${
          customer.frLastName || ""
        }`.trim();

        if (!customerName) {
          customerName = `${customer.arFirstName || ""} ${
            customer.arLastName || ""
          }`.trim();
        }
      }
    }

    // =================================================
    // OLD DATA
    // =================================================

    const oldData = {
      receiptNumber: receipt.receiptNumber,

      paymentId: receipt.paymentId,

      accountId: receipt.accountId,

      pdfPath: receipt.pdfPath || "",
    };

    // =================================================
    // DELETE PDF FILE
    // =================================================

    if (receipt.pdfPath) {
      const pdfPath = path.join(
        __dirname,
        "..",
        receipt.pdfPath.replace(/^\/+/, ""),
      );

      if (fs.existsSync(pdfPath)) {
        fs.unlinkSync(pdfPath);
      }
    }

    // =================================================
    // DELETE RECEIPT
    // =================================================

    await Receipt.findByIdAndDelete(receipt._id);

    // =================================================
    // AUDIT LOG
    // =================================================

    await logAudit({
      action: "DELETE",

      entity: "Receipt",

      entityId: receipt._id,

      userId: req.user.id,

      description: customerName
        ? `تم حذف الإيصال رقم ${receipt.receiptNumber} للعميل ${customerName}.`
        : `تم حذف الإيصال رقم ${receipt.receiptNumber}.`,
      oldData,

      newData: null,
    });

    // =================================================
    // RESPONSE
    // =================================================

    res.json({
      message: "Receipt deleted",
    });
  } catch (error) {
    console.error("DELETE RECEIPT ERROR:", error);

    res.status(500).json({
      message: error.message,
    });
  }
};

// =====================================================
// PAYMENT METHOD
// =====================================================

function getPaymentMethod(method) {
  const methods = {
    espece: "Espèce",
    cheque: "Chèque",
    virement: "Virement",
    versement: "Versement",
  };

  return methods[method] || method || "-";
}

// =====================================================
// FORMAT MONEY
// =====================================================

function formatMoney(amount) {
  const number = Number(amount) || 0;

  return number.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, " ") + " DH";
}

// =====================================================
// FORMAT DATE
// =====================================================

function formatDate(date) {
  if (!date) {
    return "-";
  }

  const parsed = new Date(date);

  if (Number.isNaN(parsed.getTime())) {
    return "-";
  }

  return parsed.toLocaleDateString("fr-FR");
}
