const express = require("express");
const router = express.Router();

const protect = require("../middleware/auth.middleware");

const {
  createBooking,
  getMyBookings,
  cancelBooking,
  createPaymentOrder,
  verifyPayment,
} = require("../controllers/booking.controller");

// All booking routes require login
router.post("/", protect, createBooking);
router.get("/my-bookings", protect, getMyBookings);
router.patch("/:id/cancel", protect, cancelBooking);

// Razorpay payment routes
router.post("/create-order", protect, createPaymentOrder);
router.post("/verify-payment", protect, verifyPayment);

module.exports = router;
