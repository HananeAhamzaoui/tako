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

      if (!customerName) {
        customerName = "Non renseigné";
      }
    }

    // =================================================
    // PAYMENT PEOPLE
    // =================================================

    const paidBy = payment.paidBy?.trim() || "Non renseigné";

    const receivedBy = payment.receivedBy?.trim() || "Non renseigné";

    // =================================================
    // TRIP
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

      margins: {
        top: 45,
        bottom: 45,
        left: 50,
        right: 50,
      },
    });

    const writeStream = fs.createWriteStream(filePath);

    doc.pipe(writeStream);

    // =================================================
    // COLORS
    // =================================================

    const BLUE = "#0066CC";
    const ORANGE = "#F7941D";
    const DARK = "#222222";
    const GRAY = "#666666";
    const LIGHT_GRAY = "#F5F7FA";
    const BORDER = "#D9DEE5";
    const WHITE = "#FFFFFF";

    // =================================================
    // HEADER
    // =================================================

    const headerTop = 45;

    doc.save().rect(0, 0, doc.page.width, 7).fill(BLUE).restore();

    // =================================================
    // LOGO
    // =================================================

    doc
      .font("Helvetica-Bold")
      .fontSize(27)
      .fillColor(BLUE)
      .text("TAKO", 50, headerTop);

    doc.font("Helvetica-Bold").fontSize(27).fillColor(ORANGE).text(" TOURS");

    doc
      .font("Helvetica")
      .fontSize(9)
      .fillColor(GRAY)
      .text("Agence de voyages")
      .text("Rabat, Maroc");

    if (account.phone) {
      doc.text(`Tél : ${account.phone}`);
    }

    // =================================================
    // RECEIPT TITLE
    // =================================================

    doc
      .font("Helvetica-Bold")
      .fontSize(23)
      .fillColor(DARK)
      .text("REÇU DE PAIEMENT", 300, headerTop + 5, {
        width: 245,
        align: "right",
      });

    doc
      .font("Helvetica")
      .fontSize(10)
      .fillColor(GRAY)
      .text(`N° ${receipt.receiptNumber}`, 300, headerTop + 38, {
        width: 245,
        align: "right",
      });

    const paymentDate =
      payment.paymentDate || payment.issueDate || receipt.createdAt;

    doc
      .font("Helvetica")
      .fontSize(10)
      .fillColor(GRAY)
      .text(`Date : ${formatDate(paymentDate)}`, 300, headerTop + 54, {
        width: 245,
        align: "right",
      });

    // =================================================
    // HEADER SEPARATOR
    // =================================================

    doc
      .moveTo(50, 145)
      .lineTo(doc.page.width - 50, 145)
      .lineWidth(1)
      .strokeColor(BORDER)
      .stroke();

    // =================================================
    // CLIENT SECTION
    // =================================================

    doc
      .font("Helvetica-Bold")
      .fontSize(11)
      .fillColor(BLUE)
      .text("INFORMATIONS CLIENT", 50, 175);

    doc
      .roundedRect(50, 195, doc.page.width - 100, 115, 8)
      .fillAndStroke(LIGHT_GRAY, BORDER);

    // =================================================
    // CLIENT NAME
    // =================================================

    doc
      .font("Helvetica-Bold")
      .fontSize(10)
      .fillColor(DARK)
      .text("Client", 70, 215);

    doc
      .font("Helvetica")
      .fontSize(11)
      .fillColor(DARK)
      .text(customerName, 150, 214);

    // =================================================
    // PHONE
    // =================================================

    doc
      .font("Helvetica-Bold")
      .fontSize(10)
      .fillColor(DARK)
      .text("Téléphone", 70, 238);

    doc
      .font("Helvetica")
      .fontSize(10)
      .fillColor(DARK)
      .text(account.phone || "-", 150, 237);

    // =================================================
    // PAID BY
    // =================================================

    doc
      .font("Helvetica-Bold")
      .fontSize(10)
      .fillColor(DARK)
      .text("Payé par", 70, 261);

    doc.font("Helvetica").fontSize(10).fillColor(DARK).text(paidBy, 150, 260);

    // =================================================
    // RECEIVED BY
    // =================================================

    doc
      .font("Helvetica-Bold")
      .fontSize(10)
      .fillColor(DARK)
      .text("Reçu par", 330, 261);

    doc
      .font("Helvetica")
      .fontSize(10)
      .fillColor(DARK)
      .text(receivedBy, 400, 260);

    // =================================================
    // PAYMENT INFORMATION
    // =================================================

    doc
      .font("Helvetica-Bold")
      .fontSize(11)
      .fillColor(BLUE)
      .text("DÉTAIL DU PAIEMENT", 50, 340);

    // =================================================
    // PAYMENT METHOD
    // =================================================

    doc
      .roundedRect(50, 362, doc.page.width - 100, 48, 7)
      .fillAndStroke(WHITE, BORDER);

    doc
      .font("Helvetica-Bold")
      .fontSize(10)
      .fillColor(GRAY)
      .text("Mode de paiement", 70, 381);

    doc
      .font("Helvetica-Bold")
      .fontSize(11)
      .fillColor(DARK)
      .text(getPaymentMethod(payment.method), 230, 380);

    // =================================================
    // OPTIONAL PAYMENT DETAILS
    // =================================================

    let detailY = 430;

    if (payment.bank) {
      doc
        .font("Helvetica")
        .fontSize(10)
        .fillColor(GRAY)
        .text(`Banque : ${payment.bank}`, 60, detailY);

      detailY += 18;
    }

    if (payment.chequeNumber) {
      doc
        .font("Helvetica")
        .fontSize(10)
        .fillColor(GRAY)
        .text(`N° du chèque : ${payment.chequeNumber}`, 60, detailY);

      detailY += 18;
    }

    if (payment.reference) {
      doc
        .font("Helvetica")
        .fontSize(10)
        .fillColor(GRAY)
        .text(`Référence : ${payment.reference}`, 60, detailY);

      detailY += 18;
    }

    // =================================================
    // AMOUNT BOX
    // =================================================

    const amountBoxY = Math.max(detailY + 25, 470);

    doc.roundedRect(50, amountBoxY, doc.page.width - 100, 125, 10).fill(ORANGE);

    // =================================================
    // AMOUNT LABEL
    // =================================================

    doc
      .font("Helvetica")
      .fontSize(13)
      .fillColor(WHITE)
      .text("MONTANT REÇU", 50, amountBoxY + 22, {
        width: doc.page.width - 100,
        align: "center",
      });

    // =================================================
    // AMOUNT
    // =================================================

    doc
      .font("Helvetica-Bold")
      .fontSize(31)
      .fillColor(WHITE)
      .text(formatMoney(payment.amount), 50, amountBoxY + 48, {
        width: doc.page.width - 100,
        align: "center",
      });

    // =================================================
    // AMOUNT IN WORDS
    // =================================================

    if (payment.amountInWords) {
      doc
        .font("Helvetica")
        .fontSize(10)
        .fillColor(GRAY)
        .text(
          `Montant en lettres : ${payment.amountInWords}`,
          60,
          amountBoxY + 145,
          {
            width: doc.page.width - 120,
            align: "center",
          },
        );
    }

    // =================================================
    // NOTE
    // =================================================

    let footerStart = amountBoxY + 180;

    if (payment.note) {
      doc
        .font("Helvetica-Bold")
        .fontSize(10)
        .fillColor(DARK)
        .text("Note", 50, footerStart);

      doc
        .font("Helvetica")
        .fontSize(10)
        .fillColor(GRAY)
        .text(payment.note, 50, footerStart + 18, {
          width: doc.page.width - 100,
        });

      footerStart += 55;
    }

    // =================================================
    // SIGNATURES
    // =================================================

    const signatureY = Math.min(footerStart + 35, 680);

    doc
      .font("Helvetica")
      .fontSize(10)
      .fillColor(DARK)
      .text("Signature client", 70, signatureY, {
        width: 170,
        align: "center",
      });

    doc
      .moveTo(70, signatureY + 45)
      .lineTo(240, signatureY + 45)
      .lineWidth(1)
      .strokeColor(GRAY)
      .stroke();

    doc
      .font("Helvetica")
      .fontSize(10)
      .fillColor(DARK)
      .text("Signature agence", 365, signatureY, {
        width: 170,
        align: "center",
      });

    doc
      .moveTo(365, signatureY + 45)
      .lineTo(535, signatureY + 45)
      .lineWidth(1)
      .strokeColor(GRAY)
      .stroke();

    // =================================================
    // FOOTER
    // =================================================

    doc
      .moveTo(50, 755)
      .lineTo(doc.page.width - 50, 755)
      .lineWidth(1)
      .strokeColor(BORDER)
      .stroke();

    doc
      .font("Helvetica-Bold")
      .fontSize(9)
      .fillColor(BLUE)
      .text("TAKO TOURS", 50, 770);

    doc
      .font("Helvetica")
      .fontSize(8)
      .fillColor(GRAY)
      .text("Merci pour votre confiance.", 200, 770, {
        width: 195,
        align: "center",
      });

    doc
      .font("Helvetica")
      .fontSize(8)
      .fillColor(GRAY)
      .text("Document généré électroniquement", 400, 770, {
        width: 145,
        align: "right",
      });

    // =================================================
    // FINISH PDF
    // =================================================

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
            ? `تم إنشاء ملف PDF للإيصال رقم ${receipt.receiptNumber} للعميل ${customerName}.`
            : `تم إنشاء ملف PDF للإيصال رقم ${receipt.receiptNumber}.`,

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
