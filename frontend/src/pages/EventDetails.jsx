import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { CalendarDays, MapPin, Ticket, ArrowLeft } from "lucide-react";
import API from "../services/api";

// Load Razorpay Checkout script
const loadRazorpayScript = () => {
  return new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }

    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);

    document.body.appendChild(script);
  });
};

function EventDetails() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [event, setEvent] = useState(null);
  const [seats, setSeats] = useState(1);
  const [loading, setLoading] = useState(true);
  const [paying, setPaying] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    API.get(`/events/${id}`)
      .then(({ data }) => setEvent(data.event))
      .catch(() => setMessage("Event not found"))
      .finally(() => setLoading(false));
  }, [id]);

  const bookTicket = async () => {
    try {
      setPaying(true);
      setMessage("");

      // Load Razorpay before reserving seats
      const scriptLoaded = await loadRazorpayScript();

      if (!scriptLoaded) {
        setMessage("Razorpay checkout failed to load. Please try again.");
        return;
      }

      // Step 1: Create payment order
      const { data } = await API.post("/bookings/create-order", {
        eventId: id,
        numberOfSeats: seats,
      });

      // Step 2: Configure Razorpay Checkout
      const options = {
        key: data.key,
        amount: data.order.amount,
        currency: data.order.currency,
        name: "Event Booking",
        description: `Tickets for ${event.title}`,
        order_id: data.order.id,

        handler: async function (response) {
          try {
            setMessage("Verifying payment...");

            // Step 3: Verify payment on backend
            const verification = await API.post(
              "/bookings/verify-payment",
              {
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
              }
            );

            if (verification.data.success) {
              setMessage(
                `Payment successful! Booking Reference: ${verification.data.booking.bookingReference}`
              );

              const updated = await API.get(`/events/${id}`);
              setEvent(updated.data.event);
              setSeats(1);
            }
          } catch (error) {
            setMessage(
              error.response?.data?.message ||
                "Payment verification failed. Please contact support."
            );
          } finally {
            setPaying(false);
          }
        },

        modal: {
          ondismiss: function () {
            setMessage(
              "Checkout closed. Check your bookings before trying again."
            );
            setPaying(false);
          },
        },

        theme: {
          color: "#4f46e5",
        },
      };

      const razorpay = new window.Razorpay(options);

      razorpay.on("payment.failed", function (response) {
        setMessage(
          response.error?.description || "Payment failed. Please try again."
        );
        setPaying(false);
      });

      razorpay.open();
    } catch (error) {
      setMessage(
        error.response?.data?.message || "Unable to start payment"
      );
      setPaying(false);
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
                ₹{event.price}
                <span className="text-sm text-slate-500 font-normal">
                  {" "}/ ticket
                </span>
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
                  paying ||
                  event.availableSeats < 1 ||
                  seats < 1 ||
                  seats > event.availableSeats
                }
                className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-400 text-white py-3 rounded-lg font-semibold"
              >
                {event.availableSeats < 1
                  ? "Sold Out"
                  : paying
                  ? "Processing..."
                  : "Pay & Book Tickets"}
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
