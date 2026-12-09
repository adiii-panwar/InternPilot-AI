import React, { memo, useEffect, useState } from "react";
import { Check } from "lucide-react";

function ProfilePage({ profile, onSave }) {
  const [draft, setDraft] = useState(profile);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setDraft(profile);
  }, [profile]);

  const setField = (key, value) => {
    setDraft((current) => ({ ...current, [key]: value }));
  };

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await onSave({
        ...draft,
        skills: typeof draft.skills === "string"
          ? draft.skills.split(",").map((skill) => skill.trim()).filter(Boolean)
          : draft.skills,
      });
    } catch (saveError) {
      setError(saveError?.message || "Your profile could not be saved.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div className="page-heading">
        <span className="eyebrow">MAKE IT YOURS</span>
        <h1>My profile</h1>
        <p>Your details help personalize your career recommendations.</p>
      </div>
      <section className="card profile-card">
        <form onSubmit={submit}>
          {error && <p role="alert">{error}</p>}
          {["name", "username", "college"].map((key) => (
            <label key={key}>
              {key[0].toUpperCase() + key.slice(1)}
              <input
                required={key !== "college"}
                maxLength={key === "name" ? 80 : key === "username" ? 32 : 120}
                value={draft[key] ?? ""}
                onChange={(event) => setField(key, event.target.value)}
              />
            </label>
          ))}
          <label>
            Academic year
            <select value={draft.year} onChange={(event) => setField("year", Number(event.target.value))}>
              {[1, 2, 3, 4].map((value) => <option key={value}>{value}</option>)}
            </select>
          </label>
          <label>
            Skills (comma separated)
            <input
              value={Array.isArray(draft.skills) ? draft.skills.join(", ") : draft.skills}
              onChange={(event) => setField("skills", event.target.value)}
            />
          </label>
          <button className="primary" type="submit" disabled={busy}>
            {busy ? "Saving…" : "Save profile"} {!busy && <Check size={15} />}
          </button>
        </form>
      </section>
    </>
  );
}

export default memo(ProfilePage);
