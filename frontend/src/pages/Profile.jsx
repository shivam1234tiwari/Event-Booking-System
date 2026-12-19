import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  UserRound,
  Mail,
  Shield,
  Pencil,
  Save,
  X,
} from "lucide-react";
import API from "../services/api";

function Profile() {
  const navigate = useNavigate();

  const [user, setUser] = useState(null);
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const { data } = await API.get("/auth/me");
        const profile = data.user || data;

        setUser(profile);
        setName(profile.name || "");
      } catch (err) {
        setError(
          err.response?.data?.message || "Unable to load profile"
        );
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, []);

  const handleUpdate = async (e) => {
    e.preventDefault();

    if (!name.trim()) {
      setError("Name is required");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const { data } = await API.put("/auth/update-profile", {
        name: name.trim(),
      });

      const updatedUser = data.user || {
        ...user,
        name: name.trim(),
      };

      setUser(updatedUser);
      setName(updatedUser.name);
      setEditing(false);
      setSuccess("Profile updated successfully!");
    } catch (err) {
      setError(
        err.response?.data?.message || "Unable to update profile"
      );
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    setName(user?.name || "");
    setEditing(false);
    setError("");
    setSuccess("");
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        Loading profile...
      </div>
    );
  }

  if (!user && error) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4">
        <p className="text-red-500">{error}</p>
        <button
          onClick={() => navigate("/events")}
          className="text-indigo-600 font-semibold"
        >
          Back to Events
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <nav className="bg-white border-b px-6 py-4 flex items-center gap-4">
        <button onClick={() => navigate("/events")}>
          <ArrowLeft />
        </button>

        <h1 className="text-xl font-bold text-indigo-600">
          My Profile
        </h1>
      </nav>

      <main className="max-w-2xl mx-auto px-6 py-12">
        <div className="bg-white rounded-2xl shadow-sm border p-8">
          <div className="flex flex-col items-center mb-8">
            <div className="w-24 h-24 rounded-full bg-indigo-100 flex items-center justify-center">
              <UserRound size={48} className="text-indigo-600" />
            </div>

            <h2 className="text-2xl font-bold mt-4">
              {user?.name || "User"}
            </h2>

            <span className="mt-2 px-4 py-1 rounded-full bg-indigo-50 text-indigo-600 text-sm font-semibold capitalize">
              {user?.role || "user"}
            </span>
          </div>

          {success && (
            <p className="mb-5 p-3 bg-green-50 text-green-700 rounded-lg text-sm">
              {success}
            </p>
          )}

          {error && (
            <p className="mb-5 p-3 bg-red-50 text-red-600 rounded-lg text-sm">
              {error}
            </p>
          )}

          {editing ? (
            <form onSubmit={handleUpdate}>
              <label className="block text-sm font-semibold mb-2">
                Full Name
              </label>

              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter your name"
                className="w-full border rounded-xl px-4 py-3 outline-none focus:ring-2 focus:ring-indigo-500"
                required
              />

              <div className="flex gap-3 mt-5">
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 flex justify-center items-center gap-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white py-3 rounded-xl font-semibold"
                >
                  <Save size={18} />
                  {saving ? "Saving..." : "Save Changes"}
                </button>

                <button
                  type="button"
                  onClick={handleCancel}
                  disabled={saving}
                  className="flex-1 flex justify-center items-center gap-2 bg-slate-100 hover:bg-slate-200 py-3 rounded-xl font-semibold"
                >
                  <X size={18} />
                  Cancel
                </button>
              </div>
            </form>
          ) : (
            <>
              <div className="space-y-5">
                <div className="flex items-center gap-4 p-4 bg-slate-50 rounded-xl">
                  <UserRound className="text-indigo-600" />
                  <div>
                    <p className="text-sm text-slate-500">Full Name</p>
                    <p className="font-semibold">{user?.name || "N/A"}</p>
                  </div>
                </div>

                <div className="flex items-center gap-4 p-4 bg-slate-50 rounded-xl">
                  <Mail className="text-indigo-600" />
                  <div>
                    <p className="text-sm text-slate-500">Email Address</p>
                    <p className="font-semibold">{user?.email || "N/A"}</p>
                  </div>
                </div>

                <div className="flex items-center gap-4 p-4 bg-slate-50 rounded-xl">
                  <Shield className="text-indigo-600" />
                  <div>
                    <p className="text-sm text-slate-500">Account Role</p>
                    <p className="font-semibold capitalize">
                      {user?.role || "user"}
                    </p>
                  </div>
                </div>
              </div>

              <button
                onClick={() => {
                  setSuccess("");
                  setError("");
                  setEditing(true);
                }}
                className="w-full mt-6 flex justify-center items-center gap-2 border border-indigo-600 text-indigo-600 hover:bg-indigo-50 py-3 rounded-xl font-semibold"
              >
                <Pencil size={18} />
                Edit Profile
              </button>
            </>
          )}

          <button
            onClick={() => navigate("/my-bookings")}
            className="w-full mt-4 bg-indigo-600 hover:bg-indigo-700 text-white py-3 rounded-xl font-semibold"
          >
            View My Bookings
          </button>
        </div>
      </main>
    </div>
  );
}

export default Profile;
