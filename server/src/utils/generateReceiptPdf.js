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
            .replace(/\B(?=(\d{3})+(?!\d))/g, " ")
        } DH`;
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

    return `${day} /${month}/${year} `;
};

// =====================================================
// DRAW SECTION TITLE
// Black text with a simple black underline.
// =====================================================

const drawSectionTitle = (doc, title, y) => {
    doc
        .fillColor("#000000")
        .font("Helvetica-Bold")
        .fontSize(10)
        .text(title, 50, y, {
            width: 495,
        });

    doc
        .moveTo(50, y + 16)
        .lineTo(545, y + 16)
        .strokeColor("#000000")
        .lineWidth(0.6)
        .stroke();
};

// =====================================================
// DRAW LABEL AND VALUE
// =====================================================

const drawLabelValue = (
    doc,
    label,
    value,
    x,
    y,
    labelWidth = 100,
    valueWidth = 200
) => {
    doc
        .fillColor("#000000")
        .font("Helvetica")
        .fontSize(8.5)
        .text(label, x, y, {
            width: labelWidth,
        });

    doc
        .fillColor("#000000")
        .font("Helvetica-Bold")
        .fontSize(8.5)
        .text(
            value === null ||
                value === undefined ||
                value === ""
                ? "Non renseigné"
                : String(value),
            x + labelWidth,
            y,
            {
                width: valueWidth,
            }
        );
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

    const paidBy = payment.paidBy || "Non renseigné";

    // ===================================================
    // RECEIVED BY
    // ===================================================

    const receivedBy =
        payment.receivedBy || "Non renseigné";

    // ===================================================
    // TRIP
    // ===================================================

    const tripId =
        account.tripId?._id ||
        account.tripId;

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
    // CLOUDINARY RECEIPT FOLDER
    // ===================================================

    const receiptsFolder = getTripCloudinaryFolder(
        trip,
        "receipts"
    );

    // ===================================================
    // FILE NAME
    // ===================================================

    const safeReceiptNumber = String(
        receipt.receiptNumber || receipt._id
    ).replace(/[^a-zA-Z0-9_-]/g, "_");

    const fileName = `${safeReceiptNumber}.pdf`;

    // ===================================================
    // OLD PATH
    // ===================================================

    const oldPdfPath = receipt.pdfPath || null;

    // ===================================================
    // PDF DOCUMENT
    // A4, white background, black text and lines only.
    // ===================================================

    const doc = new PDFDocument({
        size: "A4",
        margins: {
            top: 30,
            bottom: 30,
            left: 50,
            right: 50,
        },
        bufferPages: true,
    });

    const BLACK = "#000000";
    const WHITE = "#FFFFFF";

    const LEFT = 50;
    const RIGHT = 545;
    const WIDTH = RIGHT - LEFT;

    // ===================================================
    // HEADER
    // ===================================================

    doc
        .rect(LEFT, 30, WIDTH, 1)
        .fill(BLACK);

    doc
        .fillColor(BLACK)
        .font("Helvetica-Bold")
        .fontSize(18)
        .text("TAKO TOURS", LEFT, 42, {
            width: WIDTH,
            align: "center",
        });

    doc
        .font("Helvetica")
        .fontSize(9)
        .text("Agence de voyages", LEFT, 65, {
            width: WIDTH,
            align: "center",
        });

    doc
        .moveTo(LEFT, 84)
        .lineTo(RIGHT, 84)
        .strokeColor(BLACK)
        .lineWidth(0.8)
        .stroke();

    doc
        .fillColor(BLACK)
        .font("Helvetica-Bold")
        .fontSize(15)
        .text("REÇU DE PAIEMENT", LEFT, 96, {
            width: WIDTH,
            align: "center",
        });

    doc
        .font("Helvetica")
        .fontSize(9)
        .text(
            `N° ${receipt.receiptNumber || receipt._id} `,
            LEFT,
            119,
            {
                width: WIDTH,
                align: "center",
            }
        );

    // ===================================================
    // PAYMENT DATES
    // ===================================================

    doc
        .font("Helvetica")
        .fontSize(8.5)
        .text(
            `Date du paiement: ${formatDate(payment.paymentDate) || "Non renseigné"} `,
            LEFT,
            145,
            {
                width: 245,
            }
        );

    doc
        .text(
            `Date d'émission : ${formatDate(payment.issueDate) || "Non renseigné"}`,
            300,
            145,
            {
                width: 245,
                align: "right",
            }
        );

    // ===================================================
    // TRIP INFORMATION
    // ===================================================

    drawSectionTitle(
        doc,
        "INFORMATIONS DU VOL",
        177
    );

    drawLabelValue(
        doc,
        "VOL :",
        trip.name || "Vol non renseigné",
        LEFT,
        202,
        85,
        410
    );

    // ===================================================
    // CLIENT INFORMATION
    // ===================================================

    drawSectionTitle(
        doc,
        "INFORMATIONS CLIENT",
        231
    );

    drawLabelValue(
        doc,
        "Client(s) :",
        customerName,
        LEFT,
        256,
        85,
        410
    );

    drawLabelValue(
        doc,
        "Payé par :",
        paidBy,
        LEFT,
        278,
        85,
        160
    );

    drawLabelValue(
        doc,
        "Reçu par :",
        receivedBy,
        300,
        278,
        75,
        170
    );

    // ===================================================
    // PAYMENT DETAILS
    // ===================================================

    drawSectionTitle(
        doc,
        "DÉTAILS DU PAIEMENT",
        310
    );

    drawLabelValue(
        doc,
        "Mode de paiement :",
        getPaymentMethod(payment.method),
        LEFT,
        335,
        115,
        160
    );

    if (payment.bank) {
        drawLabelValue(
            doc,
            "Banque :",
            payment.bank,
            300,
            335,
            65,
            180
        );
    }

    if (payment.chequeNumber) {
        drawLabelValue(
            doc,
            "N° de chèque :",
            payment.chequeNumber,
            LEFT,
            357,
            115,
            160
        );
    }

    if (payment.reference) {
        drawLabelValue(
            doc,
            "Référence :",
            payment.reference,
            LEFT,
            payment.chequeNumber ? 379 : 357,
            115,
            370
        );
    }

    // ===================================================
    // CURRENT PAYMENT AMOUNT
    // ===================================================

    drawSectionTitle(
        doc,
        "MONTANT DU PAIEMENT",
        407
    );

    doc
        .fillColor(BLACK)
        .font("Helvetica-Bold")
        .fontSize(16)
        .text(
            formatMoney(payment.amount),
            LEFT,
            433,
            {
                width: WIDTH,
                align: "center",
            }
        );

    doc
        .font("Helvetica")
        .fontSize(9)
        .text(
            payment.amountInWords || "Non renseigné",
            LEFT,
            457,
            {
                width: WIDTH,
                align: "center",
            }
        );

    // ===================================================
    // FINANCIAL SUMMARY
    // ===================================================

    drawSectionTitle(
        doc,
        "SITUATION FINANCIÈRE DU COMPTE",
        486
    );

    const financialRows = [
        ["Prix programme :", formatMoney(programPrice)],
        ["Prix convenu :", formatMoney(agreedPrice)],
        ["Total payé :", formatMoney(totalPaid)],
        ["Reste à payer :", formatMoney(remaining)],
    ];

    let financialY = 511;

    financialRows.forEach(([label, value]) => {
        doc
            .fillColor(BLACK)
            .font("Helvetica")
            .fontSize(9)
            .text(label, LEFT, financialY, {
                width: 220,
            });

        doc
            .font("Helvetica-Bold")
            .text(value, 350, financialY, {
                width: 195,
                align: "right",
            });

        financialY += 20;
    });

    // ===================================================
    // NOTE
    // ===================================================

    let signatureY = financialY + 10;

    if (payment.note) {
        drawSectionTitle(
            doc,
            "NOTE",
            signatureY
        );

        const noteY = signatureY + 23;

        doc
            .fillColor(BLACK)
            .font("Helvetica")
            .fontSize(8.5)
            .text(payment.note, LEFT, noteY, {
                width: WIDTH,
                lineGap: 2,
            });

        signatureY =
            noteY +
            doc.heightOfString(payment.note, {
                width: WIDTH,
                font: "Helvetica",
                fontSize: 8.5,
                lineGap: 2,
            }) +
            25;
    }

    // ===================================================
    // SIGNATURES
    // ===================================================

    const signatureYPosition = Math.max(
        signatureY + 18,
        680
    );

    doc
        .fillColor(BLACK)
        .font("Helvetica")
        .fontSize(9)
        .text(
            "Signature du client",
            LEFT,
            signatureYPosition,
            {
                width: 200,
                align: "center",
            }
        );

    doc
        .text(
            "Signature de l'agence",
            345,
            signatureYPosition,
            {
                width: 200,
                align: "center",
            }
        );

    doc
        .moveTo(LEFT + 10, signatureYPosition + 48)
        .lineTo(LEFT + 190, signatureYPosition + 48)
        .strokeColor(BLACK)
        .lineWidth(0.7)
        .stroke();

    doc
        .moveTo(345, signatureYPosition + 48)
        .lineTo(535, signatureYPosition + 48)
        .stroke();

    // ===================================================
    // FOOTER
    // ===================================================

    doc
        .moveTo(LEFT, 775)
        .lineTo(RIGHT, 775)
        .strokeColor(BLACK)
        .lineWidth(0.7)
        .stroke();

    doc
        .fillColor(BLACK)
        .font("Helvetica-Bold")
        .fontSize(8)
        .text(
            "TAKO TOURS",
            LEFT,
            786,
            {
                width: WIDTH,
                align: "center",
            }
        );

    doc
        .font("Helvetica")
        .fontSize(8)
        .text(
            "Merci pour votre confiance.",
            LEFT,
            798,
            {
                width: WIDTH,
                align: "center",
            }
        );

    // ===================================================
    // GENERATE PDF BUFFER
    // ===================================================

    const pdfBuffer = await generatePdfBuffer(doc);

    // ===================================================
    // UPLOAD PDF TO CLOUDINARY
    // ===================================================

    const uploadResult = await uploadBuffer(
        pdfBuffer,
        {
            folder: receiptsFolder,
            publicId: fileName,
            resourceType: "image",
            format: "pdf",
        }
    );

    if (!uploadResult?.secure_url) {
        throw new Error(
            "Receipt PDF upload to Cloudinary failed"
        );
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