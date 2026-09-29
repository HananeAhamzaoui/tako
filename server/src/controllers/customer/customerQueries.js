const Customer = require("../../models/Customer");
const Trip = require("../../models/Trip");
const TripHotel = require("../../models/TripHotel");
const Room = require("../../models/Room");

const {
  isValidObjectId,
  getTripCustomers,
  populateCustomer,
  customerPopulate,
} = require("./customerHelpers");

// =====================================================
// GET ALL CUSTOMERS
// =====================================================

exports.getCustomers = async (req, res) => {
  try {
    const customers = await Customer.find().populate(customerPopulate).sort({
      createdAt: -1,
    });

    res.json(customers);
  } catch (error) {
    console.error("GET CUSTOMERS ERROR:", error);

    res.status(500).json({
      message: error.message,
    });
  }
};

// =====================================================
// GET CUSTOMERS BY TRIP
// =====================================================

exports.getCustomersByTrip = async (req, res) => {
  try {
    const { tripId } = req.params;

    // =================================================
    // VALIDATE TRIP ID
    // =================================================

    if (!tripId || !isValidObjectId(tripId)) {
      return res.status(400).json({
        message: "Invalid trip ID",
      });
    }

    // =================================================
    // CHECK TRIP
    // =================================================

    const tripExists = await Trip.exists({
      _id: tripId,
    });

    if (!tripExists) {
      return res.status(404).json({
        message: "Trip not found",
      });
    }

    // =================================================
    // GET HOTELS FOR TRIP
    // =================================================

    const tripHotels = await TripHotel.find({
      tripId,
    })
      .populate({
        path: "hotelId",
        select: "_id name city type note",
      })
      .lean();

    const hotels = tripHotels
      .filter((tripHotel) => tripHotel.hotelId)
      .map((tripHotel) => tripHotel.hotelId)
      .filter((hotel) => hotel && hotel._id);

    // =================================================
    // GET ROOMS FOR TRIP
    // =================================================

    const rooms = await Room.find({
      tripId,
    })
      .select("_id number type capacity note hotelId tripId")
      .sort({
        number: 1,
      })
      .lean();

    // =================================================
    // GET CUSTOMERS
    // =================================================
    //
    // IMPORTANT:
    // getTripCustomers() should populate:
    //
    // customer.sourceId
    //
    // because source belongs to Customer.
    //
    // It should NOT depend on account.sourceId.
    // =================================================

    const customers = await getTripCustomers(tripId);

    // =================================================
    // GROUP CUSTOMERS BY ROOM
    // =================================================

    const customersByRoom = {};

    customers.forEach((customer) => {
      if (!customer.roomId) {
        return;
      }

      const roomId =
        customer.roomId?._id?.toString?.() || customer.roomId?.toString();

      if (!roomId) {
        return;
      }

      if (!customersByRoom[roomId]) {
        customersByRoom[roomId] = [];
      }

      customersByRoom[roomId].push(customer);
    });

    // =================================================
    // BUILD HOTEL → ROOMS → CUSTOMERS
    // =================================================

    const result = hotels
      .map((hotel) => {
        const hotelRooms = rooms
          .filter((room) => {
            if (!room.hotelId) {
              return false;
            }

            return room.hotelId.toString() === hotel._id.toString();
          })
          .map((room) => {
            const roomCustomers = customersByRoom[room._id.toString()] || [];

            return {
              _id: room._id,
              number: room.number,
              type: room.type,
              capacity: Number(room.capacity) || 0,
              note: room.note || "",
              hotelId: room.hotelId,
              tripId: room.tripId,

              // Every customer here keeps its own sourceId.
              customers: roomCustomers,
            };
          });

        // =================================================
        // SORT ROOMS
        // Most occupied first
        // =================================================

        hotelRooms.sort((a, b) => {
          const difference = b.customers.length - a.customers.length;

          if (difference !== 0) {
            return difference;
          }

          return Number(a.number || 0) - Number(b.number || 0);
        });

        return {
          hotel: {
            _id: hotel._id,
            name: hotel.name,
            city: hotel.city,
            type: hotel.type,
            note: hotel.note || "",
          },

          rooms: hotelRooms,
        };
      })
      .sort((a, b) => {
        const customersA = a.rooms.reduce(
          (total, room) => total + room.customers.length,
          0,
        );

        const customersB = b.rooms.reduce(
          (total, room) => total + room.customers.length,
          0,
        );

        return customersB - customersA;
      });

    res.json(result);
  } catch (error) {
    console.error("GET CUSTOMERS BY TRIP ERROR:", error);

    res.status(500).json({
      message: error.message,
    });
  }
};

// =====================================================
// GET ALL CUSTOMERS FOR TRIP
// =====================================================

exports.getCustomersForTrip = async (req, res) => {
  try {
    const { tripId } = req.params;

    // =================================================
    // VALIDATE TRIP ID
    // =================================================

    if (!tripId || !isValidObjectId(tripId)) {
      return res.status(400).json({
        message: "Invalid trip ID",
      });
    }

    // =================================================
    // CHECK TRIP
    // =================================================

    const tripExists = await Trip.exists({
      _id: tripId,
    });

    if (!tripExists) {
      return res.status(404).json({
        message: "Trip not found",
      });
    }

    // =================================================
    // GET CUSTOMERS
    // =================================================

    const customers = await getTripCustomers(tripId);

    res.json(customers);
  } catch (error) {
    console.error("GET CUSTOMERS FOR TRIP ERROR:", error);

    res.status(500).json({
      message: error.message,
    });
  }
};

// =====================================================
// GET ONE CUSTOMER
// =====================================================

exports.getCustomer = async (req, res) => {
  try {
    const { id } = req.params;

    // =================================================
    // VALIDATE CUSTOMER ID
    // =================================================

    if (!id || !isValidObjectId(id)) {
      return res.status(400).json({
        message: "Invalid customer ID",
      });
    }

    // =================================================
    // GET CUSTOMER
    // =================================================

    const customer = await populateCustomer(id);

    if (!customer) {
      return res.status(404).json({
        message: "Customer not found",
      });
    }

    res.json(customer);
  } catch (error) {
    console.error("GET CUSTOMER ERROR:", error);

    res.status(500).json({
      message: error.message,
    });
  }
};
