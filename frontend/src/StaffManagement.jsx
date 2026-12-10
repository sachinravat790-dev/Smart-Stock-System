import { useCallback, useEffect, useState } from "react";
import { apiFetch } from "./api.js";

const emptyForm = { name: "", email: "", password: "", confirmPassword: "" };

async function readJson(response) {
  try {
    return await response.json();
  } catch {
    return {};
  }
}

function formatDate(value) {
  return new Date(value).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export default function StaffManagementPage() {
  const [staff, setStaff] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [listError, setListError] = useState("");
  const [success, setSuccess] = useState("");

  const loadStaff = useCallback(async (signal) => {
    setLoading(true);
    setListError("");
    try {
      const response = await apiFetch("/api/auth/staff", {
        credentials: "same-origin",
        signal,
      });
      const result = await readJson(response);
      if (!response.ok) throw new Error(result.error || "Could not load Staff accounts.");
      setStaff(result.staff);
    } catch (loadError) {
      if (loadError.name !== "AbortError") setListError(loadError.message);
    } finally {
      if (!signal.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void loadStaff(controller.signal);
    return () => controller.abort();
  }, [loadStaff]);

  function updateForm(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  async function createStaff(event) {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (form.password !== form.confirmPassword) {
      setError("The passwords do not match.");
      return;
    }

    setSaving(true);
    try {
      const response = await apiFetch("/api/auth/staff", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name,
          email: form.email,
          password: form.password,
        }),
      });
      const result = await readJson(response);
      if (!response.ok) throw new Error(result.error || "Could not create Staff account.");

      setForm(emptyForm);
      setSuccess("Staff account created. Share the sign-in details with this Staff member.");
      await loadStaff(new AbortController().signal);
    } catch (createError) {
      setError(createError.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="staff-management">
      <section className="content-card">
        <h2>Add a Staff account</h2>
        <p>
          Staff accounts belong to your shop. Staff can sign in with the email
          and password you set here; review their recorded actions in Staff Activity.
        </p>
        <form className="staff-create-form login-form" onSubmit={createStaff}>
          <label htmlFor="staff-name">Staff name</label>
          <input
            id="staff-name"
            name="name"
            value={form.name}
            onChange={updateForm}
            maxLength={120}
            autoComplete="name"
            required
          />

          <label htmlFor="staff-email">Email address</label>
          <input
            id="staff-email"
            name="email"
            type="email"
            value={form.email}
            onChange={updateForm}
            maxLength={254}
            autoComplete="email"
            required
          />

          <label htmlFor="staff-password">Temporary password (at least 12 characters)</label>
          <div className="password-input-wrap">
            <input
              id="staff-password"
              name="password"
              type={showPassword ? "text" : "password"}
              value={form.password}
              onChange={updateForm}
              minLength={12}
              autoComplete="new-password"
              required
            />
            <button
              className="password-toggle"
              type="button"
              onClick={() => setShowPassword((visible) => !visible)}
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? "Hide" : "Show"}
            </button>
          </div>

          <label htmlFor="staff-confirm-password">Confirm password</label>
          <input
            id="staff-confirm-password"
            name="confirmPassword"
            type={showPassword ? "text" : "password"}
            value={form.confirmPassword}
            onChange={updateForm}
            autoComplete="new-password"
            required
          />

          {error && <p className="form-error" role="alert">{error}</p>}
          {success && <p className="staff-success" role="status">{success}</p>}
          <button className="primary-button staff-submit" type="submit" disabled={saving}>
            {saving ? "Creating account…" : "Create Staff account"}
          </button>
        </form>
      </section>

      <section className="content-card staff-list-section">
        <div className="activity-section-heading">
          <div>
            <h3>Your Staff accounts</h3>
            <p className="inventory-subtitle">Only Staff in this shop are shown.</p>
          </div>
          <button
            className="secondary-button"
            type="button"
            onClick={() => void loadStaff(new AbortController().signal)}
            disabled={loading}
          >
            Refresh
          </button>
        </div>
        {listError && <p className="inventory-error" role="alert">{listError}</p>}
        <div className="table-scroll">
          <table className="activity-table activity-summary-table">
            <thead>
              <tr><th>Name</th><th>Email</th><th>Added</th></tr>
            </thead>
            <tbody>
              {staff.length ? staff.map((member) => (
                <tr key={member.id}>
                  <td>{member.name}</td>
                  <td>{member.email}</td>
                  <td>{formatDate(member.created_at)}</td>
                </tr>
              )) : (
                <tr>
                  <td colSpan="3" className="table-message">
                    {loading ? "Loading Staff accounts…" : "No Staff accounts yet."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
