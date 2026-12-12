import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { CalendarDays, MapPin, Ticket, ArrowLeft } from "lucide-react";
import API from "../services/api";

function EventDetails() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [event, setEvent] = useState(null);
  const [seats, setSeats] = useState(1);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  useEffect(() => {
    API.get(`/events/${id}`)
      .then(({ data }) => setEvent(data.event))
      .catch(() => setMessage("Event not found"))
      .finally(() => setLoading(false));
  }, [id]);

  const bookTicket = async () => {
    try {
      setMessage("");

      const { data } = await API.post("/bookings", {
        eventId: id,
        numberOfSeats: seats,
      });

      setMessage(`Booking successful! Reference: ${data.booking.bookingReference}`);

      const updated = await API.get(`/events/${id}`);
      setEvent(updated.data.event);
      setSeats(1);
    } catch (error) {
      setMessage(
        error.response?.data?.message || "Booking failed"
      );
    }
  };

  if (loading) {
    return <p className="text-center mt-20">Loading event...</p>;
  }

  if (!event) {
    return <p className="text-center mt-20">{message}</p>;
  }

  return (
    <div className="min-h-screen bg-slate-50 p-6">
      <div className="max-w-3xl mx-auto">
        <button
          onClick={() => navigate("/events")}
          className="flex items-center gap-2 mb-8 text-indigo-600"
        >
          <ArrowLeft size={18} /> Back to Events
        </button>

        <div className="bg-white rounded-2xl shadow-sm border overflow-hidden">
          <div className="h-48 bg-gradient-to-r from-indigo-500 to-purple-600 flex items-center justify-center">
            <Ticket size={64} className="text-white" />
          </div>

          <div className="p-8">
            <span className="text-indigo-600 font-semibold">
              {event.category}
            </span>

            <h1 className="text-3xl font-bold mt-2">
              {event.title}
            </h1>

            <p className="text-slate-600 mt-4">
              {event.description}
            </p>

            <div className="space-y-4 mt-8 text-slate-700">
              <p className="flex items-center gap-3">
                <MapPin /> {event.city}, {event.venue}
              </p>

              <p className="flex items-center gap-3">
                <CalendarDays />
                {new Date(event.date).toLocaleString()}
              </p>

              <p className="flex items-center gap-3">
                <Ticket /> {event.availableSeats} seats available
              </p>
            </div>

            <div className="border-t mt-8 pt-6">
              <p className="text-2xl font-bold mb-5">
                ₹{event.price} <span className="text-sm text-slate-500 font-normal">/ ticket</span>
              </p>

              <label className="block font-semibold mb-2">
                Number of Tickets
              </label>

              <input
                type="number"
                min="1"
                max={event.availableSeats}
                value={seats}
                onChange={(e) => setSeats(Number(e.target.value))}
                className="border rounded-lg p-3 w-full mb-5"
              />

              <p className="text-lg font-semibold mb-5">
                Total: ₹{event.price * seats}
              </p>

              <button
                onClick={bookTicket}
                disabled={
                  event.availableSeats < 1 ||
                  seats < 1 ||
                  seats > event.availableSeats
                }
                className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-400 text-white py-3 rounded-lg font-semibold"
              >
                {event.availableSeats < 1 ? "Sold Out" : "Book Tickets"}
              </button>

              {message && (
                <p className="mt-4 text-center text-sm text-indigo-600">
                  {message}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default EventDetails;
