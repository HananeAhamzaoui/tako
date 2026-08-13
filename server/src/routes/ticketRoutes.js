const express = require("express");

const router = express.Router();


const {
    getTickets,
    getTicket,
    createTicket,
    updateTicket,
    deleteTicket
} = require("../controllers/ticketController");


const auth = require("../middleware/auth");
const permission = require("../middleware/permission");



router.get(
    "/",
    auth,
    permission("tickets.read"),
    getTickets
);



router.get(
    "/:id",
    auth,
    permission("tickets.read"),
    getTicket
);



router.post(
    "/",
    auth,
    permission("tickets.create"),
    createTicket
);



router.put(
    "/:id",
    auth,
    permission("tickets.update"),
    updateTicket
);



router.delete(
    "/:id",
    auth,
    permission("tickets.delete"),
    deleteTicket
);



module.exports = router;