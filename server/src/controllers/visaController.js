
const Visa = require("../models/Visa");
const Customer = require("../models/Customer");
const Trip = require("../models/Trip");

const {
  auditVisaUpdated,
  auditVisaDeleted,
  auditVisaUploaded,
} = require("../audits");

// =====================================================
// GET ALL
// =====================================================

exports.getVisas = async (req, res) => {
  try {
    const visas = await Visa.find()
      .populate("customerId")
      .populate("tripId")
      .sort({ createdAt: -1 });

    res.json(visas);
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

// =====================================================
// GET ONE
// =====================================================

exports.getVisa = async (req, res) => {
  try {
    const visa = await Visa.findById(req.params.id)
      .populate("customerId")
      .populate("tripId");

    if (!visa) {
      return res.status(404).json({
        message: "Visa not found",
      });
    }

    res.json(visa);
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

// =====================================================
// CREATE VISA
// =====================================================

exports.createVisa = async (req, res) => {
  try {
    const { customerId } = req.body;

    if (!customerId) {
      return res.status(400).json({
        message: "Customer ID is required",
      });
    }

    const customer = await Customer.findById(customerId);

    if (!customer) {
      return res.status(404).json({
        message: "Customer not found",
      });
    }

    if (!customer.tripId) {
      return res.status(400).json({
        message: "Customer has no trip",
      });
    }

    const trip = await Trip.findById(customer.tripId);

    if (!trip) {
      return res.status(404).json({
        message: "Trip not found",
      });
    }

    let image = "";

    if (req.file) {
      image = req.file.path;
    }

    if (!image && req.body.image) {
      image = req.body.image;
    }

    const status = image ? "approved" : "pending";

    const visa = await Visa.create({
      customerId: customer._id,
      tripId: customer.tripId,
      image,
      status,
    });

    customer.visaId = visa._id;
    await customer.save();

    // -------------------------------------------------
    // AUDIT UPLOAD (ONLY WHEN AN IMAGE IS PROVIDED)
    // No Visa CREATE audit.
    // -------------------------------------------------

    if (image) {
      await auditVisaUploaded({
        visa,
        userId: req.user?.id || req.user?._id || null,
        oldRecord: null,
        context: {
          customer,
          customerName:
            [
              customer.arFirstName,
              customer.arLastName,
            ]
              .filter(Boolean)
              .join(" ")
              .trim() ||
            [
              customer.frFirstName,
              customer.frLastName,
            ]
              .filter(Boolean)
              .join(" ")
              .trim(),
          trip,
          tripName: trip.name || trip.title || "",
        },
      });
    }

    res.status(201).json(visa);
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

// =====================================================
// UPDATE VISA
// =====================================================

exports.updateVisa = async (req, res) => {
  try {
    const oldVisa = await Visa.findById(req.params.id);

    if (!oldVisa) {
      return res.status(404).json({
        message: "Visa not found",
      });
    }

    const oldRecord = oldVisa.toObject();
    const updateData = {};

    // -------------------------------------------------
    // FILE UPLOAD
    // -------------------------------------------------

    if (req.file) {
      updateData.image = req.file.path;
      updateData.status = "approved";
    }

    // -------------------------------------------------
    // IMAGE SENT WITHOUT FILE
    // -------------------------------------------------

    else if (req.body.image !== undefined) {
      updateData.image = req.body.image || "";
      updateData.status = req.body.image
        ? "approved"
        : "pending";
    }

    // -------------------------------------------------
    // UPDATE DATABASE
    // -------------------------------------------------

    const visa = await Visa.findByIdAndUpdate(
      req.params.id,
      updateData,
      {
        returnDocument: "after",
        runValidators: true,
      }
    );

    if (!visa) {
      return res.status(404).json({
        message: "Visa not found",
      });
    }

    const customer = await Customer.findById(visa.customerId);
    const trip = customer?.tripId
      ? await Trip.findById(customer.tripId)
      : visa.tripId
        ? await Trip.findById(visa.tripId)
        : null;

    // -------------------------------------------------
    // AUDIT UPLOAD WHEN A NEW IMAGE IS PROVIDED
    // -------------------------------------------------

    const imageWasProvided =
      Boolean(req.file) ||
      (req.body.image !== undefined && Boolean(req.body.image));

    if (imageWasProvided && customer) {
      await auditVisaUploaded({
        visa,
        userId: req.user?.id || req.user?._id || null,
        oldRecord,
        context: {
          customer,
          customerName:
            [
              customer.arFirstName,
              customer.arLastName,
            ]
              .filter(Boolean)
              .join(" ")
              .trim() ||
            [
              customer.frFirstName,
              customer.frLastName,
            ]
              .filter(Boolean)
              .join(" ")
              .trim(),
          trip,
          tripName: trip?.name || trip?.title || "",
        },
      });
    }

    // -------------------------------------------------
    // AUDIT UPDATE
    // -------------------------------------------------

    await auditVisaUpdated({
      oldRecord,
      newRecord: visa,
      userId: req.user?.id || req.user?._id || null,
      context: {
        customer,
        trip,
      },
    });

    res.json(visa);
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

// =====================================================
// DELETE VISA DOCUMENT
// =====================================================

exports.deleteVisa = async (req, res) => {
  try {
    const visa = await Visa.findById(req.params.id);

    if (!visa) {
      return res.status(404).json({
        message: "Visa not found",
      });
    }

    const oldRecord = visa.toObject();
    const customer = await Customer.findById(visa.customerId);
    const trip = customer?.tripId
      ? await Trip.findById(customer.tripId)
      : visa.tripId
        ? await Trip.findById(visa.tripId)
        : null;

    await Visa.findByIdAndDelete(req.params.id);

    await Customer.findByIdAndUpdate(visa.customerId, {
      visaId: null,
    });

    // -------------------------------------------------
    // AUDIT DELETE
    // -------------------------------------------------

    await auditVisaDeleted({
      visa: oldRecord,
      userId: req.user?.id || req.user?._id || null,
      context: {
        customer,
        trip,
      },
    });

    res.json({
      message: "Visa deleted",
    });
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};
