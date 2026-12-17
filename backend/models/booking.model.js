const mongoose = require("mongoose");

const bookingSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    event: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Event",
      required: true,
    },

    numberOfSeats: {
      type: Number,
      required: true,
      min: 1,
    },

    totalAmount: {
      type: Number,
      required: true,
      min: 0,
    },

    status: {
      type: String,
      enum: ["CONFIRMED", "CANCELLED"],
      default: "CONFIRMED",
    },

    bookingReference: {
      type: String,
      unique: true,
      required: true,
    },

    qrCode: {
      type: String,
      default: null,
    },
    ticketStatus: {
  type: String,
  enum: ["ACTIVE", "USED"],
  default: "ACTIVE",
},
  },
  { timestamps: true }
);

module.exports = mongoose.model("Booking", bookingSchema);
