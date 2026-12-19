
require("dotenv").config();

const app = require("./app");
const connectDB = require("./config/db");

const {
  cleanupExpiredBookings,
} = require("./controllers/booking.controller");

const PORT = process.env.PORT || 5000;


const startServer = async () => {
  await connectDB();

  // Run cleanup once when server starts
  await cleanupExpiredBookings();

  // Check expired bookings every 60 seconds
  setInterval(() => {
    cleanupExpiredBookings();
  }, 60 * 1000);

  const PORT = process.env.PORT || 5000;

  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
};

startServer();


startServer();
