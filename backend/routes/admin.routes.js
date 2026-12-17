
const express = require("express");
const router = express.Router();

const protect = require("../middleware/auth.middleware");
const adminOnly = require("../middleware/admin.middleware");

const { verifyTicket } = require("../controllers/booking.controller");

router.get("/dashboard", protect, adminOnly, (req, res) => {
  return res.status(200).json({
    success: true,
    message: "Welcome to Admin Dashboard",
    user: req.user,
  });
});

// Verify booking ticket
router.post("/verify-ticket", protect, adminOnly, verifyTicket);

module.exports = router;
