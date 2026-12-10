import { useCallback, useEffect, useState } from "react";
import { apiFetch } from "./api.js";

const maximumSourceBytes = 8 * 1024 * 1024;
const maximumAvatarBytes = 70_000;

async function readJson(response) {
  try {
    return await response.json();
  } catch {
    return {};
  }
}

function blobAsDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") resolve(reader.result);
      else reject(new Error("Could not read the processed photo."));
    };
    reader.onerror = () => reject(new Error("Could not read the processed photo."));
    reader.readAsDataURL(blob);
  });
}

async function prepareAvatar(file) {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
    throw new Error("Choose a JPEG, PNG, or WebP image.");
  }
  if (file.size > maximumSourceBytes) {
    throw new Error("Choose an image smaller than 8 MB.");
  }
  if (typeof createImageBitmap !== "function") {
    throw new Error("This browser cannot process profile photos.");
  }

  const image = await createImageBitmap(file);
  try {
    if (image.width * image.height > 40_000_000) {
      throw new Error("This image has too many pixels. Choose a smaller photo.");
    }

    for (const maximumSide of [512, 448, 384, 320]) {
      const scale = Math.min(1, maximumSide / Math.max(image.width, image.height));
      const width = Math.max(1, Math.round(image.width * scale));
      const height = Math.max(1, Math.round(image.height * scale));
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext("2d");
      if (!context) throw new Error("Could not process the profile photo.");

      context.fillStyle = "#fff";
      context.fillRect(0, 0, width, height);
      context.drawImage(image, 0, 0, width, height);

      for (const quality of [0.82, 0.72, 0.62, 0.52]) {
        const blob = await new Promise((resolve) =>
          canvas.toBlob(resolve, "image/jpeg", quality),
        );
        if (!blob) throw new Error("Could not process the profile photo.");
        if (blob.size <= maximumAvatarBytes) return await blobAsDataUrl(blob);
      }
    }
  } finally {
    image.close();
  }

  throw new Error("This photo could not be compressed enough. Choose another image.");
}

function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleDateString(undefined, {
        year: "numeric",
        month: "long",
        day: "numeric",
      });
}

export default function ProfilePage({ user, setUser }) {
  const [profile, setProfile] = useState(null);
  const [name, setName] = useState(user.name);
  const [avatarData, setAvatarData] = useState(user.avatar_data ?? null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadProfile = useCallback(async (signal) => {
    setLoading(true);
    setError("");
    try {
      const response = await apiFetch("/api/auth/profile", {
        credentials: "same-origin",
        signal,
      });
      const result = await readJson(response);
      if (!response.ok) throw new Error(result.error || "Could not load your profile.");
      setProfile(result.profile);
      setName(result.profile.name);
      setAvatarData(result.profile.avatar_data ?? null);
    } catch (loadError) {
      if (loadError.name !== "AbortError") setError(loadError.message);
    } finally {
      if (!signal.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void loadProfile(controller.signal);
    return () => controller.abort();
  }, [loadProfile]);

  async function choosePhoto(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setError("");
    setSuccess("");
    try {
      setAvatarData(await prepareAvatar(file));
    } catch (photoError) {
      setError(photoError.message);
    }
  }

  async function saveProfile(event) {
    event.preventDefault();
    setError("");
    setSuccess("");
    setSaving(true);

    try {
      const response = await apiFetch("/api/auth/profile", {
        method: "PATCH",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, avatar_data: avatarData }),
      });
      const result = await readJson(response);
      if (!response.ok) throw new Error(result.error || "Could not save your profile.");

      setProfile(result.profile);
      setName(result.profile.name);
      setAvatarData(result.profile.avatar_data ?? null);
      setUser({
        ...user,
        name: result.profile.name,
        email: result.profile.email,
        avatar_data: result.profile.avatar_data,
        created_at: result.profile.created_at,
      });
      setSuccess("Profile updated.");
    } catch (saveError) {
      setError(saveError.message);
    } finally {
      setSaving(false);
    }
  }

  const changed = profile && (
    name.trim() !== profile.name || avatarData !== (profile.avatar_data ?? null)
  );

  return (
    <div className="profile-page">
      {error && profile && <p className="inventory-error" role="alert">{error}</p>}
      {success && <p className="staff-success" role="status">{success}</p>}
      {loading && !profile ? (
        <div className="content-card muted">Loading your profile…</div>
      ) : profile ? (
        <>
          <section className="content-card profile-card">
            <div className="profile-heading">
              <div className="profile-avatar" aria-hidden="true">
                {avatarData ? (
                  <img src={avatarData} alt="" />
                ) : (
                  name.trim().charAt(0).toUpperCase()
                )}
              </div>
              <div>
                <p className="eyebrow">Your account</p>
                <h2>{name || profile.name}</h2>
                <span className={`role-pill ${profile.role}`}>{profile.role}</span>
              </div>
            </div>

            <form className="profile-form" onSubmit={saveProfile}>
              <label className="profile-field">
                <span>Display name</span>
                <input
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  maxLength={120}
                  autoComplete="name"
                  required
                />
              </label>

              <div className="profile-photo-field">
                <span>Profile photo</span>
                <div className="profile-photo-actions">
                  <label className="secondary-button profile-file-button">
                    {avatarData ? "Change photo" : "Add photo"}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={choosePhoto}
                    />
                  </label>
                  {avatarData && (
                    <button
                      className="text-button"
                      type="button"
                      onClick={() => {
                        setAvatarData(null);
                        setSuccess("");
                      }}
                    >
                      Remove photo
                    </button>
                  )}
                </div>
                <small>JPEG, PNG, or WebP up to 8 MB. Photos are resized on this device.</small>
              </div>

              <button
                className="primary-button profile-save"
                type="submit"
                disabled={saving || loading || !changed}
              >
                {saving ? "Saving…" : "Save changes"}
              </button>
            </form>
          </section>

          <section className="content-card profile-details-card">
            <h3>Account details</h3>
            <dl className="profile-details">
              <div><dt>Email</dt><dd>{profile.email}</dd></div>
              <div><dt>Shop</dt><dd>{profile.shop_name}</dd></div>
              <div><dt>Account type</dt><dd>{profile.role === "owner" ? "Owner" : "Staff"}</dd></div>
              <div><dt>Joined</dt><dd>{formatDate(profile.created_at)}</dd></div>
            </dl>
            <p className="muted profile-note">
              Email, shop, and account type are managed by your account setup and can’t be changed here.
            </p>
          </section>
        </>
      ) : (
        <div className="content-card form-error" role="alert">
          {error || "Could not load your profile. Refresh the page to try again."}
        </div>
      )}
    </div>
  );
}
