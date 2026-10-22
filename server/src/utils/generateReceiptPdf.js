const Receipt = require("../models/Receipt");
const Payment = require("../models/Payment");
const Account = require("../models/Account");
const Customer = require("../models/Customer");
const Trip = require("../models/Trip");

const PDFDocument = require("pdfkit");

const { uploadBuffer } = require("./cloudinaryFiles");
const { getTripCloudinaryFolder } = require("./tripCloudinaryFolders");
const logAudit = require("./auditLogger");

// =====================================================
// HELPERS
// =====================================================

const getCustomerName = (customer) => {
  if (!customer) {
    return "Non renseigné";
  }

  const frName = [
    customer.frFirstName,
    customer.frLastName,
  ]
    .filter(Boolean)
    .join(" ")
    .trim();

  if (frName) {
    return frName;
  }

  const arName = [
    customer.arFirstName,
    customer.arLastName,
  ]
    .filter(Boolean)
    .join(" ")
    .trim();

  return arName || "Non renseigné";
};

const getPaymentMethod = (method) => {
  const methods = {
    espece: "Espèce",
    cheque: "Chèque",
    virement: "Virement",
    versement: "Versement",
  };

  return methods[method] || method || "Non renseigné";
};

const formatMoney = (amount) => {
  return `${Number(amount || 0)
    .toFixed(2)
    .replace(/\B(?=(\d{3})+(?!\d))/g, " ")} DH`;
};

const formatDate = (date) => {
  if (!date) {
    return "";
  }

  // paymentDate is stored as YYYY-MM-DD.
  // Preserve that calendar date without timezone conversion.
  if (
    typeof date === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(date)
  ) {
    const [year, month, day] = date.split("-");
    const parsed = new Date(`${date}T00:00:00.000Z`);

    if (
      Number.isNaN(parsed.getTime()) ||
      parsed.toISOString().slice(0, 10) !== date
    ) {
      return "";
    }

    return `${day}/${month}/${year}`;
  }

  const d = new Date(date);

  if (Number.isNaN(d.getTime())) {
    return "";
  }

  const day = String(d.getDate()).padStart(2, "0");
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const year = d.getFullYear();

  return `${day}/${month}/${year}`;
};

const getDisplayValue = (value) => {
  if (value === null || value === undefined || value === "") {
    return "Non renseigné";
  }

  return String(value);
};

// =====================================================
// PDF TABLE HELPERS
// Black borders, white background, no colors.
// =====================================================

const BLACK = "#000000";
const WHITE = "#FFFFFF";

const PAGE_LEFT = 35;
const PAGE_RIGHT = 807;
const PAGE_WIDTH = PAGE_RIGHT - PAGE_LEFT;

const drawSectionTitle = (doc, title, y) => {
  doc
    .fillColor(BLACK)
    .font("Helvetica-Bold")
    .fontSize(10)
    .text(title, PAGE_LEFT, y, {
      width: PAGE_WIDTH,
    });

  doc
    .moveTo(PAGE_LEFT, y + 15)
    .lineTo(PAGE_RIGHT, y + 15)
    .strokeColor(BLACK)
    .lineWidth(0.7)
    .stroke();

  return y + 22;
};

const drawTableCell = (
  doc,
  {
    x,
    y,
    width,
    height,
    label,
    value,
    labelWidth = 100,
    valueBold = false,
    valueFontSize = 9,
  },
) => {
  doc
    .rect(x, y, width, height)
    .lineWidth(0.5)
    .strokeColor(BLACK)
    .stroke();

  const padding = 7;
  const labelText = label ? `${label}` : "";

  if (labelText) {
    doc
      .fillColor(BLACK)
      .font("Helvetica-Bold")
      .fontSize(8)
      .text(labelText, x + padding, y + 7, {
        width: Math.max(20, labelWidth - padding),
        height: height - 10,
        ellipsis: true,
      });
  }

  const valueX = x + labelWidth;
  const valueAvailableWidth = Math.max(
    20,
    width - labelWidth - padding,
  );

  doc
    .fillColor(BLACK)
    .font(valueBold ? "Helvetica-Bold" : "Helvetica")
    .fontSize(valueFontSize)
    .text(getDisplayValue(value), valueX, y + 6, {
      width: valueAvailableWidth,
      height: height - 10,
      ellipsis: true,
    });
};

const drawTableRow = (
  doc,
  {
    x = PAGE_LEFT,
    y,
    widths,
    height = 30,
    cells,
  },
) => {
  let currentX = x;

  cells.forEach((cell, index) => {
    drawTableCell(doc, {
      x: currentX,
      y,
      width: widths[index],
      height,
      ...cell,
    });

    currentX += widths[index];
  });

  return y + height;
};

const drawAmountBox = (doc, amount, amountInWords, y) => {
  const boxHeight = 65;

  doc
    .rect(PAGE_LEFT, y, PAGE_WIDTH, boxHeight)
    .lineWidth(0.8)
    .strokeColor(BLACK)
    .stroke();

  doc
    .fillColor(BLACK)
    .font("Helvetica-Bold")
    .fontSize(8)
    .text("MONTANT REÇU", PAGE_LEFT + 12, y + 10, {
      width: PAGE_WIDTH - 24,
      align: "center",
    });

  doc
    .font("Helvetica-Bold")
    .fontSize(17)
    .text(formatMoney(amount), PAGE_LEFT + 12, y + 23, {
      width: PAGE_WIDTH - 24,
      align: "center",
    });

  doc
    .font("Helvetica")
    .fontSize(8.5)
    .text(getDisplayValue(amountInWords), PAGE_LEFT + 12, y + 46, {
      width: PAGE_WIDTH - 24,
      align: "center",
      ellipsis: true,
    });

  return y + boxHeight;
};

// =====================================================
// GENERATE PDF BUFFER
// =====================================================

const generatePdfBuffer = (doc) =>
  new Promise((resolve, reject) => {
    const chunks = [];

    doc.on("data", (chunk) => {
      chunks.push(chunk);
    });

    doc.on("end", () => {
      resolve(Buffer.concat(chunks));
    });

    doc.on("error", reject);

    doc.end();
  });

// =====================================================
// GENERATE RECEIPT PDF
// =====================================================

const generateReceiptPdf = async (receiptId, userId) => {
  // ===================================================
  // RECEIPT
  // ===================================================

  const receipt = await Receipt.findById(receiptId)
    .populate("accountId")
    .populate("createdBy")
    .populate("paymentId");

  if (!receipt) {
    throw new Error("Receipt not found");
  }

  // ===================================================
  // PAYMENT
  // ===================================================

  const payment =
    receipt.paymentId &&
      typeof receipt.paymentId === "object" &&
      "amount" in receipt.paymentId
      ? receipt.paymentId
      : await Payment.findById(receipt.paymentId);

  if (!payment) {
    throw new Error("Payment not found");
  }

  // ===================================================
  // ACCOUNT
  // ===================================================

  const account =
    receipt.accountId &&
      typeof receipt.accountId === "object" &&
      "tripId" in receipt.accountId
      ? receipt.accountId
      : await Account.findById(receipt.accountId);

  if (!account) {
    throw new Error("Account not found");
  }

  // ===================================================
  // ACCOUNT CUSTOMERS
  // ===================================================

  const accountCustomers = await Customer.find({
    accountId: account._id,
  });

  // ===================================================
  // RESPONSIBLE CUSTOMER FIRST
  // ===================================================

  const responsibleCustomerId =
    account.responsibleCustomerId?.toString();

  const responsibleCustomer = accountCustomers.find(
    (customer) =>
      customer._id.toString() === responsibleCustomerId,
  );

  // ===================================================
  // ORDER CUSTOMERS
  // ===================================================

  const orderedCustomers = [
    ...(responsibleCustomer ? [responsibleCustomer] : []),

    ...accountCustomers.filter(
      (customer) =>
        !responsibleCustomer ||
        customer._id.toString() !==
        responsibleCustomer._id.toString(),
    ),
  ];

  // ===================================================
  // CLIENT NAME
  // ===================================================

  const customerName =
    orderedCustomers
      .map(getCustomerName)
      .filter(Boolean)
      .join(", ") || "Non renseigné";

  // ===================================================
  // PAYER
  // ===================================================

  const paidBy = payment.paidBy || "Non renseigné";

  // ===================================================
  // RECEIVED BY
  // ===================================================

  const receivedBy = payment.receivedBy || "Non renseigné";

  // ===================================================
  // TRIP
  // ===================================================

  const tripId = account.tripId?._id || account.tripId;

  const trip = await Trip.findById(tripId);

  if (!trip) {
    throw new Error("Trip not found");
  }

  // ===================================================
  // FINANCIAL SUMMARY
  // ===================================================

  const payments = await Payment.find({
    accountId: account._id,
  }).select("amount");

  const totalPaid = payments.reduce(
    (total, item) => total + Number(item.amount || 0),
    0,
  );

  const programPrice = Number(account.programPrice || 0);
  const agreedPrice = Number(account.agreedPrice || 0);

  const remaining = Math.max(agreedPrice - totalPaid, 0);

  // ===================================================
  // CLOUDINARY RECEIPT FOLDER
  // ===================================================

  const receiptsFolder = getTripCloudinaryFolder(
    trip,
    "receipts",
  );

  // ===================================================
  // FILE NAME
  // ===================================================

  const safeReceiptNumber = String(
    receipt.receiptNumber || receipt._id,
  ).replace(/[^a-zA-Z0-9_-]/g, "_");

  const fileName = `${safeReceiptNumber}.pdf`;

  // ===================================================
  // OLD PATH
  // ===================================================

  const oldPdfPath = receipt.pdfPath || null;

  // ===================================================
  // PDF DOCUMENT
  // A4 LANDSCAPE, BLACK AND WHITE
  // ===================================================

  const doc = new PDFDocument({
    size: "A4",
    layout: "landscape",
    margins: {
      top: 10,
      bottom: 5,
      left: PAGE_LEFT,
      right: 35,
    },
    bufferPages: true,
    autoFirstPage: true,
  });

  // ===================================================
  // HEADER
  // ===================================================

  doc
    .fillColor(BLACK)
    .font("Helvetica-Bold")
    .fontSize(19)
    .text("TAKO TOURS", PAGE_LEFT, 25, {
      width: PAGE_WIDTH,
      align: "center",
    });

  doc
    .font("Helvetica")
    .fontSize(9)
    .text("Agence de voyages", PAGE_LEFT, 49, {
      width: PAGE_WIDTH,
      align: "center",
    });

  doc
    .moveTo(PAGE_LEFT, 66)
    .lineTo(PAGE_RIGHT, 66)
    .lineWidth(0.8)
    .strokeColor(BLACK)
    .stroke();

  doc
    .font("Helvetica-Bold")
    .fontSize(14)
    .text("REÇU DE PAIEMENT", PAGE_LEFT, 75, {
      width: PAGE_WIDTH,
      align: "center",
    });

  // ===================================================
  // RECEIPT NUMBER AND DATES
  // ===================================================

  const metaY = 101;

  drawTableRow(doc, {
    y: metaY,
    height: 29,
    widths: [PAGE_WIDTH * 0.36, PAGE_WIDTH * 0.32, PAGE_WIDTH * 0.32],
    cells: [
      {
        label: "N° REÇU :",
        value: receipt.receiptNumber || receipt._id,
        labelWidth: 75,
        valueBold: true,
      },
      {
        label: "DATE PAIEMENT :",
        value: formatDate(payment.paymentDate) || "Non renseigné",
        labelWidth: 105,
      },
      {
        label: "DATE ÉMISSION :",
        value: formatDate(payment.issueDate) || "Non renseigné",
        labelWidth: 100,
      },
    ],
  });

  // ===================================================
  // TRIP AND CLIENT INFORMATION
  // ===================================================

  let y = 143;

  y = drawSectionTitle(doc, "CLIENT ET VOYAGE", y);

  y = drawTableRow(doc, {
    y,
    height: 31,
    widths: [PAGE_WIDTH * 0.57, PAGE_WIDTH * 0.43],
    cells: [
      {
        label: "CLIENT(S) :",
        value: customerName,
        labelWidth: 75,
      },
      {
        label: "VOL / VOYAGE :",
        value: trip.name || "Vol non renseigné",
        labelWidth: 100,
      },
    ],
  });

  y = drawTableRow(doc, {
    y,
    height: 29,
    widths: [PAGE_WIDTH * 0.5, PAGE_WIDTH * 0.5],
    cells: [
      {
        label: "PAYÉ PAR :",
        value: paidBy,
        labelWidth: 75,
      },
      {
        label: "REÇU PAR :",
        value: receivedBy,
        labelWidth: 75,
      },
    ],
  });

  // ===================================================
  // PAYMENT DETAILS
  // ===================================================

  y += 13;

  y = drawSectionTitle(doc, "DÉTAILS DU PAIEMENT", y);

  const paymentCells = [
    {
      label: "MODE :",
      value: getPaymentMethod(payment.method),
      labelWidth: 65,
    },
    {
      label: "BANQUE :",
      value: payment.bank || "—",
      labelWidth: 65,
    },
    {
      label: "N° CHÈQUE :",
      value: payment.chequeNumber || "—",
      labelWidth: 80,
    },
    {
      label: "RÉFÉRENCE :",
      value: payment.reference || "—",
      labelWidth: 80,
    },
  ];

  y = drawTableRow(doc, {
    y,
    height: 30,
    widths: [
      PAGE_WIDTH * 0.25,
      PAGE_WIDTH * 0.25,
      PAGE_WIDTH * 0.25,
      PAGE_WIDTH * 0.25,
    ],
    cells: paymentCells,
  });

  // ===================================================
  // AMOUNT
  // ===================================================

  y += 13;

  y = drawSectionTitle(doc, "MONTANT DU PAIEMENT", y);

  y = drawAmountBox(
    doc,
    payment.amount,
    payment.amountInWords,
    y,
  );

  // ===================================================
  // FINANCIAL SUMMARY
  // ===================================================

  y += 13;

  y = drawSectionTitle(
    doc,
    "SITUATION FINANCIÈRE DU COMPTE",
    y,
  );

  const financialRows = [
    ["PRIX PROGRAMME", formatMoney(programPrice)],
    ["PRIX CONVENU", formatMoney(agreedPrice)],
    ["TOTAL PAYÉ", formatMoney(totalPaid)],
    ["RESTE À PAYER", formatMoney(remaining)],
  ];

  const financialColumnWidth = PAGE_WIDTH / financialRows.length;
  let financialX = PAGE_LEFT;

  financialRows.forEach(([label, value], index) => {
    const width =
      index === financialRows.length - 1
        ? PAGE_RIGHT - financialX
        : financialColumnWidth;

    doc
      .rect(financialX, y, width, 39)
      .lineWidth(0.6)
      .strokeColor(BLACK)
      .stroke();

    doc
      .fillColor(BLACK)
      .font("Helvetica")
      .fontSize(8)
      .text(label, financialX + 6, y + 6, {
        width: width - 12,
        align: "center",
        ellipsis: true,
      });

    doc
      .font("Helvetica-Bold")
      .fontSize(10)
      .text(value, financialX + 6, y + 20, {
        width: width - 12,
        align: "center",
        ellipsis: true,
      });

    financialX += width;
  });

  y += 39;

  // ===================================================
  // NOTE
  // Display only when present.
  // ===================================================

  if (payment.note) {
    y += 12;

    y = drawSectionTitle(doc, "NOTE", y);

    doc
      .fillColor(BLACK)
      .font("Helvetica")
      .fontSize(8.5)
      .text(payment.note, PAGE_LEFT, y, {
        width: PAGE_WIDTH,
        height: Math.max(15, 555 - y),
        ellipsis: true,
      });
  }

  // =====================================================
  // FOOTER
  // FIXED POSITION — KEEP ON FIRST PAGE
  // =====================================================

  doc
    .moveTo(PAGE_LEFT, 550)
    .lineTo(PAGE_RIGHT, 550)
    .lineWidth(0.6)
    .strokeColor(BLACK)
    .stroke();

  doc
    .fillColor(BLACK)
    .font("Helvetica")
    .fontSize(8)
    .text(
      "TAKO TOURS — Merci pour votre confiance.",
      PAGE_LEFT,
      558,
      {
        width: PAGE_WIDTH,
        align: "center",
        lineBreak: false,
      },
    );
  // ===================================================
  // GENERATE PDF BUFFER
  // ===================================================

  const pdfBuffer = await generatePdfBuffer(doc);

  // ===================================================
  // UPLOAD PDF TO CLOUDINARY
  // ===================================================

  const uploadResult = await uploadBuffer(pdfBuffer, {
    folder: receiptsFolder,
    publicId: fileName,
    resourceType: "image",
    format: "pdf",
  });

  if (!uploadResult?.secure_url) {
    throw new Error("Receipt PDF upload to Cloudinary failed");
  }

  const newPdfPath = uploadResult.secure_url;

  // ===================================================
  // SAVE CLOUDINARY URL
  // ===================================================

  receipt.pdfPath = newPdfPath;

  await receipt.save();

  // ===================================================
  // AUDIT
  // ===================================================

  await logAudit({
    action: "UPDATE",
    entity: "Receipt",
    entityId: receipt._id,
    userId,
    description:
      `تم إنشاء ملف PDF للوصول رقم ${receipt.receiptNumber}.`,
    oldData: {
      pdfPath: oldPdfPath,
    },
    newData: {
      pdfPath: newPdfPath,
    },
  });

  return newPdfPath;
};

module.exports = generateReceiptPdf;