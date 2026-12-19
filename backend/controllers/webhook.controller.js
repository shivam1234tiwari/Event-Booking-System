const crypto = require("crypto");
const QRCode = require("qrcode");

const Booking = require("../models/booking.model");

const handleRazorpayWebhook = async (req, res) => {
  try {
    const webhookSignature =
      req.headers["x-razorpay-signature"];

    if (!webhookSignature || !Buffer.isBuffer(req.body)) {
      return res.status(400).json({
        success: false,
        message: "Invalid webhook request",
      });
    }

    // Verify webhook signature using raw request body
    const expectedSignature = crypto
      .createHmac(
        "sha256",
        process.env.RAZORPAY_WEBHOOK_SECRET
      )
      .update(req.body)
      .digest("hex");

    const expectedBuffer = Buffer.from(expectedSignature, "hex");
    const receivedBuffer = Buffer.from(webhookSignature, "hex");

    if (
      expectedBuffer.length !== receivedBuffer.length ||
      !crypto.timingSafeEqual(expectedBuffer, receivedBuffer)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid webhook signature",
      });
    }

    const event = JSON.parse(req.body.toString("utf8"));

    // Handle only captured payments
    if (event.event !== "payment.captured") {
      return res.status(200).json({
        success: true,
        message: "Webhook event received",
      });
    }

    const payment = event.payload?.payment?.entity;

    if (!payment?.order_id || !payment?.id) {
      return res.status(400).json({
        success: false,
        message: "Invalid payment payload",
      });
    }

    const booking = await Booking.findOne({
      razorpayOrderId: payment.order_id,
    });

    if (!booking) {
      console.error("Webhook booking not found:", payment.order_id);

      return res.status(200).json({
        success: true,
        message: "Booking not found; event logged",
      });
    }

    // Already confirmed by checkout verification or an earlier webhook
    if (
      booking.status === "CONFIRMED" &&
      booking.paymentStatus === "PAID"
    ) {
      return res.status(200).json({
        success: true,
        message: "Payment already processed",
      });
    }

    // Do not confirm expired or cancelled bookings.
    // A captured late payment needs reconciliation/refund.
    if (
      booking.status !== "PENDING" ||
      booking.paymentStatus !== "PENDING" ||
      !booking.expiresAt ||
      booking.expiresAt <= new Date()
    ) {
      console.error(
        "Captured payment needs reconciliation:",
        payment.id,
        booking.bookingReference
      );

      return res.status(200).json({
        success: true,
        message: "Late payment requires reconciliation",
      });
    }

    const qrCode = await QRCode.toDataURL(
      JSON.stringify({
        bookingReference: booking.bookingReference,
      })
    );

    const updatedBooking = await Booking.findOneAndUpdate(
      {
        _id: booking._id,
        status: "PENDING",
        paymentStatus: "PENDING",
        expiresAt: { $gt: new Date() },
      },
      {
        $set: {
          status: "CONFIRMED",
          paymentStatus: "PAID",
          razorpayPaymentId: payment.id,
          qrCode,
        },
      },
      { new: true }
    );

    if (!updatedBooking) {
      console.error(
        "Payment state changed during webhook processing:",
        payment.id
      );
    }

    return res.status(200).json({
      success: true,
      message: "Webhook processed",
    });
  } catch (error) {
    console.error("Razorpay webhook error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Webhook processing failed",
    });
  }
};

module.exports = {
  handleRazorpayWebhook,
};
