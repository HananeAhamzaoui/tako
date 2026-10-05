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

    const fileName = `${receipt.receiptNumber}.pdf`;

    const filePath = path.join(
        receiptsFolder,
        fileName
    );

    // ===================================================
    // OLD PATH
    // ===================================================

    const oldPdfPath = receipt.pdfPath || null;

    // ===================================================
    // PDF
    // ===================================================

    const doc = new PDFDocument({
        size: "A4",
        margins: {
            top: 50,
            bottom: 50,
            left: 50,
            right: 50,
        },
    });

    const writeStream = fs.createWriteStream(filePath);

    doc.pipe(writeStream);

    // ===================================================
    // COLORS
    // ===================================================

    const BLUE = "#0066CC";
    const ORANGE = "#F7941D";
    const DARK = "#222222";
    const GRAY = "#666666";
    const LIGHT_GRAY = "#F5F7FA";
    const BORDER = "#D9DEE5";
    const WHITE = "#FFFFFF";

    // ===================================================
    // HEADER
    // ===================================================

    doc
        .fillColor(BLUE)
        .fontSize(22)
        .font("Helvetica-Bold")
        .text("TAKO TOURS", 50, 50);

    doc
        .fillColor(GRAY)
        .fontSize(9)
        .font("Helvetica")
        .text("Agence de voyages", 50, 78);

    doc
        .fillColor(GRAY)
        .fontSize(9)
        .text("Tél : +212 ...", 50, 92);

    doc
        .fillColor(BLUE)
        .fontSize(20)
        .font("Helvetica-Bold")
        .text(
            "REÇU DE PAIEMENT",
            300,
            55,
            {
                width: 245,
                align: "right",
            }
        );

    doc
        .fillColor(GRAY)
        .fontSize(10)
        .font("Helvetica")
        .text(
            `N° ${receipt.receiptNumber}`,
            300,
            82,
            {
                width: 245,
                align: "right",
            }
        );

    doc.text(
        `Date : ${formatDate(
            payment.issueDate || payment.paymentDate
        )}`,
        300,
        97,
        {
            width: 245,
            align: "right",
        }
    );

    // ===================================================
    // SEPARATOR
    // ===================================================

    doc
        .moveTo(50, 125)
        .lineTo(545, 125)
        .strokeColor(ORANGE)
        .lineWidth(2)
        .stroke();

    // ===================================================
    // CLIENT SECTION
    // ===================================================

    doc
        .fillColor(DARK)
        .fontSize(13)
        .font("Helvetica-Bold")
        .text("CLIENT", 50, 150);

    doc
        .roundedRect(50, 175, 495, 90, 6)
        .fillColor(LIGHT_GRAY)
        .fill();

    doc
        .fillColor(DARK)
        .fontSize(10)
        .font("Helvetica-Bold")
        .text("Client :", 70, 195);

    doc
        .font("Helvetica")
        .text(customerName, 135, 195, {
            width: 390,
        });

    doc
        .font("Helvetica-Bold")
        .text("Payé par :", 70, 235);

    doc
        .font("Helvetica")
        .text(paidBy, 135, 235, {
            width: 140,
        });

    doc
        .font("Helvetica-Bold")
        .text("Reçu par :", 300, 235);

    doc
        .font("Helvetica")
        .text(receivedBy, 365, 235, {
            width: 160,
        });

    // ===================================================
    // PAYMENT SECTION
    // ===================================================

    doc
        .fillColor(DARK)
        .fontSize(13)
        .font("Helvetica-Bold")
        .text("DÉTAILS DU PAIEMENT", 50, 295);

    doc
        .roundedRect(50, 320, 495, 100, 6)
        .lineWidth(1)
        .strokeColor(BORDER)
        .stroke();

    doc
        .fillColor(DARK)
        .fontSize(10)
        .font("Helvetica-Bold")
        .text("Mode :", 70, 342);

    doc
        .font("Helvetica")
        .text(
            getPaymentMethod(payment.method),
            135,
            342
        );

    let currentY = 362;

    if (payment.bank) {
        doc
            .font("Helvetica-Bold")
            .text("Banque :", 70, currentY);

        doc
            .font("Helvetica")
            .text(payment.bank, 135, currentY);

        currentY += 20;
    }

    if (payment.chequeNumber) {
        doc
            .font("Helvetica-Bold")
            .text("N° chèque :", 70, currentY);

        doc
            .font("Helvetica")
            .text(payment.chequeNumber, 135, currentY);

        currentY += 20;
    }

    if (payment.reference) {
        doc
            .font("Helvetica-Bold")
            .text("Référence :", 300, 342);

        doc
            .font("Helvetica")
            .text(payment.reference, 365, 342);
    }

    // ===================================================
    // AMOUNT
    // ===================================================

    doc
        .roundedRect(50, 445, 495, 105, 8)
        .fillColor(ORANGE)
        .fill();

    doc
        .fillColor(WHITE)
        .fontSize(11)
        .font("Helvetica-Bold")
        .text("MONTANT REÇU", 70, 465);

    doc
        .fontSize(24)
        .font("Helvetica-Bold")
        .text(
            formatMoney(payment.amount),
            70,
            487
        );

    doc
        .fontSize(9)
        .font("Helvetica")
        .text(
            payment.amountInWords || "",
            70,
            525,
            {
                width: 450,
            }
        );

    // ===================================================
    // NOTE
    // ===================================================

    if (payment.note) {
        doc
            .fillColor(DARK)
            .fontSize(11)
            .font("Helvetica-Bold")
            .text("Note :", 50, 580);

        doc
            .font("Helvetica")
            .fontSize(10)
            .text(payment.note, 50, 600, {
                width: 495,
            });
    }

    // ===================================================
    // SIGNATURES
    // ===================================================

    const signatureY = payment.note ? 670 : 600;

    doc
        .fillColor(DARK)
        .fontSize(10)
        .font("Helvetica-Bold")
        .text(
            "Signature du payeur",
            80,
            signatureY
        );

    doc.text(
        "Signature de l'agence",
        360,
        signatureY
    );

    doc
        .moveTo(60, signatureY + 35)
        .lineTo(220, signatureY + 35)
        .strokeColor(BORDER)
        .stroke();

    doc
        .moveTo(335, signatureY + 35)
        .lineTo(495, signatureY + 35)
        .strokeColor(BORDER)
        .stroke();

    // ===================================================
    // FOOTER
    // ===================================================

    doc
        .moveTo(50, 760)
        .lineTo(545, 760)
        .strokeColor(BORDER)
        .stroke();

    doc
        .fillColor(BLUE)
        .fontSize(10)
        .font("Helvetica-Bold")
        .text(
            "TAKO TOURS",
            50,
            775
        );

    doc
        .fillColor(GRAY)
        .fontSize(8)
        .font("Helvetica")
        .text(
            "Merci pour votre confiance.",
            50,
            792
        );

    doc
        .text(
            "Document généré électroniquement",
            350,
            792,
            {
                width: 195,
                align: "right",
            }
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
        description: `تم إنشاء ملف PDF للوصول رقم ${receipt.receiptNumber}.`,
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