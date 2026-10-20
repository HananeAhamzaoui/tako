const path = require("path");

const Passport = require("../models/Passport");
const Visa = require("../models/Visa");
const Ticket = require("../models/Ticket");
const Program = require("../models/Program");
const Trip = require("../models/Trip");
const Customer = require("../models/Customer");

const logAudit = require("../utils/auditLogger");

const { uploadBuffer } = require("../utils/cloudinaryFiles");

const {
  getDocumentCloudinaryFolder,
} = require("../utils/cloudinaryDocument");

// =====================================================
// HELPERS
// =====================================================

const getCustomerName = (customer) => {
  if (!customer) {
    return "";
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

  return [
    customer.arFirstName,
    customer.arLastName,
  ]
    .filter(Boolean)
    .join(" ")
    .trim();
};

const getCustomerTrip = async (customer) => {
  if (!customer?.tripId) {
    return null;
  }

  return Trip.findById(customer.tripId);
};

const makeCloudinaryPublicId = (file) => {
  const originalName = path
    .parse(file?.originalname || "document")
    .name
    .replace(/[^a-zA-Z0-9_-]/g, "_")
    .replace(/_+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 80) || "document";

  return `${originalName}_${Date.now()}_${Math.floor(
    Math.random() * 100000,
  )}`;
};

// =====================================================
// CLOUDINARY DOCUMENT UPLOAD
// =====================================================

const uploadDocumentToCloudinary = async (
  type,
  documentId,
  file,
  tripId,
) => {
  if (!file?.buffer || !Buffer.isBuffer(file.buffer)) {
    throw new Error(
      "Uploaded file buffer is missing. Check your Multer configuration.",
    );
  }

  const mimeType = (file.mimetype || "").toLowerCase();

  const isPdf = mimeType === "application/pdf";

  const allowedImageTypes = [
    "image/jpeg",
    "image/jpg",
    "image/png",
    "image/webp",
    "image/gif",
  ];

  const isImage = allowedImageTypes.includes(mimeType);

  if (!isPdf && !isImage) {
    throw new Error(
      `Unsupported file type: ${mimeType || "unknown"}. Upload a PDF, JPG, PNG, WEBP, or GIF file.`,
    );
  }

  const { folder } = await getDocumentCloudinaryFolder(
    type,
    documentId,
    tripId,
  );

  if (!folder) {
    throw new Error("Cloudinary folder could not be determined.");
  }
  const result = await uploadBuffer(file.buffer, {
    folder,
    publicId: makeCloudinaryPublicId(file),
    resourceType: "image",
    ...(isPdf ? { format: "pdf" } : {}),
  });

  if (!result?.secure_url) {
    throw new Error("Cloudinary did not return a valid file URL.");
  }

  return result.secure_url;
};

// =====================================================
// PASSPORT UPLOAD
// =====================================================

exports.uploadPassportFile = async (req, res) => {
  try {
    const passport = await Passport.findById(req.params.id);

    if (!passport) {
      return res.status(404).json({
        message: "Passport not found",
      });
    }

    if (!req.file) {
      return res.status(400).json({
        message: "File is required",
      });
    }

    const customer = await Customer.findById(passport.customerId);

    if (!customer) {
      return res.status(404).json({
        message: "Customer not found",
      });
    }

    const customerName = getCustomerName(customer);
    const trip = await getCustomerTrip(customer);

    if (!trip) {
      return res.status(400).json({
        message: "Customer trip not found",
      });
    }

    const oldImage = passport.image || "";
    const oldStatus = passport.status;

    const newImage = await uploadDocumentToCloudinary(
      "passport",
      passport._id,
      req.file,
    );

    const imageWasAdded = !oldImage && !!newImage;
    const imageWasReplaced =
      !!oldImage && !!newImage && oldImage !== newImage;

    const oldData = {
      image: oldImage,
      status: oldStatus,
    };

    passport.image = newImage;
    passport.status = "approved";

    await passport.save();

    if (imageWasAdded) {
      await logAudit({
        action: "CREATE",
        entity: "Passport",
        entityId: passport._id,
        userId: req.user.id,
        description: customerName
          ? `تم إضافة جواز سفر المعتمر ${customerName} في رحلة ${trip.name || ""}.`
          : `تم إضافة جواز سفر المعتمر في رحلة ${trip.name || ""}.`,
        oldData,
        newData: {
          image: passport.image,
          status: passport.status,
        },
      });
    } else if (imageWasReplaced) {
      await logAudit({
        action: "UPDATE",
        entity: "Passport",
        entityId: passport._id,
        userId: req.user.id,
        description: customerName
          ? `تم تحديث جواز سفر المعتمر ${customerName} في رحلة ${trip.name || ""}.`
          : `تم تحديث جواز سفر المعتمر في رحلة ${trip.name || ""}.`,
        oldData,
        newData: {
          image: passport.image,
          status: passport.status,
        },
      });
    }

    return res.json(passport);
  } catch (error) {
    console.error("UPLOAD PASSPORT ERROR:", error);

    return res.status(500).json({
      message: error.message,
    });
  }
};

// =====================================================
// CLEAR PASSPORT FILE + NUMBER + EXPIRY DATE
// =====================================================

exports.clearPassportFile = async (req, res) => {
  try {
    const passport = await Passport.findById(req.params.id);

    if (!passport) {
      return res.status(404).json({
        message: "Passport not found",
      });
    }

    // =====================================================
    // SAVE OLD DATA FOR AUDIT
    // =====================================================

    const oldData = {
      image: passport.image || "",
      number: passport.number || "",
      expiryDate: passport.expiryDate || null,
      status: passport.status,
    };

    // =====================================================
    // CHECK IF PASSPORT HAS DATA
    // =====================================================

    const hasData =
      !!passport.image ||
      !!passport.number ||
      !!passport.expiryDate;

    // =====================================================
    // GET CUSTOMER AND TRIP
    // =====================================================

    const customer = await Customer.findById(
      passport.customerId
    );

    const customerName = getCustomerName(customer);
    const trip = await getCustomerTrip(customer);

    // =====================================================
    // CLEAR ALL PASSPORT DATA
    // =====================================================

    passport.image = "";
    passport.number = "";
    passport.expiryDate = null;
    passport.status = "pending";

    await passport.save();

    // =====================================================
    // AUDIT LOG
    // =====================================================

    if (hasData) {
      await logAudit({
        action: "DELETE",
        entity: "Passport",
        entityId: passport._id,
        userId: req.user.id,
        description: customerName
          ? `تم حذف بيانات جواز سفر المعتمر ${customerName} في رحلة ${trip?.name || ""}.`
          : `تم حذف بيانات جواز سفر المعتمر في رحلة ${trip?.name || ""}.`,
        oldData,
        newData: {
          image: passport.image,
          number: passport.number,
          expiryDate: passport.expiryDate,
          status: passport.status,
        },
      });
    }

    return res.json(passport);
  } catch (error) {
    console.error("CLEAR PASSPORT ERROR:", error);

    if (error.name === "ValidationError") {
      return res.status(400).json({
        message: "Validation failed",
        errors: Object.fromEntries(
          Object.entries(error.errors).map(([field, value]) => [
            field,
            value.message,
          ])
        ),
      });
    }

    return res.status(500).json({
      message: error.message,
    });
  }
};

// =====================================================
// VISA UPLOAD
// =====================================================

exports.uploadVisaFile = async (req, res) => {
  try {
    const visa = await Visa.findById(req.params.id);

    if (!visa) {
      return res.status(404).json({
        message: "Visa not found",
      });
    }

    if (!req.file) {
      return res.status(400).json({
        message: "File is required",
      });
    }

    const customer = await Customer.findById(visa.customerId);

    if (!customer) {
      return res.status(404).json({
        message: "Customer not found",
      });
    }

    const customerName = getCustomerName(customer);
    const trip = await getCustomerTrip(customer);

    if (!trip) {
      return res.status(400).json({
        message: "Customer trip not found",
      });
    }

    const oldImage = visa.image || "";
    const oldStatus = visa.status;

    const newImage = await uploadDocumentToCloudinary(
      "visa",
      visa._id,
      req.file,
    );

    const imageWasAdded = !oldImage && !!newImage;
    const imageWasReplaced =
      !!oldImage && !!newImage && oldImage !== newImage;

    const oldData = {
      image: oldImage,
      status: oldStatus,
    };

    visa.image = newImage;
    visa.status = "approved";

    await visa.save();

    if (imageWasAdded) {
      await logAudit({
        action: "CREATE",
        entity: "Visa",
        entityId: visa._id,
        userId: req.user.id,
        description: customerName
          ? `تم إضافة تأشيرة المعتمر ${customerName} في رحلة ${trip.name || ""}.`
          : `تم إضافة تأشيرة المعتمر في رحلة ${trip.name || ""}.`,
        oldData,
        newData: {
          image: visa.image,
          status: visa.status,
        },
      });
    } else if (imageWasReplaced) {
      await logAudit({
        action: "UPDATE",
        entity: "Visa",
        entityId: visa._id,
        userId: req.user.id,
        description: customerName
          ? `تم تحديث تأشيرة المعتمر ${customerName} في رحلة ${trip.name || ""}.`
          : `تم تحديث تأشيرة المعتمر في رحلة ${trip.name || ""}.`,
        oldData,
        newData: {
          image: visa.image,
          status: visa.status,
        },
      });
    }

    return res.json(visa);
  } catch (error) {
    console.error("UPLOAD VISA ERROR:", error);

    return res.status(500).json({
      message: error.message,
    });
  }
};

// =====================================================
// CLEAR VISA FILE
// =====================================================

exports.clearVisaFile = async (req, res) => {
  try {
    const visa = await Visa.findById(req.params.id);

    if (!visa) {
      return res.status(404).json({
        message: "Visa not found",
      });
    }

    const oldImage = visa.image || "";

    if (!oldImage) {
      visa.status = "pending";
      await visa.save();

      return res.json(visa);
    }

    const oldData = {
      image: oldImage,
      status: visa.status,
    };

    const customer = await Customer.findById(visa.customerId);
    const customerName = getCustomerName(customer);
    const trip = await getCustomerTrip(customer);

    visa.image = "";
    visa.status = "pending";

    await visa.save();

    await logAudit({
      action: "DELETE",
      entity: "Visa",
      entityId: visa._id,
      userId: req.user.id,
      description: customerName
        ? `تم حذف تأشيرة المعتمر ${customerName} في رحلة ${trip?.name || ""}.`
        : `تم حذف تأشيرة المعتمر في رحلة ${trip?.name || ""}.`,
      oldData,
      newData: {
        image: visa.image,
        status: visa.status,
      },
    });

    return res.json(visa);
  } catch (error) {
    console.error("CLEAR VISA ERROR:", error);

    return res.status(500).json({
      message: error.message,
    });
  }
};

// =====================================================
// TICKET UPLOAD
// =====================================================

exports.uploadTicketFile = async (req, res) => {
  try {
    const ticket = await Ticket.findById(req.params.id);

    if (!ticket) {
      return res.status(404).json({
        message: "Ticket not found",
      });
    }

    if (!req.file) {
      return res.status(400).json({
        message: "File is required",
      });
    }

    const customer = await Customer.findById(ticket.customerId);

    if (!customer) {
      return res.status(404).json({
        message: "Customer not found",
      });
    }

    const customerName = getCustomerName(customer);
    const trip = await getCustomerTrip(customer);

    if (!trip) {
      return res.status(400).json({
        message: "Customer trip not found",
      });
    }

    const oldImage = ticket.image || "";
    const oldStatus = ticket.status;

    const newImage = await uploadDocumentToCloudinary(
      "ticket",
      ticket._id,
      req.file,
    );

    const imageWasAdded = !oldImage && !!newImage;
    const imageWasReplaced =
      !!oldImage && !!newImage && oldImage !== newImage;

    const oldData = {
      image: oldImage,
      status: oldStatus,
    };

    ticket.image = newImage;
    ticket.status = "approved";

    await ticket.save();

    if (imageWasAdded) {
      await logAudit({
        action: "CREATE",
        entity: "Ticket",
        entityId: ticket._id,
        userId: req.user.id,
        description: customerName
          ? `تم إضافة تذكرة المعتمر ${customerName} في رحلة ${trip.name || ""}.`
          : `تم إضافة تذكرة المعتمر في رحلة ${trip.name || ""}.`,
        oldData,
        newData: {
          image: ticket.image,
          status: ticket.status,
        },
      });
    } else if (imageWasReplaced) {
      await logAudit({
        action: "UPDATE",
        entity: "Ticket",
        entityId: ticket._id,
        userId: req.user.id,
        description: customerName
          ? `تم تحديث تذكرة المعتمر ${customerName} في رحلة ${trip.name || ""}.`
          : `تم تحديث تذكرة المعتمر في رحلة ${trip.name || ""}.`,
        oldData,
        newData: {
          image: ticket.image,
          status: ticket.status,
        },
      });
    }

    return res.json(ticket);
  } catch (error) {
    console.error("UPLOAD TICKET ERROR:", error);

    return res.status(500).json({
      message: error.message,
    });
  }
};

// =====================================================
// CLEAR TICKET FILE
// =====================================================

exports.clearTicketFile = async (req, res) => {
  try {
    const ticket = await Ticket.findById(req.params.id);

    if (!ticket) {
      return res.status(404).json({
        message: "Ticket not found",
      });
    }

    const oldImage = ticket.image || "";

    if (!oldImage) {
      ticket.status = "pending";
      await ticket.save();

      return res.json(ticket);
    }

    const oldData = {
      image: oldImage,
      status: ticket.status,
    };

    const customer = await Customer.findById(ticket.customerId);
    const customerName = getCustomerName(customer);
    const trip = await getCustomerTrip(customer);

    ticket.image = "";
    ticket.status = "pending";

    await ticket.save();

    await logAudit({
      action: "DELETE",
      entity: "Ticket",
      entityId: ticket._id,
      userId: req.user.id,
      description: customerName
        ? `تم حذف تذكرة المعتمر ${customerName} في رحلة ${trip?.name || ""}.`
        : `تم حذف تذكرة المعتمر في رحلة ${trip?.name || ""}.`,
      oldData,
      newData: {
        image: ticket.image,
        status: ticket.status,
      },
    });

    return res.json(ticket);
  } catch (error) {
    console.error("CLEAR TICKET ERROR:", error);

    return res.status(500).json({
      message: error.message,
    });
  }
};

// =====================================================
// PROGRAM UPLOAD
// =====================================================

exports.uploadProgramFile = async (req, res) => {
  try {
    const program = await Program.findById(req.params.id);

    if (!program) {
      return res.status(404).json({
        message: "Program not found",
      });
    }

    if (!req.file) {
      return res.status(400).json({
        message: "File is required",
      });
    }

    const oldImage = program.image || "";

    const newImage = await uploadDocumentToCloudinary(
      "program",
      program._id,
      req.file,
      req.query.tripId,
    );

    const imageWasAdded = !oldImage && !!newImage;
    const imageWasReplaced =
      !!oldImage && !!newImage && oldImage !== newImage;

    program.image = newImage;

    await program.save();

    if (imageWasAdded) {
      await logAudit({
        action: "CREATE",
        entity: "Program",
        entityId: program._id,
        userId: req.user.id,
        description: `تم إضافة ملف البرنامج ${program.name || "البرنامج"}.`,
        oldData: {
          image: oldImage,
        },
        newData: {
          image: program.image,
        },
      });
    } else if (imageWasReplaced) {
      await logAudit({
        action: "UPDATE",
        entity: "Program",
        entityId: program._id,
        userId: req.user.id,
        description: `تم تحديث ملف البرنامج ${program.name || "البرنامج"}.`,
        oldData: {
          image: oldImage,
        },
        newData: {
          image: program.image,
        },
      });
    }

    return res.json(program);
  } catch (error) {
    console.error("UPLOAD PROGRAM ERROR:", error);

    return res.status(500).json({
      message: error.message,
    });
  }
};