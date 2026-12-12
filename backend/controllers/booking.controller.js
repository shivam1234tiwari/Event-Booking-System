
const mongoose = require("mongoose");
const crypto = require("crypto");

const Booking = require("../models/booking.model");
const Event = require("../models/event.model");

// CREATE BOOKING
const createBooking = async (req, res) => {
  try {
    const { eventId, numberOfSeats } = req.body;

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

    // Atomically reserve seats to prevent overbooking
    const event = await Event.findOneAndUpdate(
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

    if (!event) {
      return res.status(400).json({
        success: false,
        message: "Event unavailable or insufficient seats",
      });
    }

    try {
      const booking = await Booking.create({
        user: req.user.id,
        event: event._id,
        numberOfSeats,
        totalAmount: event.price * numberOfSeats,
        bookingReference: `EVT-${crypto.randomUUID()}`,
      });

      return res.status(201).json({
        success: true,
        message: "Booking created successfully",
        booking,
      });
    } catch (error) {
      // Restore seats if booking creation fails
      await Event.updateOne(
        { _id: event._id },
        { $inc: { availableSeats: numberOfSeats } }
      );

      throw error;
    }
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

module.exports = {
  createBooking,
  getMyBookings,
  cancelBooking,
};
