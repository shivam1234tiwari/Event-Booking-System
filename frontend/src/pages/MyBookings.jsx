
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Ticket,
  CalendarDays,
  XCircle,
  Download,
  QrCode,
} from "lucide-react";
import API from "../services/api";

function MyBookings() {
  const navigate = useNavigate();

  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  const fetchBookings = async () => {
    try {
      const { data } = await API.get("/bookings/my-bookings");
      setBookings(data.bookings || []);
    } catch (error) {
      setMessage(
        error.response?.data?.message || "Unable to load bookings"
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBookings();
  }, []);

  const cancelBooking = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to cancel this booking?"
    );

    if (!confirmed) return;

    try {
      await API.patch(`/bookings/${id}/cancel`);
      setMessage("Booking cancelled successfully");
      await fetchBookings();
    } catch (error) {
      setMessage(
        error.response?.data?.message || "Cancellation failed"
      );
    }
  };

  const downloadTicket = (booking) => {
    if (!booking.qrCode) return;

    const link = document.createElement("a");
    link.href = booking.qrCode;
    link.download = `ticket-${booking.bookingReference}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="min-h-screen bg-slate-50 p-6">
      <div className="max-w-5xl mx-auto">

        <button
          onClick={() => navigate("/events")}
          className="flex items-center gap-2 text-indigo-600 mb-8"
        >
          <ArrowLeft size={18} />
          Back to Events
        </button>

        <h1 className="text-3xl font-bold mb-2">
          My Bookings
        </h1>

        <p className="text-slate-500 mb-8">
          Manage your event tickets and reservations.
        </p>

        {message && (
          <p className="mb-5 text-indigo-600">{message}</p>
        )}

        {loading ? (
          <p>Loading bookings...</p>
        ) : bookings.length === 0 ? (
          <div className="bg-white p-10 rounded-xl text-center border">
            <Ticket
              size={40}
              className="mx-auto text-slate-400 mb-3"
            />
            <p>No bookings found.</p>
          </div>
        ) : (
          <div className="space-y-5">

            {bookings.map((booking) => (
              <div
                key={booking._id}
                className="bg-white border rounded-xl p-6 shadow-sm"
              >
                <div className="flex flex-col md:flex-row justify-between gap-5">

                  <div>
                    <h2 className="text-xl font-bold">
                      {booking.event?.title || "Event"}
                    </h2>

                    <p className="text-slate-500 mt-2">
                      {booking.event?.city} · {booking.event?.venue}
                    </p>

                    <p className="flex items-center gap-2 text-slate-600 mt-3">
                      <CalendarDays size={16} />
                      {booking.event?.date
                        ? new Date(
                            booking.event.date
                          ).toLocaleDateString()
                        : "Date unavailable"}
                    </p>

                    <p className="mt-3 text-sm">
                      Reference: {booking.bookingReference}
                    </p>
                  </div>

                  <div className="md:text-right">
                    <p>Tickets: {booking.numberOfSeats}</p>

                    <p className="text-xl font-bold mt-2">
                      ₹{booking.totalAmount}
                    </p>

                    <span
                      className={`inline-block mt-3 px-3 py-1 rounded-full text-sm ${
                        booking.status === "CONFIRMED"
                          ? "bg-green-100 text-green-700"
                          : "bg-red-100 text-red-700"
                      }`}
                    >
                      {booking.status}
                    </span>

                    {booking.status === "CONFIRMED" && (
                      <button
                        onClick={() => cancelBooking(booking._id)}
                        className="flex items-center gap-2 md:ml-auto mt-4 text-red-600 hover:text-red-700"
                      >
                        <XCircle size={17} />
                        Cancel Booking
                      </button>
                    )}
                  </div>
                </div>

                {/* QR Ticket */}
                {booking.status === "CONFIRMED" && booking.qrCode && (
                  <div className="mt-6 pt-5 border-t">
                    <div className="flex flex-col sm:flex-row items-center gap-5">

                      <div className="bg-white border rounded-xl p-3">
                        <img
                          src={booking.qrCode}
                          alt="Booking QR Code"
                          className="w-40 h-40"
                        />
                      </div>

                      <div className="text-center sm:text-left">
                        <h3 className="font-bold text-lg flex items-center justify-center sm:justify-start gap-2">
                          <QrCode size={20} />
                          Your E-Ticket
                        </h3>

                        <p className="text-sm text-slate-500 mt-2">
                          Show this QR code at the event entrance.
                        </p>

                        <button
                          onClick={() => downloadTicket(booking)}
                          className="mt-4 flex items-center gap-2 bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700"
                        >
                          <Download size={17} />
                          Download Ticket
                        </button>
                      </div>

                    </div>
                  </div>
                )}

                {booking.status === "CANCELLED" && (
                  <p className="mt-5 pt-4 border-t text-sm text-red-600">
                    This booking has been cancelled. QR ticket is no longer valid.
                  </p>
                )}

              </div>
            ))}

          </div>
        )}

      </div>
    </div>
  );
}

export default MyBookings;
