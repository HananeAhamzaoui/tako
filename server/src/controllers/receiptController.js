const Receipt = require("../models/Receipt");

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
// Supports Cloudinary URLs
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

    // New Cloudinary receipt URL
    if (
      receipt.pdfPath.startsWith(
        "https://res.cloudinary.com/"
      )
    ) {
      return res.redirect(receipt.pdfPath);
    }

    return res.status(404).json({
      message:
        "Receipt PDF is not available on Cloudinary. Please regenerate the receipt.",
    });
  } catch (error) {
    console.error("DOWNLOAD RECEIPT PDF ERROR:", error);

    return res.status(500).json({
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
    // DELETE RECEIPT RECORD
    // =================================================

    await Receipt.findByIdAndDelete(receipt._id);

    // =================================================
    // RESPONSE
    // =================================================

    return res.json({
      message: "Receipt deleted",
    });
  } catch (error) {
    console.error("DELETE RECEIPT ERROR:", error);

    return res.status(500).json({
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

// // =====================================================
// // FORMAT MONEY
// // =====================================================

// function formatMoney(amount) {
//   const number = Number(amount) || 0;

//   return (
//     number
//       .toFixed(2)
//       .replace(/\B(?=(\d{3})+(?!\d))/g, " ") + " DH"
//   );
// }

// // =====================================================
// // FORMAT DATE
// // =====================================================

// function formatDate(date) {
//   if (!date) {
//     return "-";
//   }

//   const parsed = new Date(date);

//   if (Number.isNaN(parsed.getTime())) {
//     return "-";
//   }

//   return parsed.toLocaleDateString("fr-FR");
// }