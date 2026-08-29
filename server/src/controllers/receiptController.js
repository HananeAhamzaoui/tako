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
    // =================================================
    // RECEIPT
    // =================================================

    const receipt = await Receipt.findById(req.params.id)
      .populate("accountId")
      .populate("createdBy")
      .populate("paymentId");

    if (!receipt) {
      return res.status(404).json({
        message: "Receipt not found",
      });
    }

    // =================================================
    // PAYMENT
    // =================================================

    const payment = receipt.paymentId;

    if (!payment) {
      return res.status(404).json({
        message: "Payment associated with receipt not found",
      });
    }

    // =================================================
    // ACCOUNT
    // =================================================

    const account = receipt.accountId;

    if (!account) {
      return res.status(404).json({
        message: "Account associated with receipt not found",
      });
    }

    // =================================================
    // CUSTOMER
    // =================================================

    const customer = await Customer.findById(account.responsibleCustomerId);

    let customerName = "Non renseigné";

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

    // =================================================
    // GET TRIP
    // =================================================

    let trip = null;

    if (account.tripId) {
      trip = await Trip.findById(account.tripId);
    }

    if (!trip) {
      return res.status(404).json({
        message: "Trip associated with account not found",
      });
    }

    // =================================================
    // RECEIPT FOLDER
    // =================================================

    const tripFolder = getTripFolderPath(trip);

    const receiptsFolder = path.join(tripFolder, "receipts");

    fs.mkdirSync(receiptsFolder, {
      recursive: true,
    });

    // =================================================
    // PDF FILE
    // =================================================

    const fileName = `${receipt.receiptNumber}.pdf`;

    const filePath = path.join(receiptsFolder, fileName);

    // =================================================
    // OLD PDF PATH
    // =================================================

    const oldPdfPath = receipt.pdfPath || "";

    // =================================================
    // CREATE PDF
    // =================================================

    const doc = new PDFDocument({
      size: "A4",
      margin: 50,
    });

    const writeStream = fs.createWriteStream(filePath);

    doc.pipe(writeStream);

    // =================================================
    // HEADER
    // =================================================

    doc.fontSize(22).font("Helvetica-Bold").text("TAKO TOURS", {
      align: "center",
    });

    doc.moveDown(0.5);

    doc.fontSize(18).font("Helvetica-Bold").text("REÇU DE PAIEMENT", {
      align: "center",
    });

    doc.moveDown();

    // =================================================
    // RECEIPT INFORMATION
    // =================================================

    doc
      .fontSize(10)
      .font("Helvetica")
      .text(`N° du reçu : ${receipt.receiptNumber}`, {
        align: "right",
      });

    doc.text(`Date d'émission : ${formatDate(payment.issueDate)}`, {
      align: "right",
    });

    doc.moveDown(2);

    // =================================================
    // CUSTOMER
    // =================================================

    doc.font("Helvetica-Bold").fontSize(12).text("CLIENT");

    doc.moveDown(0.5);

    doc.font("Helvetica").fontSize(11);

    doc.text(`Nom : ${customerName}`);

    doc.text(`Téléphone : ${account.phone || "-"}`);

    doc.moveDown(1.5);

    // =================================================
    // PAYMENT
    // =================================================

    doc.font("Helvetica-Bold").fontSize(12).text("DÉTAIL DU PAIEMENT");

    doc.moveDown(0.5);

    doc.font("Helvetica").fontSize(11);

    doc.text(`Mode de paiement : ${getPaymentMethod(payment.method)}`);

    if (payment.bank) {
      doc.text(`Banque : ${payment.bank}`);
    }

    if (payment.chequeNumber) {
      doc.text(`N° du chèque : ${payment.chequeNumber}`);
    }

    if (payment.reference) {
      doc.text(`Référence : ${payment.reference}`);
    }

    if (payment.paymentDate) {
      doc.text(`Date du paiement : ${formatDate(payment.paymentDate)}`);
    }

    doc.moveDown(1.5);

    // =================================================
    // AMOUNT
    // =================================================

    doc
      .font("Helvetica-Bold")
      .fontSize(14)
      .text(`Montant : ${formatMoney(payment.amount)}`);

    doc.moveDown(0.5);

    doc
      .font("Helvetica")
      .fontSize(11)
      .text(`Montant en lettres : ${payment.amountInWords || "-"}`);

    doc.moveDown(2);

    // =================================================
    // NOTE
    // =================================================

    if (payment.note) {
      doc.font("Helvetica-Bold").text("Note :");

      doc.font("Helvetica").text(payment.note);

      doc.moveDown(2);
    }

    // =================================================
    // FOOTER
    // =================================================

    doc.moveDown(3);

    doc.fontSize(10).font("Helvetica").text("Merci pour votre confiance.", {
      align: "center",
    });

    doc.moveDown();

    doc.fontSize(9).text("Ce reçu est généré automatiquement.", {
      align: "center",
    });

    doc.end();

    // =================================================
    // PDF FINISHED
    // =================================================

    writeStream.on("finish", async () => {
      try {
        const relativePath = path
          .relative(path.join(__dirname, ".."), filePath)
          .replace(/\\/g, "/");

        const newPdfPath = "/" + relativePath;

        // =================================================
        // UPDATE RECEIPT
        // =================================================

        receipt.pdfPath = newPdfPath;

        await receipt.save();

        // =================================================
        // AUDIT LOG
        // =================================================

        await logAudit({
          action: "UPDATE",

          entity: "Receipt",

          entityId: receipt._id,

          userId: req.user.id,

          description: customerName
            ? `Generated receipt PDF ${receipt.receiptNumber} for ${customerName}`
            : `Generated receipt PDF ${receipt.receiptNumber}`,

          oldData: {
            pdfPath: oldPdfPath,
          },

          newData: {
            pdfPath: newPdfPath,
          },
        });

        // =================================================
        // RESPONSE
        // =================================================

        res.setHeader("Content-Type", "application/pdf");

        res.setHeader("Content-Disposition", `inline; filename="${fileName}"`);

        const pdfStream = fs.createReadStream(filePath);

        pdfStream.pipe(res);
      } catch (error) {
        console.error("SAVE RECEIPT PATH ERROR:", error);

        if (!res.headersSent) {
          res.status(500).json({
            message: error.message,
          });
        }
      }
    });

    // =================================================
    // WRITE ERROR
    // =================================================

    writeStream.on("error", (error) => {
      console.error("WRITE RECEIPT PDF ERROR:", error);

      if (!res.headersSent) {
        res.status(500).json({
          message: error.message,
        });
      }
    });
  } catch (error) {
    console.error("PDF RECEIPT ERROR:", error);

    if (!res.headersSent) {
      res.status(500).json({
        message: error.message,
      });
    }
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
        ? `Deleted receipt ${receipt.receiptNumber} for ${customerName}`
        : `Deleted receipt ${receipt.receiptNumber}`,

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
// HELPERS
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
