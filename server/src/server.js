require("dotenv").config();

const express = require("express");
const cors = require("cors");
const connectDB = require("./config/database");
const path = require("path");

const app = express();

connectDB();

app.use(cors());
app.use(express.json());

// =====================================================
// TEST ROUTE
// =====================================================

app.get("/", (req, res) => {
  res.json({
    message: "Takotours API is running",
  });
});

// =====================================================
// AUTH
// =====================================================

app.use("/api/auth", require("./routes/authRoutes"));

// =====================================================
// USERS & PERMISSIONS
// =====================================================

app.use("/api/users", require("./routes/userRoutes"));

app.use("/api/roles", require("./routes/roleRoutes"));

app.use("/api/permissions", require("./routes/permissionRoutes"));

app.use("/api/dashboard", require("./routes/dashboardRoutes"));

// =====================================================
// ACCOUNTS & CUSTOMERS
// =====================================================

app.use("/api/accounts", require("./routes/accountRoutes"));

app.use("/api/customers", require("./routes/customerRoutes"));

app.use("/api/sources", require("./routes/sourceRoutes"));

// =====================================================
// TRIPS & PROGRAMS
// =====================================================

app.use("/api/trips", require("./routes/tripRoutes"));

app.use("/api/programs", require("./routes/programRoutes"));

// =====================================================
// HOTELS & ROOMS
// =====================================================

app.use("/api/hotels", require("./routes/hotelRoutes"));

app.use("/api/rooms", require("./routes/roomRoutes"));

app.use("/api/reservations", require("./routes/reservationRoutes"));

// =====================================================
// DOCUMENTS
// =====================================================

app.use("/api/passports", require("./routes/passportRoutes"));

app.use("/api/visas", require("./routes/visaRoutes"));

app.use("/api/tickets", require("./routes/ticketRoutes"));

app.use("/api/documents", require("./routes/documentRoutes"));

// =====================================================
// PAYMENTS
// =====================================================

app.use("/api/payments", require("./routes/paymentRoutes"));

app.use("/api/receipts", require("./routes/receiptRoutes"));

// =====================================================
// AUDIT LOGS
// =====================================================

app.use("/api/audit-logs", require("./routes/auditLogRoutes"));

// =====================================================
// UPLOADS
// =====================================================

app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// =====================================================
// SERVER
// =====================================================

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
