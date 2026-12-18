const express = require("express");
const router = express.Router();

const protect = require("../middleware/auth.middleware");
const adminOnly = require("../middleware/admin.middleware");

const { verifyTicket } = require("../controllers/booking.controller");
const { getDashboardStats } = require("../controllers/admin.controller");

// Admin Dashboard
router.get("/dashboard", protect, adminOnly, getDashboardStats);

// Verify QR Ticket
router.post("/verify-ticket", protect, adminOnly, verifyTicket);

module.exports = router;