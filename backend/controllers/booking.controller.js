const mongoose = require("mongoose");
const crypto = require("crypto");
const QRCode = require("qrcode");

const Booking = require("../models/booking.model");
const Event = require("../models/event.model");
const razorpay = require("../config/razorpay");

// OLD DIRECT BOOKING DISABLED
const createBooking = async (req, res) => {
  return res.status(410).json({
    success: false,
    message: "Direct booking is disabled. Please complete payment.",
  });
};

// CREATE RAZORPAY ORDER


const createPaymentOrder = async (req, res) => {
  let reservedEvent = null;
  let numberOfSeats = 0;

  try {
    const { eventId } = req.body;
    numberOfSeats = req.body.numberOfSeats;

    // Validate input
    if (
      !eventId ||
      !mongoose.Types.ObjectId.isValid(eventId) ||
      !Number.isInteger(numberOfSeats) ||
      numberOfSeats < 1
    ) {
      return res.status(400).json({
        success: false,
        message: "Valid event ID and number of seats are required",
      });
    }

    // Check authenticated user
    if (!req.user || !req.user.id) {
      return res.status(401).json({
        success: false,
        message: "User authentication required",
      });
    }

    // Reserve seats atomically
    reservedEvent = await Event.findOneAndUpdate(
      {
        _id: eventId,
        date: { $gt: new Date() },
        availableSeats: { $gte: numberOfSeats },
      },
      {
        $inc: { availableSeats: -numberOfSeats },
      },
      { new: true }
    );

    if (!reservedEvent) {
      return res.status(400).json({
        success: false,
        message: "Event unavailable or insufficient seats",
      });
    }

    // Calculate total amount
    const totalAmount = reservedEvent.price * numberOfSeats;

    if (!Number.isFinite(totalAmount) || totalAmount <= 0) {
      throw new Error("Invalid event price");
    }

    const bookingReference = `EVT-${crypto.randomUUID()}`;

    // Booking expires after 15 minutes
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000);

    // Check Razorpay configuration
    if (
      !process.env.RAZORPAY_KEY_ID ||
      !process.env.RAZORPAY_KEY_SECRET
    ) {
      throw new Error("Razorpay credentials are missing on the server");
    }

    // Create Razorpay order
    const razorpayOrder = await razorpay.orders.create({
      amount: Math.round(totalAmount * 100),
      currency: "INR",
      receipt: bookingReference,
      notes: {
        userId: req.user.id,
        eventId: reservedEvent._id.toString(),
        numberOfSeats: String(numberOfSeats),
      },
    });

    // Create pending booking
    const booking = await Booking.create({
      user: req.user.id,
      event: reservedEvent._id,
      numberOfSeats,
      totalAmount,
      status: "PENDING",
      paymentStatus: "PENDING",
      razorpayOrderId: razorpayOrder.id,
      bookingReference,
      expiresAt,
    });

    return res.status(201).json({
      success: true,
      message: "Payment order created successfully",
      bookingId: booking._id,
      bookingReference,
      expiresAt,
      order: {
        id: razorpayOrder.id,
        amount: razorpayOrder.amount,
        currency: razorpayOrder.currency,
      },
      key: process.env.RAZORPAY_KEY_ID,
    });

  } catch (error) {
    console.error("CREATE PAYMENT ORDER ERROR:", error);

    // Restore reserved seats if creation fails
    if (reservedEvent) {
      try {
        await Event.updateOne(
          { _id: reservedEvent._id },
          { $inc: { availableSeats: numberOfSeats } }
        );

        console.log("Reserved seats restored successfully");
      } catch (restoreError) {
        console.error("SEAT RESTORE ERROR:", restoreError);
      }
    }

    return res.status(500).json({
      success: false,
      message: error.message || "Payment order creation failed",
    });
  }
};




// VERIFY RAZORPAY PAYMENT

const verifyPayment = async (req, res) => {
  try {
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
    } = req.body;

    if (
      !razorpay_order_id ||
      !razorpay_payment_id ||
      !razorpay_signature
    ) {
      return res.status(400).json({
        success: false,
        message: "Payment verification details are required",
      });
    }

    const booking = await Booking.findOne({
      razorpayOrderId: razorpay_order_id,
      user: req.user.id,
    });

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: "Booking not found",
      });
    }

    // Handle repeated verification
    if (
      booking.paymentStatus === "PAID" &&
      booking.status === "CONFIRMED"
    ) {
      return res.status(200).json({
        success: true,
        message: "Payment already verified",
        booking,
      });
    }

    if (
      booking.paymentStatus !== "PENDING" ||
      booking.status !== "PENDING"
    ) {
      return res.status(400).json({
        success: false,
        message: "Booking is not awaiting payment",
      });
    }

    // Verify Razorpay signature
    const expectedSignature = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest("hex");

    const expectedBuffer = Buffer.from(expectedSignature, "hex");
    const receivedBuffer = Buffer.from(razorpay_signature, "hex");

    if (
      expectedBuffer.length !== receivedBuffer.length ||
      !crypto.timingSafeEqual(expectedBuffer, receivedBuffer)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid payment signature",
      });
    }

    // Generate QR code
    const qrCode = await QRCode.toDataURL(
      JSON.stringify({
        bookingReference: booking.bookingReference,
      })
    );

    // Confirm only if booking has not expired
    const updatedBooking = await Booking.findOneAndUpdate(
      {
        _id: booking._id,
        user: req.user.id,
        status: "PENDING",
        paymentStatus: "PENDING",
        expiresAt: { $gt: new Date() },
      },
      {
        $set: {
          status: "CONFIRMED",
          paymentStatus: "PAID",
          razorpayPaymentId: razorpay_payment_id,
          qrCode,
        },
      },
      { new: true }
    );

    if (!updatedBooking) {
      const latestBooking = await Booking.findById(booking._id);

      if (
        latestBooking?.paymentStatus === "PAID" &&
        latestBooking?.status === "CONFIRMED"
      ) {
        return res.status(200).json({
          success: true,
          message: "Payment already verified",
          booking: latestBooking,
        });
      }

      if (
        latestBooking?.expiresAt &&
        latestBooking.expiresAt <= new Date()
      ) {
        return res.status(410).json({
          success: false,
          message: "Booking expired. Payment verification rejected.",
        });
      }

      return res.status(409).json({
        success: false,
        message: "Booking status changed. Please check your bookings.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Payment verified and booking confirmed",
      booking: updatedBooking,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};


// GET MY BOOKINGS
const getMyBookings = async (req, res) => {
  try {
    const bookings = await Booking.find({
      user: req.user.id,
    }).populate("event", "title city venue date price");

    return res.status(200).json({
      success: true,
      count: bookings.length,
      bookings,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// CANCEL BOOKING
const cancelBooking = async (req, res) => {
  try {
    const booking = await Booking.findOneAndUpdate(
      {
        _id: req.params.id,
        user: req.user.id,
        status: "CONFIRMED",
        $or: [
          { paymentStatus: "PAID" },
          { paymentStatus: { $exists: false } },
        ],
      },
      { $set: { status: "CANCELLED" } },
      { new: true }
    );

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: "Booking not found or already cancelled",
      });
    }

    await Event.updateOne(
      { _id: booking.event },
      { $inc: { availableSeats: booking.numberOfSeats } }
    );

    return res.status(200).json({
      success: true,
      message: "Booking cancelled successfully",
      booking,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// VERIFY TICKET
const verifyTicket = async (req, res) => {
  try {
    const { bookingReference } = req.body;

    if (!bookingReference) {
      return res.status(400).json({
        success: false,
        message: "Booking reference is required",
      });
    }

    const booking = await Booking.findOneAndUpdate(
      {
        bookingReference,
        status: "CONFIRMED",
        ticketStatus: "ACTIVE",
      },
      { $set: { ticketStatus: "USED" } },
      { new: true }
    )
      .populate("user", "name email")
      .populate("event", "title city venue date");

    if (!booking) {
      return res.status(400).json({
        success: false,
        message: "Invalid, cancelled, or already used ticket",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Ticket verified successfully",
      booking,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};


const cleanupExpiredBookings = async () => {
  try {
    const expiredBookings = await Booking.find({
      status: "PENDING",
      paymentStatus: "PENDING",
      expiresAt: { $lte: new Date() },
    });

    for (const booking of expiredBookings) {
      // Atomically claim the expired booking.
      // This prevents the same seats from being released twice.
      const expiredBooking = await Booking.findOneAndUpdate(
        {
          _id: booking._id,
          status: "PENDING",
          paymentStatus: "PENDING",
          expiresAt: { $lte: new Date() },
        },
        {
          $set: {
            status: "CANCELLED",
            paymentStatus: "FAILED",
          },
        },
        { new: true }
      );

      if (!expiredBooking) continue;

      // Restore reserved seats
      await Event.updateOne(
        { _id: expiredBooking.event },
        {
          $inc: {
            availableSeats: expiredBooking.numberOfSeats,
          },
        }
      );

      console.log(
        `Expired booking cleaned: ${expiredBooking.bookingReference}`
      );
    }
  } catch (error) {
    console.error("Booking cleanup error:", error.message);
  }
};

module.exports = {
  createBooking,
  createPaymentOrder,
  verifyPayment,
  getMyBookings,
  cancelBooking,
  verifyTicket,
  cleanupExpiredBookings,
}
