import { useEffect, useState } from "react";
import API from "../services/api";

const initialForm = {
  title: "",
  description: "",
  category: "",
  city: "",
  venue: "",
  date: "",
  price: "",
  totalSeats: "",
};

const formatLocalDate = (date) => {
  const d = new Date(date);
  const offset = d.getTimezoneOffset();
  return new Date(d.getTime() - offset * 60000)
    .toISOString()
    .slice(0, 16);
};

export default function AdminEvents() {
  const [events, setEvents] = useState([]);
  const [form, setForm] = useState(initialForm);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const fetchEvents = async () => {
    try {
      const response = await API.get("/events");
      setEvents(response.data.events || []);
    } catch (error) {
      setMessage(error.response?.data?.message || "Failed to load events");
    }
  };

  useEffect(() => {
    fetchEvents();
  }, []);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    try {
      const payload = {
        ...form,
        price: Number(form.price),
        totalSeats: Number(form.totalSeats),
      };

      if (editingId) {
        // Capacity is not changed during editing to protect existing bookings.
        delete payload.totalSeats;
        await API.put(`/events/${editingId}`, payload);
        setMessage("Event updated successfully");
      } else {
        await API.post("/events", payload);
        setMessage("Event created successfully");
      }

      setForm(initialForm);
      setEditingId(null);
      await fetchEvents();
    } catch (error) {
      setMessage(error.response?.data?.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (event) => {
    setEditingId(event._id);
    setForm({
      title: event.title || "",
      description: event.description || "",
      category: event.category || "",
      city: event.city || "",
      venue: event.venue || "",
      date: formatLocalDate(event.date),
      price: event.price ?? "",
      totalSeats: event.totalSeats ?? "",
    });

    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setForm(initialForm);
    setMessage("");
  };

  const handleDelete = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this event?"
    );

    if (!confirmed) return;

    try {
      await API.delete(`/events/${id}`);
      setMessage("Event deleted successfully");
      await fetchEvents();
    } catch (error) {
      setMessage(error.response?.data?.message || "Failed to delete event");
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold">Event Management</h1>
          <p className="text-slate-400 mt-2">
            Create, update and manage your events.
          </p>
        </div>

        {message && (
          <div className="mb-5 rounded-lg bg-slate-800 p-3 text-sm">
            {message}
          </div>
        )}

        <form
          onSubmit={handleSubmit}
          className="bg-slate-900 border border-slate-800 rounded-2xl p-5 md:p-7 mb-10"
        >
          <h2 className="text-xl font-semibold mb-6">
            {editingId ? "Edit Event" : "Create New Event"}
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {[
              ["title", "Event Title", "text"],
              ["category", "Category", "text"],
              ["city", "City", "text"],
              ["venue", "Venue", "text"],
              ["date", "Event Date", "datetime-local"],
              ["price", "Ticket Price", "number"],
              ["totalSeats", "Total Seats", "number"],
            ].map(([name, label, type]) => (
              <div key={name}>
                <label className="block text-sm text-slate-300 mb-2">
                  {label}
                </label>
                <input
                  required
                  type={type}
                  name={name}
                  value={form[name]}
                  onChange={handleChange}
                  min={type === "number" ? "0" : undefined}
                  disabled={editingId && name === "totalSeats"}
                  className="w-full rounded-lg bg-slate-800 border border-slate-700 px-4 py-3 outline-none focus:border-indigo-500 disabled:opacity-50"
                />
                {editingId && name === "totalSeats" && (
                  <p className="text-xs text-slate-500 mt-1">
                    Seat capacity is locked while editing.
                  </p>
                )}
              </div>
            ))}

            <div className="md:col-span-2">
              <label className="block text-sm text-slate-300 mb-2">
                Description
              </label>
              <textarea
                required
                name="description"
                value={form.description}
                onChange={handleChange}
                rows="4"
                className="w-full rounded-lg bg-slate-800 border border-slate-700 px-4 py-3 outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-3 mt-6">
            <button
              disabled={loading}
              type="submit"
              className="bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 px-6 py-3 rounded-lg font-medium"
            >
              {loading
                ? "Please wait..."
                : editingId
                ? "Update Event"
                : "Create Event"}
            </button>

            {editingId && (
              <button
                type="button"
                onClick={cancelEdit}
                className="bg-slate-700 hover:bg-slate-600 px-6 py-3 rounded-lg"
              >
                Cancel
              </button>
            )}
          </div>
        </form>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
          <div className="p-5 border-b border-slate-800">
            <h2 className="text-xl font-semibold">
              All Events ({events.length})
            </h2>
          </div>

          {events.length === 0 ? (
            <p className="p-8 text-center text-slate-400">
              No events found.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left min-w-[850px]">
                <thead className="bg-slate-800 text-slate-300 text-sm">
                  <tr>
                    <th className="p-4">Event</th>
                    <th className="p-4">City</th>
                    <th className="p-4">Date</th>
                    <th className="p-4">Price</th>
                    <th className="p-4">Seats</th>
                    <th className="p-4">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {events.map((event) => (
                    <tr
                      key={event._id}
                      className="border-t border-slate-800"
                    >
                      <td className="p-4">
                        <p className="font-medium">{event.title}</p>
                        <p className="text-xs text-slate-400">
                          {event.category}
                        </p>
                      </td>
                      <td className="p-4">{event.city}</td>
                      <td className="p-4 text-sm">
                        {new Date(event.date).toLocaleString()}
                      </td>
                      <td className="p-4">₹{event.price}</td>
                      <td className="p-4">
                        {event.availableSeats} / {event.totalSeats}
                      </td>
                      <td className="p-4">
                        <div className="flex gap-2">
                          <button
                            onClick={() => handleEdit(event)}
                            className="bg-blue-600 hover:bg-blue-500 px-3 py-2 rounded-lg text-sm"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => handleDelete(event._id)}
                            className="bg-red-600 hover:bg-red-500 px-3 py-2 rounded-lg text-sm"
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
