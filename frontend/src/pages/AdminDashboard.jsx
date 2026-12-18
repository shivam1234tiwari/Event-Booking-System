import { useEffect, useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import API from "../services/api";

const AdminDashboard = () => {
  const navigate = useNavigate();

  const [stats, setStats] = useState(null);
  const [recentBookings, setRecentBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        const response = await API.get("/admin/dashboard");
        setStats(response.data.stats);
        setRecentBookings(response.data.recentBookings);
      } catch (err) {
        setError(
          err.response?.data?.message || "Failed to load dashboard"
        );
      } finally {
        setLoading(false);
      }
    };

    fetchDashboard();
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("token");
    navigate("/login");
  };

  const menuItems = [
    { name: "Dashboard", path: "/admin/dashboard", icon: "📊" },
    { name: "Events", path: "/events", icon: "🎫" },
    { name: "My Bookings", path: "/my-bookings", icon: "📋" },
    { name: "QR Scanner", path: "/admin/qr-scanner", icon: "📷" },
  ];

  const cards = stats
    ? [
        { title: "Total Bookings", value: stats.totalBookings, icon: "📋" },
        { title: "Confirmed Bookings", value: stats.confirmedBookings, icon: "✅" },
        { title: "Cancelled Bookings", value: stats.cancelledBookings, icon: "❌" },
        { title: "Used Tickets", value: stats.usedTickets, icon: "🎟️" },
        { title: "Total Events", value: stats.totalEvents, icon: "🎪" },
        { title: "Total Revenue", value: `₹${stats.totalRevenue}`, icon: "💰" },
      ]
    : [];

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center text-white">
        Loading dashboard...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-white md:flex">

      {/* Sidebar */}
      <aside className="w-full border-b border-slate-800 bg-slate-900 md:min-h-screen md:w-64 md:border-b-0 md:border-r">
        <div className="border-b border-slate-800 p-6">
          <h1 className="text-2xl font-bold text-indigo-400">
            EventBook
          </h1>
          <p className="mt-1 text-sm text-slate-400">Admin Panel</p>
        </div>

        <nav className="flex gap-2 overflow-x-auto p-4 md:flex-col">
          {menuItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                `flex shrink-0 items-center gap-3 rounded-lg px-4 py-3 text-sm font-medium transition ${
                  isActive
                    ? "bg-indigo-600 text-white"
                    : "text-slate-400 hover:bg-slate-800 hover:text-white"
                }`
              }
            >
              <span>{item.icon}</span>
              {item.name}
            </NavLink>
          ))}
        </nav>

        <div className="p-4 md:mt-auto">
          <button
            onClick={handleLogout}
            className="w-full rounded-lg border border-red-500/30 px-4 py-3 text-left text-sm font-semibold text-red-400 hover:bg-red-500/10"
          >
            ↪ Logout
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="min-w-0 flex-1 p-5 md:p-8 lg:p-10">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-3xl font-bold">Dashboard Overview</h2>
            <p className="mt-2 text-sm text-slate-400">
              Welcome to your EventBook administration panel.
            </p>
          </div>

          <NavLink
            to="/admin/qr-scanner"
            className="rounded-lg bg-indigo-600 px-5 py-3 text-sm font-semibold hover:bg-indigo-700"
          >
            📷 Scan Ticket
          </NavLink>
        </div>

        {error && (
          <div className="mb-6 rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-red-400">
            {error}
          </div>
        )}

        {/* Statistics Cards */}
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {cards.map((card) => (
            <div
              key={card.title}
              className="rounded-xl border border-slate-800 bg-slate-900 p-6 transition hover:border-indigo-500/50"
            >
              <div className="flex items-center justify-between">
                <p className="text-sm text-slate-400">{card.title}</p>
                <span className="text-2xl">{card.icon}</span>
              </div>

              <h3 className="mt-4 text-3xl font-bold">
                {card.value}
              </h3>
            </div>
          ))}
        </div>

        {/* Recent Bookings */}
        <section className="mt-10 overflow-hidden rounded-xl border border-slate-800 bg-slate-900">
          <div className="border-b border-slate-800 p-6">
            <h3 className="text-xl font-bold">Recent Bookings</h3>
            <p className="mt-1 text-sm text-slate-400">
              Latest booking activity on your platform.
            </p>
          </div>

          {recentBookings.length === 0 ? (
            <p className="p-6 text-slate-400">No bookings found.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[750px] text-left text-sm">
                <thead className="bg-slate-800/70 text-slate-300">
                  <tr>
                    <th className="p-4">Booking Reference</th>
                    <th className="p-4">Customer</th>
                    <th className="p-4">Event</th>
                    <th className="p-4">Seats</th>
                    <th className="p-4">Amount</th>
                    <th className="p-4">Status</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-800">
                  {recentBookings.map((booking) => (
                    <tr key={booking._id} className="hover:bg-slate-800/40">
                      <td className="p-4 font-medium">
                        {booking.bookingReference}
                      </td>
                      <td className="p-4">
                        {booking.user?.name || "N/A"}
                      </td>
                      <td className="p-4">
                        {booking.event?.title || "N/A"}
                      </td>
                      <td className="p-4">{booking.numberOfSeats}</td>
                      <td className="p-4">₹{booking.totalAmount}</td>
                      <td className="p-4">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-semibold ${
                            booking.status === "CONFIRMED"
                              ? "bg-green-500/15 text-green-400"
                              : "bg-red-500/15 text-red-400"
                          }`}
                        >
                          {booking.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <p className="mt-8 text-center text-xs text-slate-500">
          EventBook Admin Panel
        </p>
      </main>
    </div>
  );
};

export default AdminDashboard;
