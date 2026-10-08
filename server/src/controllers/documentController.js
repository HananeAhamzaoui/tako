const Passport = require("../models/Passport");
const Visa = require("../models/Visa");
const Ticket = require("../models/Ticket");
const Program = require("../models/Program");
const Trip = require("../models/Trip");
const Customer = require("../models/Customer");

const logAudit = require("../utils/auditLogger");

// =====================================================
// GET UPLOAD PATH
// =====================================================

const getUploadPath = (file) => {
  if (!file || !file.path) {
    throw new Error("Uploaded file path is missing");
  }

  const uploadsIndex = file.path.lastIndexOf("uploads");

  if (uploadsIndex === -1) {
    throw new Error("Could not determine upload path");
  }

  const relativePath = file.path.substring(uploadsIndex);

  return "/" + relativePath.replace(/\\/g, "/");
};

// =====================================================
// GET CUSTOMER NAME
// =====================================================

const getCustomerName = (customer) => {
  if (!customer) {
    return "";
  }

  return (
    `${ customer.frFirstName || "" } ${ customer.frLastName || "" } `.trim() ||
    `${ customer.arFirstName || "" } ${ customer.arLastName || "" } `.trim() ||
    `${ customer.firstName || "" } ${ customer.lastName || "" } `.trim()
  );
};

// =====================================================
// GET CUSTOMER TRIP
// =====================================================

const getCustomerTrip = async (customer) => {
  if (!customer?.tripId) {
    return null;
  }

  return Trip.findById(customer.tripId);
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

    const customerName = getCustomerName(customer);
    const trip = await getCustomerTrip(customer);

    const oldImage = passport.image || "";
    const oldStatus = passport.status;

    const newImage = getUploadPath(req.file);

    const imageWasAdded = !oldImage && !!newImage;

    const imageWasReplaced =
      !!oldImage &&
      !!newImage &&
      oldImage !== newImage;

    const oldData = {
      image: oldImage,
      status: oldStatus,
    };

    passport.image = newImage;
    passport.status = "approved";

    await passport.save();

    // -------------------------------------------------
    // CREATE
    // -------------------------------------------------

    if (imageWasAdded) {
      await logAudit({
        action: "CREATE",
        entity: "Passport",
        entityId: passport._id,
        userId: req.user.id,
        description: customerName
          ? `تم إضافة جواز سفر المعتمر ${ customerName } في رحلة ${ trip?.name || "" }.`
          : `تم إضافة جواز سفر المعتمر في رحلة ${ trip?.name || "" }.`,
        oldData,
        newData: {
          image: passport.image,
          status: passport.status,
        },
      });
    }

    // -------------------------------------------------
    // UPDATE
    // -------------------------------------------------

    else if (imageWasReplaced) {
      await logAudit({
        action: "UPDATE",
        entity: "Passport",
        entityId: passport._id,
        userId: req.user.id,
        description: customerName
          ? `تم تحديث جواز سفر المعتمر ${ customerName } في رحلة ${ trip?.name || "" }.`
          : `تم تحديث جواز سفر المعتمر في رحلة ${ trip?.name || "" }.`,
        oldData,
        newData: {
          image: passport.image,
          status: passport.status,
        },
      });
    }

    res.json(passport);
  } catch (error) {
    console.error("UPLOAD PASSPORT ERROR:", error);

    res.status(500).json({
      message: error.message,
    });
  }
};

// =====================================================
// CLEAR PASSPORT FILE
// =====================================================

exports.clearPassportFile = async (req, res) => {
  try {
    const passport = await Passport.findById(req.params.id);

    if (!passport) {
      return res.status(404).json({
        message: "Passport not found",
      });
    }

    const oldImage = passport.image || "";

    // Nothing to delete
    if (!oldImage) {
      passport.status = "pending";

      await passport.save();

      return res.json(passport);
    }

    const oldData = {
      image: oldImage,
      status: passport.status,
    };

    const customer = await Customer.findById(passport.customerId);

    const customerName = getCustomerName(customer);
    const trip = await getCustomerTrip(customer);

    passport.image = "";
    passport.status = "pending";

    await passport.save();

    await logAudit({
      action: "DELETE",
      entity: "Passport",
      entityId: passport._id,
      userId: req.user.id,
      description: customerName
        ? `تم حذف جواز سفر المعتمر ${ customerName } في رحلة ${ trip?.name || "" }.`
        : `تم حذف جواز سفر المعتمر في رحلة ${ trip?.name || "" }.`,
      oldData,
      newData: {
        image: passport.image,
        status: passport.status,
      },
    });

    res.json(passport);
  } catch (error) {
    console.error("CLEAR PASSPORT ERROR:", error);

    res.status(500).json({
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

    const customerName = getCustomerName(customer);
    const trip = await getCustomerTrip(customer);

    const oldImage = visa.image || "";
    const oldStatus = visa.status;

    const newImage = getUploadPath(req.file);

    const imageWasAdded = !oldImage && !!newImage;

    const imageWasReplaced =
      !!oldImage &&
      !!newImage &&
      oldImage !== newImage;

    const oldData = {
      image: oldImage,
      status: oldStatus,
    };

    visa.image = newImage;
    visa.status = "approved";

    await visa.save();

    // -------------------------------------------------
    // CREATE
    // -------------------------------------------------

    if (imageWasAdded) {
      await logAudit({
        action: "CREATE",
        entity: "Visa",
        entityId: visa._id,
        userId: req.user.id,
        description: customerName
          ? `تم إضافة تأشيرة المعتمر ${ customerName } في رحلة ${ trip?.name || "" }.`
          : `تم إضافة تأشيرة المعتمر في رحلة ${ trip?.name || "" }.`,
        oldData,
        newData: {
          image: visa.image,
          status: visa.status,
        },
      });
    }

    // -------------------------------------------------
    // UPDATE
    // -------------------------------------------------

    else if (imageWasReplaced) {
      await logAudit({
        action: "UPDATE",
        entity: "Visa",
        entityId: visa._id,
        userId: req.user.id,
        description: customerName
          ? `تم تحديث تأشيرة المعتمر ${ customerName } في رحلة ${ trip?.name || "" }.`
          : `تم تحديث تأشيرة المعتمر في رحلة ${ trip?.name || "" }.`,
        oldData,
        newData: {
          image: visa.image,
          status: visa.status,
        },
      });
    }

    res.json(visa);
  } catch (error) {
    console.error("UPLOAD VISA ERROR:", error);

    res.status(500).json({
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

    // Nothing to delete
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
        ? `تم حذف تأشيرة المعتمر ${ customerName } في رحلة ${ trip?.name || "" }.`
        : `تم حذف تأشيرة المعتمر في رحلة ${ trip?.name || "" }.`,
      oldData,
      newData: {
        image: visa.image,
        status: visa.status,
      },
    });

    res.json(visa);
  } catch (error) {
    console.error("CLEAR VISA ERROR:", error);

    res.status(500).json({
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

    const customerName = getCustomerName(customer);
    const trip = await getCustomerTrip(customer);

    const oldImage = ticket.image || "";
    const oldStatus = ticket.status;

    const newImage = getUploadPath(req.file);

    const imageWasAdded = !oldImage && !!newImage;

    const imageWasReplaced =
      !!oldImage &&
      !!newImage &&
      oldImage !== newImage;

    const oldData = {
      image: oldImage,
      status: oldStatus,
    };

    ticket.image = newImage;
    ticket.status = "approved";

    await ticket.save();

    // -------------------------------------------------
    // CREATE
    // -------------------------------------------------

    if (imageWasAdded) {
      await logAudit({
        action: "CREATE",
        entity: "Ticket",
        entityId: ticket._id,
        userId: req.user.id,
        description: customerName
          ? `تم إضافة تذكرة المعتمر ${ customerName } في رحلة ${ trip?.name || "" }.`
          : `تم إضافة تذكرة المعتمر في رحلة ${ trip?.name || "" }.`,
        oldData,
        newData: {
          image: ticket.image,
          status: ticket.status,
        },
      });
    }

    // -------------------------------------------------
    // UPDATE
    // -------------------------------------------------

    else if (imageWasReplaced) {
      await logAudit({
        action: "UPDATE",
        entity: "Ticket",
        entityId: ticket._id,
        userId: req.user.id,
        description: customerName
          ? `تم تحديث تذكرة المعتمر ${ customerName } في رحلة ${ trip?.name || "" }.`
          : `تم تحديث تذكرة المعتمر في رحلة ${ trip?.name || "" }.`,
        oldData,
        newData: {
          image: ticket.image,
          status: ticket.status,
        },
      });
    }

    res.json(ticket);
  } catch (error) {
    console.error("UPLOAD TICKET ERROR:", error);

    res.status(500).json({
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

    // Nothing to delete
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
        ? `تم حذف تذكرة المعتمر ${ customerName } في رحلة ${ trip?.name || "" }.`
        : `تم حذف تذكرة المعتمر في رحلة ${ trip?.name || "" }.`,
      oldData,
      newData: {
        image: ticket.image,
        status: ticket.status,
      },
    });

    res.json(ticket);
  } catch (error) {
    console.error("CLEAR TICKET ERROR:", error);

    res.status(500).json({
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

    const newImage = getUploadPath(req.file);

    const imageWasAdded = !oldImage && !!newImage;

    const imageWasReplaced =
      !!oldImage &&
      !!newImage &&
      oldImage !== newImage;

    program.image = newImage;

    await program.save();

    // -------------------------------------------------
    // CREATE
    // -------------------------------------------------

    if (imageWasAdded) {
      await logAudit({
        action: "CREATE",
        entity: "Program",
        entityId: program._id,
        userId: req.user.id,
        description: `تم إضافة ملف البرنامج ${ program.name || "البرنامج" }.`,
        oldData: {
          image: oldImage,
        },
        newData: {
          image: program.image,
        },
      });
    }

    // -------------------------------------------------
    // UPDATE
    // -------------------------------------------------

    else if (imageWasReplaced) {
      await logAudit({
        action: "UPDATE",
        entity: "Program",
        entityId: program._id,
        userId: req.user.id,
        description: `تم تحديث ملف البرنامج ${ program.name || "البرنامج" }.`,
        oldData: {
          image: oldImage,
        },
        newData: {
          image: program.image,
        },
      });
    }

    res.json(program);
  } catch (error) {
    console.error("UPLOAD PROGRAM ERROR:", error);

    res.status(500).json({
      message: error.message,
    });
  }
};