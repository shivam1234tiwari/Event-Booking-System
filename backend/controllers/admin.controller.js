const Booking = require("../models/booking.model");
const Event = require("../models/event.model");

// ADMIN DASHBOARD STATISTICS
const getDashboardStats = async (req, res) => {
  try {
    const [
      totalBookings,
      confirmedBookings,
      cancelledBookings,
      usedTickets,
      totalEvents,
      recentBookings,
      revenueResult,
    ] = await Promise.all([
      Booking.countDocuments(),
      Booking.countDocuments({ status: "CONFIRMED" }),
      Booking.countDocuments({ status: "CANCELLED" }),
      Booking.countDocuments({
        status: "CONFIRMED",
        ticketStatus: "USED",
      }),
      Event.countDocuments(),
      Booking.find()
        .populate("user", "name email")
        .populate("event", "title city venue")
        .sort({ createdAt: -1 })
        .limit(5),
      Booking.aggregate([
        { $match: { status: "CONFIRMED" } },
        {
          $group: {
            _id: null,
            totalRevenue: { $sum: "$totalAmount" },
          },
        },
      ]),
    ]);

    return res.status(200).json({
      success: true,
      stats: {
        totalBookings,
        confirmedBookings,
        cancelledBookings,
        usedTickets,
        totalEvents,
        totalRevenue: revenueResult[0]?.totalRevenue || 0,
      },
      recentBookings,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

module.exports = {
  getDashboardStats,
};
