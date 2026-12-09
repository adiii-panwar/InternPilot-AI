import React, { memo } from "react";
import { Link, useParams } from "react-router-dom";
import { internships as demoInternships, match } from "./data";

function RoleDetails({ profile, internships = demoInternships, onSave, onTrack, onShare }) {
  const { id } = useParams();
  const role = internships.find((item) => String(item.id) === id);
  if (!role) {
    return (
      <div className="empty-state card">
        <h2>Role not found</h2>
        <p>This opportunity may have been removed.</p>
        <Link className="primary" to="/app/find">Back to internships</Link>
      </div>
    );
  }
  const compatibility = match(role, profile.skills);
  const percent = Number.isFinite(compatibility.percent) ? compatibility.percent : 0;

  return (
    <>
      <Link className="back-link" to="/app/find">← Back to internships</Link>
      <h1>{role.title}</h1>
      <p>{role.company} · {role.mode} · {role.location}</p>
      <div className="grid">
        <section className="card">
          <h2>About this role</h2>
          <p>Fictional learning opportunity to practice {role.category} through supervised projects.</p>
          <h3>Responsibilities</h3>
          <p>Build a sample project, document progress and collaborate with a mentor.</p>
          <p>Eligible years: {role.eligible_years.join(", ")}</p>
          <p>Deadline: {role.deadline}</p>
          <button onClick={() => onSave(role.id)}>Toggle bookmark</button>{" "}
          <button onClick={() => onTrack(role.id)}>Track application</button>{" "}
          <button onClick={() => onShare(role)}>Share</button>
          <p>Real applications unavailable for fictional listings.</p>
        </section>
        <section className="card">
          <h2>{percent}% skill match</h2>
          <div
            className="progress-track"
            role="progressbar"
            aria-label="Skill match"
            aria-valuenow={percent}
            aria-valuemin="0"
            aria-valuemax="100"
          >
            <span style={{ width: `${percent}%` }} />
          </div>
          <p>Matched: {compatibility.matched.join(", ") || "None"}</p>
          <p>Missing: {compatibility.missing.join(", ") || "None"}</p>
          <p>Eligibility: {role.eligible_years.includes(Number(profile.year)) ? "Eligible" : "Not eligible"}</p>
          <Link to="/app/roadmap">Explore learning roadmap</Link>
          <p>Match is not a hiring probability.</p>
        </section>
      </div>
    </>
  );
}

export default memo(RoleDetails);
