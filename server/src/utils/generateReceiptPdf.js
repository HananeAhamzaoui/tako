const fs = require("fs");
const path = require("path");

const Receipt = require("../models/Receipt");
const Payment = require("../models/Payment");
const Account = require("../models/Account");
const Customer = require("../models/Customer");
const Trip = require("../models/Trip");

const PDFDocument = require("pdfkit");
const { getTripFolderPath } = require("./tripFolders");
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

    if (arName) {
        return arName;
    }

    return "Non renseigné";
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

    const d = new Date(date);

    if (Number.isNaN(d.getTime())) {
        return "";
    }

    const day = String(d.getDate()).padStart(2, "0");
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const year = d.getFullYear();

    return `${day}/${month}/${year}`;
};

// =====================================================
// DRAW HELPERS
// =====================================================

const drawSectionTitle = (doc, title, y) => {
    doc
        .fillColor("#1F2937")
        .font("Helvetica-Bold")
        .fontSize(10)
        .text(title, 50, y);

    doc
        .moveTo(50, y + 15)
        .lineTo(545, y + 15)
        .strokeColor("#E5E7EB")
        .lineWidth(1)
        .stroke();
};

const drawLabelValue = (
    doc,
    label,
    value,
    x,
    y,
    labelWidth = 75,
    valueWidth = 170
) => {
    doc
        .fillColor("#6B7280")
        .font("Helvetica")
        .fontSize(8.5)
        .text(label, x, y, {
            width: labelWidth,
        });

    doc
        .fillColor("#1F2937")
        .font("Helvetica-Bold")
        .fontSize(8.5)
        .text(value || "Non renseigné", x + labelWidth, y, {
            width: valueWidth,
        });
};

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
        receipt.paymentId ||
        (await Payment.findById(receipt.paymentId));

    if (!payment) {
        throw new Error("Payment not found");
    }

    // ===================================================
    // ACCOUNT
    // ===================================================

    const account =
        receipt.accountId ||
        (await Account.findById(receipt.accountId));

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
            customer._id.toString() === responsibleCustomerId
    );

    // ===================================================
    // ORDER CUSTOMERS
    // ===================================================

    const orderedCustomers = [
        ...(responsibleCustomer
            ? [responsibleCustomer]
            : []),

        ...accountCustomers.filter(
            (customer) =>
                !responsibleCustomer ||
                customer._id.toString() !==
                responsibleCustomer._id.toString()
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

    const paidBy =
        payment.paidBy || "Non renseigné";

    // ===================================================
    // RECEIVED BY
    // ===================================================

    const receivedBy =
        payment.receivedBy || "Non renseigné";

    // ===================================================
    // TRIP
    // ===================================================

    const trip = await Trip.findById(account.tripId);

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
        (total, item) =>
            total + Number(item.amount || 0),
        0
    );

    const programPrice = Number(
        account.programPrice || 0
    );

    const agreedPrice = Number(
        account.agreedPrice || 0
    );

    const remaining = Math.max(
        agreedPrice - totalPaid,
        0
    );

    // ===================================================
    // RECEIPTS FOLDER
    // ===================================================

    const receiptsFolder = getTripFolderPath(
        trip,
        "receipts"
    );

    fs.mkdirSync(receiptsFolder, {
        recursive: true,
    });

    // ===================================================
    // FILE
    // ===================================================

    const fileName =
        `${receipt.receiptNumber}.pdf`;

    const filePath = path.join(
        receiptsFolder,
        fileName
    );

    // ===================================================
    // OLD PATH
    // ===================================================

    const oldPdfPath =
        receipt.pdfPath || null;

    // ===================================================
    // PDF
    // ===================================================

    const doc = new PDFDocument({
        size: "A4",
        margins: {
            top: 30,
            bottom: 30,
            left: 50,
            right: 50,
        },
    });

    const writeStream =
        fs.createWriteStream(filePath);

    doc.pipe(writeStream);

    // ===================================================
    // COLORS
    // ===================================================

    const BLUE = "#155EEF";
    const DARK_BLUE = "#12305B";
    const ORANGE = "#F59E0B";
    const DARK = "#1F2937";
    const GRAY = "#6B7280";
    const LIGHT_GRAY = "#F8FAFC";
    const BORDER = "#E2E8F0";
    const GREEN = "#15803D";
    const RED = "#DC2626";
    const WHITE = "#FFFFFF";

    // ===================================================
    // HEADER
    // ===================================================

    doc
        .roundedRect(50, 30, 495, 72, 8)
        .fillColor(LIGHT_GRAY)
        .fill();

    // Company name
    doc
        .fillColor(DARK_BLUE)
        .font("Helvetica-Bold")
        .fontSize(21)
        .text("TAKO TOURS", 68, 45);

    // Company subtitle
    doc
        .fillColor(GRAY)
        .font("Helvetica")
        .fontSize(8)
        .text("Agence de voyages", 69, 70);

    // Receipt title
    doc
        .fillColor(BLUE)
        .font("Helvetica-Bold")
        .fontSize(17)
        .text(
            "REÇU DE PAIEMENT",
            300,
            45,
            {
                width: 225,
                align: "right",
            }
        );

    // Receipt number
    doc
        .fillColor(DARK)
        .font("Helvetica-Bold")
        .fontSize(8.5)
        .text(
            `N° ${receipt.receiptNumber}`,
            300,
            69,
            {
                width: 225,
                align: "right",
            }
        );

    // ===================================================
    // TWO DATES
    // ===================================================

    // Actual payment date
    doc
        .fillColor(GRAY)
        .font("Helvetica")
        .fontSize(7.5)
        .text(
            `Paiement : ${formatDate(
                payment.paymentDate
            )}`,
            300,
            81,
            {
                width: 225,
                align: "right",
            }
        );

    // Receipt issue / creation date
    doc
        .fillColor(GRAY)
        .font("Helvetica")
        .fontSize(7.5)
        .text(
            `Émis le : ${formatDate(
                payment.issueDate
            )}`,
            300,
            92,
            {
                width: 225,
                align: "right",
            }
        );

    // ===================================================
    // VOL INFO
    // ===================================================

    doc
        .roundedRect(50, 115, 495, 43, 6)
        .fillColor(DARK_BLUE)
        .fill();

    doc
        .fillColor("#CBD5E1")
        .font("Helvetica")
        .fontSize(7.5)
        .text("VOL", 68, 127);

    doc
        .fillColor(WHITE)
        .font("Helvetica-Bold")
        .fontSize(10.5)
        .text(
            trip.name || "Vol non renseigné",
            68,
            139,
            {
                width: 440,
            }
        );

    // ===================================================
    // CLIENT
    // ===================================================

    drawSectionTitle(
        doc,
        "INFORMATIONS CLIENT",
        177
    );

    doc
        .roundedRect(50, 198, 495, 64, 6)
        .fillColor(LIGHT_GRAY)
        .fill();

    drawLabelValue(
        doc,
        "Client :",
        customerName,
        68,
        214,
        60,
        430
    );

    drawLabelValue(
        doc,
        "Payé par :",
        paidBy,
        68,
        239,
        60,
        170
    );

    drawLabelValue(
        doc,
        "Reçu par :",
        receivedBy,
        300,
        239,
        65,
        160
    );

    // ===================================================
    // PAYMENT
    // ===================================================

    drawSectionTitle(
        doc,
        "DÉTAILS DU PAIEMENT",
        280
    );

    doc
        .roundedRect(50, 301, 495, 68, 6)
        .lineWidth(1)
        .strokeColor(BORDER)
        .stroke();

    drawLabelValue(
        doc,
        "Mode :",
        getPaymentMethod(payment.method),
        68,
        318,
        60,
        150
    );

    if (payment.bank) {
        drawLabelValue(
            doc,
            "Banque :",
            payment.bank,
            300,
            318,
            60,
            160
        );
    }

    if (payment.chequeNumber) {
        drawLabelValue(
            doc,
            "N° chèque :",
            payment.chequeNumber,
            68,
            343,
            60,
            150
        );
    }

    if (payment.reference) {
        drawLabelValue(
            doc,
            "Référence :",
            payment.reference,
            300,
            343,
            65,
            160
        );
    }

    // ===================================================
    // CURRENT PAYMENT
    // ===================================================

    doc
        .roundedRect(50, 387, 495, 72, 8)
        .fillColor(ORANGE)
        .fill();

    doc
        .fillColor(WHITE)
        .font("Helvetica-Bold")
        .fontSize(8.5)
        .text(
            "MONTANT DE CE PAIEMENT",
            70,
            401
        );

    doc
        .font("Helvetica-Bold")
        .fontSize(22)
        .text(
            formatMoney(payment.amount),
            70,
            417
        );

    doc
        .font("Helvetica")
        .fontSize(7.5)
        .text(
            payment.amountInWords || "",
            285,
            422,
            {
                width: 235,
                align: "right",
            }
        );

    // ===================================================
    // FINANCIAL SUMMARY
    // ===================================================

    drawSectionTitle(
        doc,
        "SITUATION DU COMPTE",
        478
    );

    doc
        .roundedRect(50, 499, 495, 91, 7)
        .fillColor(LIGHT_GRAY)
        .fill();

    // Program price
    doc
        .fillColor(GRAY)
        .font("Helvetica")
        .fontSize(8.5)
        .text(
            "Prix programme",
            70,
            515
        );

    doc
        .fillColor(DARK)
        .font("Helvetica-Bold")
        .fontSize(9.5)
        .text(
            formatMoney(programPrice),
            350,
            513,
            {
                width: 165,
                align: "right",
            }
        );

    // Agreed price
    doc
        .fillColor(GRAY)
        .font("Helvetica")
        .fontSize(8.5)
        .text(
            "Prix convenu",
            70,
            536
        );

    doc
        .fillColor(DARK)
        .font("Helvetica-Bold")
        .fontSize(9.5)
        .text(
            formatMoney(agreedPrice),
            350,
            534,
            {
                width: 165,
                align: "right",
            }
        );

    // Total paid
    doc
        .fillColor(GRAY)
        .font("Helvetica")
        .fontSize(8.5)
        .text(
            "Total payé",
            70,
            557
        );

    doc
        .fillColor(GREEN)
        .font("Helvetica-Bold")
        .fontSize(9.5)
        .text(
            formatMoney(totalPaid),
            350,
            555,
            {
                width: 165,
                align: "right",
            }
        );

    // Remaining
    doc
        .fillColor(GRAY)
        .font("Helvetica")
        .fontSize(8.5)
        .text(
            "Reste à payer",
            70,
            578
        );

    doc
        .fillColor(
            remaining > 0 ? RED : GREEN
        )
        .font("Helvetica-Bold")
        .fontSize(9.5)
        .text(
            formatMoney(remaining),
            350,
            576,
            {
                width: 165,
                align: "right",
            }
        );

    // ===================================================
    // NOTE
    // ===================================================

    let signatureY = 650;

    if (payment.note) {
        doc
            .fillColor(DARK)
            .font("Helvetica-Bold")
            .fontSize(8.5)
            .text(
                "Note",
                50,
                610
            );

        doc
            .fillColor(GRAY)
            .font("Helvetica")
            .fontSize(7.5)
            .text(
                payment.note,
                50,
                626,
                {
                    width: 495,
                    height: 25,
                }
            );

        signatureY = 675;
    }

    // ===================================================
    // SIGNATURES
    // ===================================================

    doc
        .fillColor(DARK)
        .font("Helvetica-Bold")
        .fontSize(8)
        .text(
            "Signature du client",
            70,
            signatureY,
            {
                width: 170,
                align: "center",
            }
        );

    doc
        .fillColor(DARK)
        .font("Helvetica-Bold")
        .fontSize(8)
        .text(
            "Signature de l'agence",
            335,
            signatureY,
            {
                width: 170,
                align: "center",
            }
        );

    // Signature lines
    doc
        .moveTo(70, signatureY + 42)
        .lineTo(240, signatureY + 42)
        .strokeColor("#94A3B8")
        .lineWidth(1)
        .stroke();

    doc
        .moveTo(335, signatureY + 42)
        .lineTo(505, signatureY + 42)
        .strokeColor("#94A3B8")
        .lineWidth(1)
        .stroke();

    // ===================================================
    // FOOTER
    // ===================================================

    const footerY = 775;

    doc
        .moveTo(50, footerY)
        .lineTo(545, footerY)
        .strokeColor(BORDER)
        .lineWidth(1)
        .stroke();

    doc
        .fillColor(DARK_BLUE)
        .font("Helvetica-Bold")
        .fontSize(8)
        .text(
            "TAKO TOURS",
            50,
            footerY + 10
        );

    doc
        .fillColor(GRAY)
        .font("Helvetica")
        .fontSize(7)
        .text(
            "Merci pour votre confiance.",
            50,
            footerY + 24
        );

    // ===================================================
    // END PDF
    // ===================================================

    doc.end();

    // ===================================================
    // WAIT FOR FILE
    // ===================================================

    await new Promise((resolve, reject) => {
        writeStream.on("finish", resolve);
        writeStream.on("error", reject);
    });

    // ===================================================
    // RELATIVE PATH
    // ===================================================

    const relativePath = path.relative(
        path.join(__dirname, ".."),
        filePath
    );

    const newPdfPath =
        `/${relativePath.replace(/\\/g, "/")}`;

    // ===================================================
    // SAVE PDF PATH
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