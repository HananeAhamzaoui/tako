const Hotel = require("../models/Hotel");

// =====================================================
// GET ALL HOTELS
// =====================================================

exports.getHotels = async (req, res) => {
  try {
    const hotels = await Hotel.find().sort({ createdAt: 1 });

    res.json(hotels);
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

// =====================================================
// GET ONE HOTEL
// =====================================================

exports.getHotel = async (req, res) => {
  try {
    const hotel = await Hotel.findById(req.params.id);

    if (!hotel) {
      return res.status(404).json({
        message: "Hotel not found",
      });
    }

    res.json(hotel);
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

// =====================================================
// CREATE HOTEL
// =====================================================

exports.createHotel = async (req, res) => {
  try {
    const { name, city, type, note } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({
        message: "Hotel name is required",
      });
    }

    if (!city || !city.trim()) {
      return res.status(400).json({
        message: "Hotel city is required",
      });
    }

    const hotel = await Hotel.create({
      name: name.trim(),
      city: city.trim(),
      type: type || "اقتصادي",
      note: note?.trim() || "",
    });

    res.status(201).json(hotel);
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

// =====================================================
// UPDATE HOTEL
// =====================================================

exports.updateHotel = async (req, res) => {
  try {
    const hotel = await Hotel.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });

    if (!hotel) {
      return res.status(404).json({
        message: "Hotel not found",
      });
    }

    res.json(hotel);
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

// =====================================================
// DELETE HOTEL
// =====================================================

exports.deleteHotel = async (req, res) => {
  try {
    const hotel = await Hotel.findById(req.params.id);

    if (!hotel) {
      return res.status(404).json({
        message: "Hotel not found",
      });
    }

    await Hotel.findByIdAndDelete(req.params.id);

    res.json({
      message: "Hotel deleted",
    });
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};
