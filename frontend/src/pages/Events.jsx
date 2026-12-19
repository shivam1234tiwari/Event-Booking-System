import { useEffect, useState } from "react";
import {
  Search,
  CalendarDays,
  MapPin,
  Ticket,
  LogOut,
  ClipboardList,
  UserRound,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import API from "../services/api";

function Events() {
  const navigate = useNavigate();

  const [events, setEvents] = useState([]);
  const [search, setSearch] = useState("");
  const [city, setCity] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchEvents = async () => {
      try {
        setLoading(true);
        setError("");

        const { data } = await API.get("/events", {
          params: { search, city },
        });

        setEvents(data.events || []);
      } catch (err) {
        setError(
          err.response?.data?.message || "Unable to load events"
        );
      } finally {
        setLoading(false);
      }
    };

    fetchEvents();
  }, [search, city]);

  const logout = () => {
    localStorage.removeItem("token");
    navigate("/");
  };

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Navbar */}
      <nav className="bg-white border-b px-6 py-4 flex justify-between items-center">
        <h1
          onClick={() => navigate("/events")}
          className="text-2xl font-bold text-indigo-600 cursor-pointer"
        >
          EventBook
        </h1>

        <div className="flex items-center gap-6">
          <button
            onClick={() => navigate("/my-bookings")}
            className="flex items-center gap-2 text-indigo-600 font-semibold hover:text-indigo-800"
          >
            <ClipboardList size={18} />
            My Bookings
          </button>

          <button
            onClick={() => navigate("/profile")}
            className="flex items-center gap-2 text-indigo-600 font-semibold hover:text-indigo-800"
          >
            <UserRound size={18} />
            Profile
          </button>

          <button
            onClick={logout}
            className="flex items-center gap-2 text-slate-600 hover:text-red-500"
          >
            <LogOut size={18} />
            Logout
          </button>
        </div>
      </nav>

      {/* Main Content */}
      <main className="max-w-6xl mx-auto px-6 py-12">
        <div className="mb-10">
          <p className="text-indigo-600 font-semibold mb-2">
            DISCOVER EXPERIENCES
          </p>

          <h2 className="text-4xl font-bold text-slate-900">
            Find Your Next Event
          </h2>

          <p className="text-slate-500 mt-3">
            Explore events and book your tickets.
          </p>
        </div>

        {/* Search and City Filter */}
        <div className="grid md:grid-cols-2 gap-4 mb-10">
          <div className="flex items-center bg-white border rounded-xl px-4">
            <Search className="text-slate-400" size={20} />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search events..."
              className="w-full p-4 outline-none"
            />
          </div>

          <div className="flex items-center bg-white border rounded-xl px-4">
            <MapPin className="text-slate-400" size={20} />
            <input
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Filter by city..."
              className="w-full p-4 outline-none"
            />
          </div>
        </div>

        {/* Events Heading */}
        <div className="flex justify-between items-center mb-6">
          <h3 className="text-2xl font-bold">Upcoming Events</h3>

          <span className="text-slate-500">
            {events.length} events found
          </span>
        </div>

        {/* Events */}
        {loading ? (
          <p className="text-center py-12">Loading events...</p>
        ) : error ? (
          <p className="text-center py-12 text-red-500">
            {error}
          </p>
        ) : events.length === 0 ? (
          <p className="text-center py-12 text-slate-500">
            No events found.
          </p>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {events.map((event) => (
              <div
                key={event._id}
                className="bg-white rounded-2xl border shadow-sm overflow-hidden hover:shadow-lg transition"
              >
                <div className="h-36 bg-gradient-to-r from-indigo-500 to-purple-600 flex items-center justify-center">
                  <CalendarDays size={48} className="text-white" />
                </div>

                <div className="p-6">
                  <span className="text-xs font-semibold bg-indigo-50 text-indigo-600 px-3 py-1 rounded-full">
                    {event.category}
                  </span>

                  <h4 className="text-xl font-bold mt-4">
                    {event.title}
                  </h4>

                  <p className="text-slate-500 text-sm mt-2">
                    {event.description}
                  </p>

                  <div className="mt-4 space-y-2 text-sm text-slate-600">
                    <p className="flex items-center gap-2">
                      <MapPin size={16} />
                      {event.city} · {event.venue}
                    </p>

                    <p className="flex items-center gap-2">
                      <CalendarDays size={16} />
                      {new Date(event.date).toLocaleDateString()}
                    </p>

                    <p className="flex items-center gap-2">
                      <Ticket size={16} />
                      {event.availableSeats} seats available
                    </p>
                  </div>

                  <div className="border-t mt-5 pt-4 flex justify-between items-center">
                    <span className="text-xl font-bold">
                      ₹{event.price}
                    </span>

                    <button
                      onClick={() =>
                        navigate(`/events/${event._id}`)
                      }
                      className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg"
                    >
                      View Details
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

export default Events;
